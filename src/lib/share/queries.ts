import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { sanitizeVC } from '@/lib/utils/exclude-private'
import { formatIssuedAt, getVcTitle } from '@/lib/vc/utils'
import {
  getLockedItems,
  includesAllowedItem,
  vcTypeAllowed,
} from '@/lib/share/allowed-items'
import {
  allStepsPassed,
  pickPrimaryVcId,
  verifyVcSteps,
  type VerificationSteps,
} from '@/lib/share/verify-vc'

type SkillTagRow = {
  tag_id: string
  skill_tags: { id: string; label: string; category: string } | null
}

type FreeTagRow = {
  label: string
  input_by: string
}

type VcRow = {
  id: string
  vc_type: string
  issuer_name: string
  issuer_dept: string | null
  issued_at: string | null
  status: string
  e_sealed: boolean
  verified: boolean
  self_claimed: boolean
  proof_hash: string | null
  proof_type: string | null
  data: Record<string, unknown> | null
  vc_skill_tags?: SkillTagRow[]
  vc_free_tags?: FreeTagRow[]
}

export type ShareVerifyVc = {
  id: string
  vc_type: string
  title: string
  issuer_name: string
  issuer_dept: string | null
  issued_at: string | null
  issued_at_label: string
  status: string
  e_sealed: boolean
  verified: boolean
  self_claimed: boolean
  proof_hash: string | null
  proof_type: string | null
  data: Record<string, unknown>
  skill_tags: { id: string; label: string; category: string }[]
  free_tags: { label: string; input_by: string }[]
  has_private_message: boolean
}

export type ShareVerifyData = {
  share_token: string
  holder: {
    id: string
    name: string
    affiliation: string
    department: string | null
    position: string | null
    avatar_color: string | null
    avatar_initial: string | null
  }
  allowed_items: string[]
  locked_items: string[]
  hero_tags: string[]
  vcs: ShareVerifyVc[]
  endorsements: ShareVerifyVc[]
  skill_tags: { id: string; label: string; category: string }[]
  phd_score: {
    research_independence: number
    academic_contribution: number
    social_implementation: number
    international: number
    note: string
  } | null
  career_summary: {
    internship_count: number
    pbl_count: number
    endorsement_count: number
  } | null
  study_records: {
    program: string
    org_name: string
    department: string | null
    cumulative_gpa: number
    courses: {
      course_name: string
      credits: number
      grade: string
      category: string
      instructor: string | null
    }[]
  }[]
  phd_score_rationale: string | null
  view_count: number
}

function mapShareVc(vc: VcRow, options?: { includePrivateMessage?: boolean }): ShareVerifyVc {
  const rawData = (vc.data ?? {}) as Record<string, unknown>
  const includePrivate = options?.includePrivateMessage ?? false

  let data: Record<string, unknown>
  if (includePrivate) {
    data = { ...rawData }
  } else {
    const sanitized = sanitizeVC(vc as Record<string, unknown>) as VcRow
    data = (sanitized.data ?? {}) as Record<string, unknown>
  }

  const hasPrivateMessage =
    typeof rawData.private_message === 'string' &&
    rawData.private_message.trim().length > 0

  return {
    id: vc.id,
    vc_type: vc.vc_type,
    title: getVcTitle(vc.vc_type, data),
    issuer_name: vc.issuer_name,
    issuer_dept: vc.issuer_dept,
    issued_at: vc.issued_at,
    issued_at_label: formatIssuedAt(vc.issued_at),
    status: vc.status,
    e_sealed: vc.e_sealed,
    verified: vc.verified,
    self_claimed: vc.self_claimed,
    proof_hash: vc.proof_hash,
    proof_type: vc.proof_type,
    data,
    skill_tags:
      vc.vc_skill_tags
        ?.map((row) => row.skill_tags)
        .filter(
          (tag): tag is { id: string; label: string; category: string } =>
            Boolean(tag)
        ) ?? [],
    free_tags: vc.vc_free_tags ?? [],
    has_private_message: hasPrivateMessage,
  }
}

