import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'

type HolderRow = {
  id: string
  name: string
  department: string | null
  position: string | null
  avatar_color: string | null
  avatar_initial: string | null
}

type EndorseRequestRow = {
  id: string
  requester_id: string
  endorser_id: string | null
  endorser_name: string | null
  endorser_org: string | null
  activity_name: string
  activity_period: string
  message: string | null
  status: string
  deadline: string | null
  requested_at: string
  result_vc_id: string | null
}

export type EndorsePerson = {
  name: string
  org: string
  avatar_color: string | null
  avatar_initial: string | null
}

export type EndorseRequestItem = {
  id: string
  activity_name: string
  activity_period: string
  message: string | null
  status: string
  deadline: string | null
  requested_at: string
  result_vc_id: string | null
  requester?: EndorsePerson
  endorser?: EndorsePerson
}

function holderToPerson(holder: HolderRow): EndorsePerson {
  const org = [holder.department, holder.position].filter(Boolean).join(' · ') || '—'
  return {
    name: holder.name,
    org,
    avatar_color: holder.avatar_color,
    avatar_initial: holder.avatar_initial,
  }
}

function externalPerson(name: string | null, org: string | null): EndorsePerson {
  return {
    name: name ?? '（名前未設定）',
    org: org ?? '—',
    avatar_color: '#566270',
    avatar_initial: name?.slice(0, 1) ?? '?',
  }
}

async function loadHolders(ids: string[]): Promise<Map<string, HolderRow>> {
  if (ids.length === 0) return new Map()

  const supabase = await createClient()
  const { data } = await supabase
    .from('wallet_holders')
    .select('id, name, department, position, avatar_color, avatar_initial')
    .in('id', ids)

  return new Map((data ?? []).map((h) => [h.id, h as HolderRow]))
}

export async function getEndorseRequests(
  holderId: string,
  type: 'sent' | 'received',
  status?: string | null
) {
  const supabase = await createClient()

  let query = supabase
    .from('endorse_requests')
    .select('*')
    .order('requested_at', { ascending: false })

  if (type === 'sent') {
    query = query.eq('requester_id', holderId)
  } else {
    query = query.eq('endorser_id', holderId)
  }

  if (status) {
    query = query.eq('status', status)
  }

  const { data, error } = await query

  if (error) {
    throw new Error('エンドース依頼の取得に失敗しました')
  }

  const rows = (data ?? []) as EndorseRequestRow[]
  const relatedIds = rows
    .map((r) => (type === 'sent' ? r.endorser_id : r.requester_id))
    .filter((id): id is string => Boolean(id))

  const holderMap = await loadHolders(relatedIds)

  const requests: EndorseRequestItem[] = rows.map((row) => {
    const base = {
      id: row.id,
      activity_name: row.activity_name,
      activity_period: row.activity_period,
      message: row.message,
      status: row.status,
      deadline: row.deadline,
      requested_at: row.requested_at,
      result_vc_id: row.result_vc_id,
    }

    if (type === 'sent') {
      const endorser = row.endorser_id
        ? holderMap.get(row.endorser_id)
        : null
      return {
        ...base,
        endorser: endorser
          ? holderToPerson(endorser)
          : externalPerson(row.endorser_name, row.endorser_org),
      }
    }

    const requester = row.requester_id
      ? holderMap.get(row.requester_id)
      : null
    return {
      ...base,
      requester: requester
        ? holderToPerson(requester)
        : externalPerson(null, null),
    }
  })

  const pending_count = rows.filter((r) => r.status === 'pending').length

  return { requests, pending_count }
}

export type CreateEndorseRequestInput = {
  endorser_id?: string | null
  endorser_name?: string | null
  endorser_org?: string | null
  activity_name: string
  activity_period: string
  message?: string
  deadline?: string | null
}

function normalizeDeadline(deadline?: string | null): string | null {
  if (!deadline) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return deadline
  const parsed = new Date(deadline)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toISOString().slice(0, 10)
}

export async function createEndorseRequest(
  holderId: string,
  input: CreateEndorseRequestInput
) {
  const supabase = await createClient()
  const db = createServiceClient()
  const now = new Date().toISOString()
  const deadline = normalizeDeadline(input.deadline)

  const { data: requester } = await supabase
    .from('wallet_holders')
    .select('name')
    .eq('id', holderId)
    .single()

  const { data: created, error } = await db
    .from('endorse_requests')
    .insert({
      requester_id: holderId,
      endorser_id: input.endorser_id ?? null,
      endorser_name: input.endorser_name ?? null,
      endorser_org: input.endorser_org ?? null,
      activity_name: input.activity_name,
      activity_period: input.activity_period,
      message: input.message ?? '',
      deadline,
      status: 'pending',
      requested_at: now,
    })
    .select('id')
    .single()

  if (error || !created) {
    console.error('[createEndorseRequest] insert failed:', error)
    throw new Error('エンドース依頼の作成に失敗しました')
  }

  if (input.endorser_id) {
    const { error: notifError } = await db.from('notifications').insert({
      holder_id: input.endorser_id,
      type: 'endorse_request_received',
      title: `${requester?.name ?? 'ユーザー'}からエンドースの依頼が届いています`,
      body: input.message || input.activity_name,
      data: {
        request_id: created.id,
        requester: requester?.name,
      },
      is_read: false,
      action_url: '/student/wallet/endorse',
    })
    if (notifError) {
      console.error('[createEndorseRequest] notification insert failed:', notifError)
    }
  }

  const { error: auditError } = await db.from('audit_logs').insert({
    holder_id: holderId,
    action: 'endorse_requested',
    success: true,
    metadata: { request_id: created.id },
  })
  if (auditError) {
    console.error('[createEndorseRequest] audit log insert failed:', auditError)
  }

  return { request_id: created.id }
}

export type SkillTag = {
  id: string
  label: string
  category: string
}

export async function getSkillTags(): Promise<SkillTag[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('skill_tags')
    .select('id, label, category')
    .order('sort_order')

  if (error) throw new Error('スキルタグの取得に失敗しました')
  return (data ?? []) as SkillTag[]
}

export type CompleteEndorseInput = {
  skill_tag_ids: string[]
  free_tags: string[]
  public_feedback: string
  private_message?: string
  is_public?: boolean
}

async function nextVcIdForHolder(db: ReturnType<typeof createServiceClient>, holderId: string) {
  const { data } = await db
    .from('verifiable_credentials')
    .select('id')
    .eq('holder_id', holderId)
    .like('id', `VC-${holderId}-%`)

  const nums = (data ?? [])
    .map((row) => {
      const m = row.id.match(/-(\d+)$/)
      return m ? Number.parseInt(m[1], 10) : 0
    })
    .filter((n) => !Number.isNaN(n))

  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1
  return `VC-${holderId}-${String(next).padStart(3, '0')}`
}