function buildPhdScoreRationale(scores: Record<string, unknown> | null): string | null {
  if (!scores) return null
  const papers = Number(scores.paper_count ?? 0)
  const internship = Number(scores.internship_count ?? 0)
  const pbl = Number(scores.pbl_count ?? 0)
  const endorsements = Number(scores.endorsement_count ?? 0)
  return (
    `根拠ログ: 学会発表${papers}件 / 論文投稿中（査読中） / ` +
    `インターン${internship}社 / PBL${pbl}件 / エンドース${endorsements}件 / ` +
    `GPA修士${scores.gpa_master ?? '—'} / スキルタグ合計${Number(scores.sk_tag_count ?? 0) + Number(scores.ph_tag_count ?? 0) + Number(scores.sp_tag_count ?? 0)}件`
  )
}

async function fetchStudyRecords(
  holderId: string,
  supabase: Awaited<ReturnType<typeof createClient>>
) {
  const { data: enrollments } = await supabase
    .from('academic_enrollments')
    .select('id, program, org_name, department, cumulative_gpa')
    .eq('holder_id', holderId)
    .order('enrolled_at', { ascending: false })

  const programLabel: Record<string, string> = {
    bachelor: '学士課程',
    master: '修士課程',
    doctor: '博士課程',
  }

  const results: ShareVerifyData['study_records'] = []
  for (const en of enrollments ?? []) {
    const { data: courses } = await supabase
      .from('courses')
      .select('course_name, credits, grade, category, instructor')
      .eq('enrollment_id', en.id)
      .limit(12)

    results.push({
      program: programLabel[en.program] ?? en.program,
      org_name: en.org_name,
      department: en.department,
      cumulative_gpa: en.cumulative_gpa ?? 0,
      courses: (courses ?? []).map((c) => ({
        course_name: c.course_name,
        credits: c.credits,
        grade: c.grade,
        category: c.category,
        instructor: c.instructor,
      })),
    })
  }
  return results
}

function buildAffiliation(
  holder: {
    department: string | null
    position: string | null
  },
  affiliation: { org_name: string; department: string | null; position: string | null } | null
): string {
  if (affiliation) {
    return [affiliation.org_name, affiliation.department, affiliation.position]
      .filter(Boolean)
      .join(' ')
  }
  return [holder.department, holder.position].filter(Boolean).join(' ') || '—'
}

function buildPhdScore(scores: Record<string, unknown> | null) {
  if (!scores) return null

  const internship = Number(scores.internship_count ?? 0)
  const pbl = Number(scores.pbl_count ?? 0)
  const endorsements = Number(scores.endorsement_count ?? 0)
  const papers = Number(scores.paper_count ?? 0)
  const international = Boolean(scores.has_international)

  return {
    research_independence: Math.min(95, 45 + papers * 8 + endorsements * 3),
    academic_contribution: Math.min(90, 40 + papers * 10),
    social_implementation: Math.min(95, 50 + internship * 14 + pbl * 12),
    international: international ? 65 : Math.min(60, 30 + papers * 5),
    note:
      `学会発表${papers}件・論文投稿中（査読中）・インターン${internship}社・PBL${pbl}件の実績から自動算出。D1時点の値として参照してください。`,
  }
}

async function loadShareConfig(shareToken: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('share_configs')
    .select('*')
    .eq('share_token', shareToken)
    .eq('is_active', true)
    .maybeSingle()

  if (error || !data) {
    throw new Error('共有リンクが見つからないか、無効になっています')
  }

  if (
    data.url_expires_at &&
    new Date(data.url_expires_at).getTime() <= Date.now()
  ) {
    throw new Error('共有リンクの有効期限が切れています')
  }

  return data
}