export async function completeEndorseRequest(
  endorserId: string,
  requestId: string,
  input: CompleteEndorseInput
) {
  const supabase = await createClient()
  const db = createServiceClient()
  const now = new Date().toISOString()

  const { data: request, error: reqError } = await supabase
    .from('endorse_requests')
    .select('*')
    .eq('id', requestId)
    .single()

  if (reqError || !request) {
    throw new Error('依頼が見つかりません')
  }
  if (request.endorser_id !== endorserId) {
    throw new Error('この依頼を記入する権限がありません')
  }
  if (request.status === 'completed') {
    throw new Error('この依頼は既に記入完了しています')
  }
  if (request.status === 'declined' || request.status === 'cancelled') {
    throw new Error('この依頼は記入できません')
  }
  if (!input.public_feedback.trim()) {
    throw new Error('公開フィードバックを入力してください')
  }
  if (input.skill_tag_ids.length === 0 && input.free_tags.length === 0) {
    throw new Error('スキルタグを1つ以上選択してください')
  }
  if (input.skill_tag_ids.length > 5) {
    throw new Error('スキルタグは最大5つまで選択できます')
  }

  const [{ data: endorser }, { data: requester }] = await Promise.all([
    supabase
      .from('wallet_holders')
      .select('id, name, department, position')
      .eq('id', endorserId)
      .single(),
    supabase
      .from('wallet_holders')
      .select('id, name, department, position')
      .eq('id', request.requester_id)
      .single(),
  ])

  if (!endorser || !requester) {
    throw new Error('ユーザー情報の取得に失敗しました')
  }

  const vcId = await nextVcIdForHolder(db, request.requester_id)
  const endorserOrg =
    [endorser.department, endorser.position].filter(Boolean).join(' ') || '—'

  const vcData = {
    endorser_name: endorser.name,
    endorser_org: endorserOrg,
    endorser_user_id: endorserId,
    activity_name: request.activity_name,
    activity_period: request.activity_period,
    public_feedback: input.public_feedback.trim(),
    private_message: input.private_message?.trim() ?? '',
    is_public: input.is_public ?? true,
  }

  const { error: vcError } = await db.from('verifiable_credentials').insert({
    id: vcId,
    vc_type: 'endorsement',
    holder_id: request.requester_id,
    issuer_name: endorser.department ?? 'A大学 情報理工学系研究科',
    issuer_dept: endorser.position,
    issuer_person: endorser.name,
    status: 'valid',
    issued_at: now,
    e_sealed: false,
    data: vcData,
    verified: true,
    self_claimed: false,
  })

  if (vcError) {
    console.error('[completeEndorseRequest] vc insert failed:', vcError)
    throw new Error('VCの発行に失敗しました')
  }

  if (input.skill_tag_ids.length > 0) {
    const { error: tagError } = await db.from('vc_skill_tags').insert(
      input.skill_tag_ids.map((tag_id) => ({ vc_id: vcId, tag_id }))
    )
    if (tagError) {
      console.error('[completeEndorseRequest] skill tags failed:', tagError)
      throw new Error('スキルタグの保存に失敗しました')
    }
  }

  const freeTags = input.free_tags.map((t) => t.trim()).filter(Boolean)
  if (freeTags.length > 0) {
    const { error: freeError } = await db.from('vc_free_tags').insert(
      freeTags.map((label) => ({
        vc_id: vcId,
        holder_id: request.requester_id,
        label,
        input_by: endorserId,
      }))
    )
    if (freeError) {
      console.error('[completeEndorseRequest] free tags failed:', freeError)
      throw new Error('自由記載タグの保存に失敗しました')
    }
  }

  const { error: updateError } = await db
    .from('endorse_requests')
    .update({
      status: 'completed',
      completed_at: now,
      result_vc_id: vcId,
    })
    .eq('id', requestId)

  if (updateError) {
    console.error('[completeEndorseRequest] request update failed:', updateError)
    throw new Error('依頼ステータスの更新に失敗しました')
  }

  await db.from('notifications').insert({
    holder_id: request.requester_id,
    type: 'endorse_completed',
    title: `${endorser.name}さんがエンドースを記入しました`,
    body: request.activity_name,
    data: { request_id: requestId, vc_id: vcId },
    is_read: false,
    action_url: `/student/wallet/endorsements/received?vc=${vcId}`,
  })

  const { data: scores } = await db
    .from('candidate_scores')
    .select('endorsement_count')
    .eq('holder_id', request.requester_id)
    .maybeSingle()

  if (scores) {
    await db
      .from('candidate_scores')
      .update({
        endorsement_count: (scores.endorsement_count ?? 0) + 1,
        computed_at: now,
      })
      .eq('holder_id', request.requester_id)
  } else {
    await db.from('candidate_scores').insert({
      holder_id: request.requester_id,
      endorsement_count: 1,
    })
  }

  await db.from('audit_logs').insert({
    holder_id: endorserId,
    action: 'endorse_completed',
    success: true,
    metadata: { request_id: requestId, vc_id: vcId },
  })

  return { vc_id: vcId, request_id: requestId }
}