export async function getShareVerifyData(
  shareToken: string,
  meta?: { ipAddress?: string | null; userAgent?: string | null }
): Promise<ShareVerifyData> {
  const config = await loadShareConfig(shareToken)
  const allowedItems = (config.allowed_items ?? []) as string[]
  const supabase = await createClient()

  const [{ data: holder }, { data: affiliation }, { data: scores }] =
    await Promise.all([
      supabase
        .from('wallet_holders')
        .select(
          'id, name, department, position, avatar_color, avatar_initial'
        )
        .eq('id', config.holder_id)
        .single(),
      supabase
        .from('affiliations')
        .select('org_name, department, position')
        .eq('holder_id', config.holder_id)
        .eq('is_current', true)
        .maybeSingle(),
      supabase
        .from('candidate_scores')
        .select('*')
        .eq('holder_id', config.holder_id)
        .maybeSingle(),
    ])

  if (!holder) {
    throw new Error('ウォレットが見つかりません')
  }

  const { data: rawVcs, error: vcError } = await supabase
    .from('verifiable_credentials')
    .select(
      `
      *,
      vc_skill_tags (
        tag_id,
        skill_tags ( id, label, category )
      ),
      vc_free_tags ( label, input_by )
    `
    )
    .eq('holder_id', config.holder_id)
    .eq('status', 'valid')
    .order('issued_at', { ascending: false })

  if (vcError) {
    throw new Error('VCの取得に失敗しました')
  }

  const includePrivateMessages = includesAllowedItem(
    allowedItems,
    'private_endorsement_messages'
  )

  const visibleVcs = (rawVcs ?? [])
    .filter((vc) =>
      vcTypeAllowed((vc as VcRow).vc_type, allowedItems)
    )
    .map((vc) => {
      const row = vc as VcRow
      return mapShareVc(row, {
        includePrivateMessage:
          row.vc_type === 'endorsement' && includePrivateMessages,
      })
    })

  const vcs = visibleVcs.filter((vc) => vc.vc_type !== 'endorsement')
  const endorsements = visibleVcs.filter((vc) => vc.vc_type === 'endorsement')

  const skillTagMap = new Map<string, { id: string; label: string; category: string }>()
  if (includesAllowedItem(allowedItems, 'skill_tags')) {
    for (const vc of visibleVcs) {
      for (const tag of vc.skill_tags) {
        skillTagMap.set(tag.id, tag)
      }
    }
  }
  const skill_tags = Array.from(skillTagMap.values()).slice(0, 12)

  const hero_tags = skill_tags.slice(0, 5).map((tag) => tag.label)
  if (hero_tags.length === 0 && scores) {
    if (Number(scores.internship_count) > 0) hero_tags.push('インターン実績')
    if (Number(scores.pbl_count) > 0) hero_tags.push('PBL経験')
    if (scores.has_phd) hero_tags.push('博士課程')
  }

  const db = createServiceClient()
  const itemsViewed = allowedItems.filter((item) =>
    ['vc_list', 'endorsements', 'skill_tags', 'phd_score', 'career_record'].includes(
      item
    )
  )

  await db.from('share_access_logs').insert({
    config_id: config.id,
    share_token: shareToken,
    items_viewed: itemsViewed.length > 0 ? itemsViewed : ['verify_page'],
    ip_address: meta?.ipAddress ?? null,
    user_agent: meta?.userAgent ?? null,
  })

  await db
    .from('share_configs')
    .update({ view_count: (config.view_count ?? 0) + 1 })
    .eq('id', config.id)

  const study_records = includesAllowedItem(allowedItems, 'study_records')
    ? await fetchStudyRecords(config.holder_id, supabase)
    : []

  return {
    share_token: shareToken,
    holder: {
      id: holder.id,
      name: holder.name,
      affiliation: buildAffiliation(holder, affiliation),
      department: holder.department,
      position: holder.position,
      avatar_color: holder.avatar_color,
      avatar_initial: holder.avatar_initial,
    },
    allowed_items: allowedItems,
    locked_items: getLockedItems(allowedItems),
    hero_tags,
    vcs,
    endorsements,
    skill_tags,
    phd_score: includesAllowedItem(allowedItems, 'phd_score')
      ? buildPhdScore(scores as Record<string, unknown> | null)
      : null,
    career_summary: includesAllowedItem(allowedItems, 'career_record')
      ? {
          internship_count: Number(scores?.internship_count ?? 0),
          pbl_count: Number(scores?.pbl_count ?? 0),
          endorsement_count: Number(scores?.endorsement_count ?? 0),
        }
      : null,
    study_records,
    phd_score_rationale: includesAllowedItem(allowedItems, 'phd_score_rationale')
      ? buildPhdScoreRationale(scores as Record<string, unknown> | null)
      : null,
    view_count: (config.view_count ?? 0) + 1,
  }
}

export async function runShareVcVerification(
  shareToken: string,
  meta?: { ipAddress?: string | null; userAgent?: string | null }
): Promise<{
  all_passed: boolean
  steps: VerificationSteps
  verified_at: string
}> {
  const config = await loadShareConfig(shareToken)
  const allowedItems = (config.allowed_items ?? []) as string[]
  const supabase = await createClient()

  const { data: rawVcs, error } = await supabase
    .from('verifiable_credentials')
    .select(
      'id, vc_type, proof_type, e_sealed, issuer_name, proof_hash, status'
    )
    .eq('holder_id', config.holder_id)
    .eq('status', 'valid')

  if (error) {
    throw new Error('VCの取得に失敗しました')
  }

  const visibleVcs = (rawVcs ?? []).filter((vc) =>
    vcTypeAllowed(vc.vc_type, allowedItems)
  )

  const steps = verifyVcSteps(visibleVcs)
  const all_passed = allStepsPassed(steps)
  const verified_at = new Date().toISOString()
  const primaryVcId = pickPrimaryVcId(visibleVcs)

  const db = createServiceClient()
  if (primaryVcId) {
    await db.from('vc_verification_log').insert({
      vc_id: primaryVcId,
      share_token: shareToken,
      ip_address: meta?.ipAddress ?? null,
      step_eseal_ok: steps.eseal,
      step_issuer_ok: steps.issuer,
      step_tamper_ok: steps.tamper,
      step_badge_ok: steps.badge,
      result: { steps },
    })
  }

  await db.from('audit_logs').insert({
    holder_id: config.holder_id,
    action: 'vc_verified',
    resource_type: 'share_verify',
    resource_id: shareToken,
    success: all_passed,
    metadata: { steps, vc_count: visibleVcs.length },
  })

  return { all_passed, steps, verified_at }
}

export type DisclosureRequestInput = {
  requester_name: string
  requester_org: string
  requester_email: string
  requested_items: string[]
  message: string
}

export async function createDisclosureRequest(
  shareToken: string,
  input: DisclosureRequestInput
) {
  const config = await loadShareConfig(shareToken)
  const db = createServiceClient()

  const { data: created, error } = await db
    .from('disclosure_requests')
    .insert({
      config_id: config.id,
      holder_id: config.holder_id,
      requester_name: input.requester_name.trim(),
      requester_org: input.requester_org.trim(),
      requester_email: input.requester_email.trim(),
      requested_items: input.requested_items,
      message: input.message.trim(),
      status: 'pending',
    })
    .select('id')
    .single()

  if (error || !created) {
    throw new Error('追加開示依頼の送信に失敗しました')
  }

  const { error: notifError } = await db.from('notifications').insert({
    holder_id: config.holder_id,
    type: 'disclosure_request',
    title: `${input.requester_org}から追加開示の依頼が届いています`,
    body: input.message.trim() || input.requester_name,
    data: {
      request_id: created.id,
      share_token: shareToken,
      requested_items: input.requested_items,
      requester_name: input.requester_name,
      requester_org: input.requester_org,
    },
    is_read: false,
    action_url: '/student/wallet/share?tab=req',
  })

  if (notifError) {
    console.error('[createDisclosureRequest] notification failed:', notifError)
  }

  await db.from('audit_logs').insert({
    holder_id: config.holder_id,
    action: 'disclosure_requested',
    success: true,
    metadata: {
      request_id: created.id,
      share_token: shareToken,
      requested_items: input.requested_items,
    },
  })

  await db.from('share_access_logs').insert({
    config_id: config.id,
    share_token: shareToken,
    items_viewed: ['disclosure_request'],
    additional_disclosure_requested: true,
    ip_address: null,
    user_agent: null,
  })

  return { request_id: created.id }
}

export function getRequestMeta(request: Request) {
  const forwarded = request.headers.get('x-forwarded-for')
  const ipAddress =
    forwarded?.split(',')[0]?.trim() ??
    request.headers.get('x-real-ip') ??
    null
  const userAgent = request.headers.get('user-agent')
  return { ipAddress, userAgent }
}
