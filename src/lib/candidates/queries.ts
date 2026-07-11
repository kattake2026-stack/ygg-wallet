import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { sanitizeVC } from '@/lib/utils/exclude-private'
import { formatIssuedAt, getVcTitle } from '@/lib/vc/utils'
import {
  includesAllowedItem,
  vcTypeAllowed,
} from '@/lib/share/allowed-items'
import type { EnterpriseContext } from '@/lib/enterprise/get-enterprise-context'

const DEFAULT_RECRUITER_ITEMS = [
  'vc_list',
  'endorsements',
  'skill_tags',
  'phd_score',
  'career_record',
]

export type CandidateFilter =
  | 'all'
  | 'phd'
  | 'ai_ds'
  | 'internship'
  | 'vc_verified'

type SkillTagRow = {
  tag_id: string
  skill_tags: { id: string; label: string; category: string } | null
}

type VcRow = {
  id: string
  vc_type: string
  issuer_name: string
  issuer_dept: string | null
  issuer_person: string | null
  issued_at: string | null
  status: string
  e_sealed: boolean
  verified: boolean
  data: Record<string, unknown> | null
  vc_skill_tags?: SkillTagRow[]
  vc_free_tags?: { label: string; input_by: string }[]
}

function buildAffiliation(
  holder: {
    department: string | null
    position: string | null
    primary_org_id: string | null
  },
  orgName: string | null
): string {
  const parts = [orgName, holder.department, holder.position].filter(Boolean)
  return parts.join(' ') || '—'
}

function mapPublicVc(vc: VcRow) {
  const sanitized = sanitizeVC(vc as Record<string, unknown>) as VcRow
  const data = (sanitized.data ?? {}) as Record<string, unknown>
  return {
    id: sanitized.id,
    vc_type: sanitized.vc_type,
    title: getVcTitle(sanitized.vc_type, data),
    issuer_name: sanitized.issuer_name,
    issuer_dept: sanitized.issuer_dept,
    issuer_person: sanitized.issuer_person,
    issued_at: sanitized.issued_at,
    issued_at_label: formatIssuedAt(sanitized.issued_at),
    status: sanitized.status,
    e_sealed: sanitized.e_sealed,
    verified: sanitized.verified,
    data,
    skill_tags:
      sanitized.vc_skill_tags
        ?.map((row) => row.skill_tags)
        .filter(
          (tag): tag is { id: string; label: string; category: string } =>
            Boolean(tag)
        ) ?? [],
    free_tags: sanitized.vc_free_tags ?? [],
  }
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
    note: `学会発表${papers}件・インターン${internship}社・PBL${pbl}件・エンドース${endorsements}件から算出`,
  }
}

async function ensureRecruiterShareConfig(
  db: ReturnType<typeof createServiceClient>,
  holderId: string
) {
  const supabase = await createClient()
  const { data: existing } = await supabase
    .from('share_configs')
    .select('*')
    .eq('holder_id', holderId)
    .in('audience_preset', ['recruiter', 'public'])
    .eq('is_active', true)
    .order('audience_preset', { ascending: true })

  const recruiter =
    existing?.find((c) => c.audience_preset === 'recruiter') ?? existing?.[0]
  if (recruiter) return recruiter

  const slug = holderId.toLowerCase()
  const shareToken = `${slug}-recruiter-demo`
  const { data: created, error } = await db
    .from('share_configs')
    .insert({
      holder_id: holderId,
      audience_preset: 'recruiter',
      share_token: shareToken,
      allowed_items: DEFAULT_RECRUITER_ITEMS,
      is_active: true,
    })
    .select('*')
    .single()

  if (error || !created) {
    throw new Error('共有設定の取得に失敗しました')
  }
  return created
}

async function loadTopSkillTags(holderId: string, limit = 5) {
  const supabase = await createClient()
  const { data: vcs } = await supabase
    .from('verifiable_credentials')
    .select(
      `vc_skill_tags ( tag_id, skill_tags ( id, label, category ) )`
    )
    .eq('holder_id', holderId)
    .eq('status', 'valid')
    .limit(20)

  const tags = new Map<string, string>()
  for (const vc of vcs ?? []) {
    for (const row of (vc.vc_skill_tags ?? []) as unknown as SkillTagRow[]) {
      if (row.skill_tags) tags.set(row.skill_tags.id, row.skill_tags.label)
    }
  }
  return Array.from(tags.values()).slice(0, limit)
}

function matchesFilter(
  filter: CandidateFilter,
  row: {
    has_phd: boolean
    has_international: boolean
    internship_count: number
    vc_verified_count: number
    vc_count: number
    department: string | null
    skill_labels: string[]
  }
): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'phd':
      return row.has_phd || (row.department ?? '').includes('博士')
    case 'ai_ds':
      return (
        /AI|データ|自然言語|情報|DS|機械学習|NLP/i.test(row.department ?? '') ||
        row.skill_labels.some((l) =>
          /自然言語|機械学習|データ|RAG|AI|NLP/i.test(l)
        )
      )
    case 'internship':
      return row.internship_count > 0
    case 'vc_verified':
      return row.vc_verified_count > 0 && row.vc_verified_count >= row.vc_count
    default:
      return true
  }
}

export async function getEnterpriseDashboard(ctx: EnterpriseContext) {
  const supabase = await createClient()

  const [
    { count: viewedCount },
    { count: bookmarkCount },
    { count: unreadActions },
    { data: recentContacts },
    { data: bookmarks },
  ] = await Promise.all([
    supabase
      .from('candidate_contacts')
      .select('holder_id', { count: 'exact', head: true })
      .eq('account_id', ctx.accountId)
      .eq('org_id', ctx.orgId)
      .eq('contact_type', 'view'),
    supabase
      .from('candidate_bookmarks')
      .select('id', { count: 'exact', head: true })
      .eq('account_id', ctx.accountId)
      .eq('org_id', ctx.orgId),
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('holder_id', ctx.holderId)
      .eq('is_read', false),
    supabase
      .from('candidate_contacts')
      .select('holder_id, created_at, note')
      .eq('account_id', ctx.accountId)
      .eq('org_id', ctx.orgId)
      .eq('contact_type', 'view')
      .order('created_at', { ascending: false })
      .limit(6),
    supabase
      .from('candidate_bookmarks')
      .select('holder_id')
      .eq('account_id', ctx.accountId)
      .eq('org_id', ctx.orgId),
  ])

  const holderIds = Array.from(
    new Set((recentContacts ?? []).map((c) => c.holder_id))
  )
  const bookmarkSet = new Set((bookmarks ?? []).map((b) => b.holder_id))

  const recentCandidates: Array<{
    holder_id: string
    name: string
    affiliation: string
    avatar_color: string | null
    avatar_initial: string | null
    is_bookmarked: boolean
    viewed_at: string
  }> = []

  if (holderIds.length > 0) {
    const [{ data: holders }, { data: orgs }] = await Promise.all([
      supabase
        .from('wallet_holders')
        .select(
          'id, name, department, position, avatar_color, avatar_initial, primary_org_id'
        )
        .in('id', holderIds),
      supabase.from('organizations').select('id, name'),
    ])

    const orgMap = new Map((orgs ?? []).map((o) => [o.id, o.name]))
    const holderMap = new Map((holders ?? []).map((h) => [h.id, h]))
    const seen = new Set<string>()

    for (const contact of recentContacts ?? []) {
      if (seen.has(contact.holder_id)) continue
      seen.add(contact.holder_id)
      const h = holderMap.get(contact.holder_id)
      if (!h) continue
      const orgName = h.primary_org_id ? orgMap.get(h.primary_org_id) ?? null : null
      recentCandidates.push({
        holder_id: h.id,
        name: h.name,
        affiliation: buildAffiliation(h, orgName),
        avatar_color: h.avatar_color,
        avatar_initial: h.avatar_initial,
        is_bookmarked: bookmarkSet.has(h.id),
        viewed_at: contact.created_at,
      })
    }
  }

  return {
    stats: {
      viewed_count: viewedCount ?? 0,
      bookmark_count: bookmarkCount ?? 0,
      unread_actions: unreadActions ?? 0,
    },
    recent_candidates: recentCandidates,
  }
}

export async function listCandidates(
  ctx: EnterpriseContext,
  options?: { filter?: CandidateFilter; sort?: string }
) {
  const supabase = await createClient()
  const filter = options?.filter ?? 'all'

  const { data: scores, error } = await supabase
    .from('candidate_scores')
    .select('*')

  if (error) throw new Error('候補者の取得に失敗しました')

  const holderIds = (scores ?? []).map((s) => s.holder_id)
  if (holderIds.length === 0) return { candidates: [], total: 0 }

  const [{ data: holders }, { data: bookmarkRows }, { data: contactRows }, { data: orgs }] =
    await Promise.all([
      supabase
        .from('wallet_holders')
        .select(
          'id, name, department, position, avatar_color, avatar_initial, primary_org_id, roles'
        )
        .in('id', holderIds),
      supabase
        .from('candidate_bookmarks')
        .select('holder_id')
        .eq('account_id', ctx.accountId)
        .eq('org_id', ctx.orgId),
      supabase
        .from('candidate_contacts')
        .select('holder_id')
        .eq('account_id', ctx.accountId)
        .eq('org_id', ctx.orgId)
        .eq('contact_type', 'view'),
      supabase.from('organizations').select('id, name'),
    ])

  const orgMap = new Map((orgs ?? []).map((o) => [o.id, o.name]))

  const bookmarkSet = new Set((bookmarkRows ?? []).map((b) => b.holder_id))
  const contactSet = new Set((contactRows ?? []).map((c) => c.holder_id))
  const scoreMap = new Map((scores ?? []).map((s) => [s.holder_id, s]))

  const candidates = []

  for (const holder of holders ?? []) {
    if (!holder.roles?.includes('student')) continue
    const score = scoreMap.get(holder.id)
    if (!score) continue

    const isVisible =
      contactSet.has(holder.id) ||
      bookmarkSet.has(holder.id) ||
      Number(score.vc_count ?? 0) > 0 ||
      Number(score.endorsement_count ?? 0) > 0 ||
      Number(score.internship_count ?? 0) > 0 ||
      Boolean(score.has_phd) ||
      Boolean(score.has_master)
    if (!isVisible) continue

    const skill_labels = await loadTopSkillTags(holder.id)
    const row = {
      has_phd: Boolean(score.has_phd),
      has_international: Boolean(score.has_international),
      internship_count: Number(score.internship_count ?? 0),
      vc_verified_count: Number(score.vc_verified_count ?? 0),
      vc_count: Number(score.vc_count ?? 0),
      department: holder.department,
      skill_labels,
    }

    if (!matchesFilter(filter, row)) continue

    const orgName = holder.primary_org_id
      ? orgMap.get(holder.primary_org_id) ?? null
      : null
    candidates.push({
      holder_id: holder.id,
      name: holder.name,
      affiliation: buildAffiliation(holder, orgName),
      department: holder.department,
      position: holder.position,
      avatar_color: holder.avatar_color,
      avatar_initial: holder.avatar_initial,
      skill_tags: skill_labels,
      vc_count: row.vc_count,
      endorsement_count: Number(score.endorsement_count ?? 0),
      has_internship: row.internship_count > 0,
      has_international: row.has_international,
      vc_verified:
        row.vc_verified_count > 0 &&
        row.vc_verified_count >= row.vc_count,
      is_bookmarked: bookmarkSet.has(holder.id),
      contact_status: contactSet.has(holder.id) ? 'contacted' : 'none',
    })
  }

  candidates.sort((a, b) => b.endorsement_count - a.endorsement_count)

  return { candidates, total: candidates.length }
}

export async function getCandidateDetail(
  ctx: EnterpriseContext,
  holderId: string,
  meta?: { ipAddress?: string | null; userAgent?: string | null }
) {
  const supabase = await createClient()
  const db = createServiceClient()

  const config = await ensureRecruiterShareConfig(db, holderId)
  const allowedItems = (config.allowed_items ?? DEFAULT_RECRUITER_ITEMS) as string[]

  const [{ data: holder }, { data: affiliation }, { data: scores }] =
    await Promise.all([
      supabase
        .from('wallet_holders')
        .select(
          'id, name, department, position, avatar_color, avatar_initial, primary_org_id'
        )
        .eq('id', holderId)
        .single(),
      supabase
        .from('affiliations')
        .select('org_name, department, position')
        .eq('holder_id', holderId)
        .eq('is_current', true)
        .maybeSingle(),
      supabase
        .from('candidate_scores')
        .select('*')
        .eq('holder_id', holderId)
        .maybeSingle(),
    ])

  if (!holder) throw new Error('候補者が見つかりません')

  const { data: rawVcs, error: vcError } = await supabase
    .from('verifiable_credentials')
    .select(
      `
      id, vc_type, issuer_name, issuer_dept, issuer_person, issued_at,
      status, e_sealed, verified, data,
      vc_skill_tags ( tag_id, skill_tags ( id, label, category ) ),
      vc_free_tags ( label, input_by )
    `
    )
    .eq('holder_id', holderId)
    .eq('status', 'valid')
    .order('issued_at', { ascending: false })

  if (vcError) throw new Error('VCの取得に失敗しました')

  const visibleVcs = (rawVcs ?? [])
    .filter((vc) => vcTypeAllowed((vc as unknown as VcRow).vc_type, allowedItems))
    .map((vc) => mapPublicVc(vc as unknown as VcRow))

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

  const freeTagMap = new Map<string, { label: string; input_by: string }>()
  for (const vc of visibleVcs) {
    for (const tag of vc.free_tags) {
      freeTagMap.set(`${tag.label}:${tag.input_by}`, tag)
    }
  }

  const { data: bookmark } = await supabase
    .from('candidate_bookmarks')
    .select('id')
    .eq('account_id', ctx.accountId)
    .eq('holder_id', holderId)
    .maybeSingle()

  await db.from('share_access_logs').insert({
    config_id: config.id,
    share_token: config.share_token,
    items_viewed: allowedItems.filter((i) =>
      ['vc_list', 'endorsements', 'skill_tags', 'phd_score', 'career_record'].includes(i)
    ),
    verifier_org: '株式会社GHI',
    verifier_role: '採用担当',
    ip_address: meta?.ipAddress ?? null,
    user_agent: meta?.userAgent ?? null,
  })

  const { data: existingContact } = await supabase
    .from('candidate_contacts')
    .select('id')
    .eq('account_id', ctx.accountId)
    .eq('org_id', ctx.orgId)
    .eq('holder_id', holderId)
    .eq('contact_type', 'view')
    .maybeSingle()

  if (!existingContact) {
    await db.from('candidate_contacts').insert({
      account_id: ctx.accountId,
      org_id: ctx.orgId,
      holder_id: holderId,
      contact_type: 'view',
      note: '候補者ウォレット閲覧',
    })
  }

  await db.from('audit_logs').insert({
    holder_id: ctx.holderId,
    action: 'candidate_viewed',
    resource_type: 'wallet_holder',
    resource_id: holderId,
    success: true,
    metadata: { org_id: ctx.orgId, share_token: config.share_token },
  })

  const orgName = affiliation?.org_name ?? null

  return {
    holder_id: holder.id,
    name: holder.name,
    affiliation: buildAffiliation(holder, orgName),
    department: holder.department,
    position: holder.position,
    avatar_color: holder.avatar_color,
    avatar_initial: holder.avatar_initial,
    allowed_items: allowedItems,
    share_token: config.share_token,
    verify_url: `/verify/${config.share_token}`,
    is_bookmarked: Boolean(bookmark),
    vcs,
    endorsements,
    skill_tags: Array.from(skillTagMap.values()),
    free_tags: Array.from(freeTagMap.values()),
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
    scores: scores
      ? {
          vc_count: scores.vc_count,
          endorsement_count: scores.endorsement_count,
          has_international: scores.has_international,
        }
      : null,
  }
}

export async function toggleCandidateBookmark(
  ctx: EnterpriseContext,
  holderId: string,
  input: { action: 'add' | 'remove'; note?: string; tags?: string[] }
) {
  const db = createServiceClient()

  if (input.action === 'remove') {
    const { error } = await db
      .from('candidate_bookmarks')
      .delete()
      .eq('account_id', ctx.accountId)
      .eq('holder_id', holderId)

    if (error) throw new Error('ブックマークの解除に失敗しました')
  } else {
    const { error } = await db.from('candidate_bookmarks').upsert(
      {
        account_id: ctx.accountId,
        org_id: ctx.orgId,
        holder_id: holderId,
        note: input.note?.trim() || null,
        tags: input.tags ?? [],
      },
      { onConflict: 'account_id,holder_id' }
    )
    if (error) throw new Error('ブックマークの追加に失敗しました')
  }

  await db.from('audit_logs').insert({
    holder_id: ctx.holderId,
    action: 'candidate_bookmarked',
    resource_type: 'wallet_holder',
    resource_id: holderId,
    success: true,
    metadata: { action: input.action, org_id: ctx.orgId },
  })

  return { success: true, bookmarked: input.action === 'add' }
}

async function nextVcIdForHolder(
  db: ReturnType<typeof createServiceClient>,
  holderId: string
) {
  const { count } = await db
    .from('verifiable_credentials')
    .select('id', { count: 'exact', head: true })
    .eq('holder_id', holderId)

  const next = (count ?? 0) + 1
  return `VC-${holderId}-${String(next).padStart(3, '0')}`
}

export async function issueRecruiterEndorse(
  ctx: EnterpriseContext,
  holderId: string,
  input: {
    skill_tag_ids: string[]
    free_tags: string[]
    public_feedback: string
    activity_name: string
  }
) {
  if (!input.public_feedback.trim()) {
    throw new Error('公開フィードバックを入力してください')
  }
  if (input.skill_tag_ids.length === 0 && input.free_tags.length === 0) {
    throw new Error('スキルタグを1つ以上選択してください')
  }

  const supabase = await createClient()
  const db = createServiceClient()
  const now = new Date().toISOString()

  const [{ data: issuer }, { data: candidate }] = await Promise.all([
    supabase
      .from('wallet_holders')
      .select('id, name, department, position')
      .eq('id', ctx.holderId)
      .single(),
    supabase
      .from('wallet_holders')
      .select('id, name')
      .eq('id', holderId)
      .single(),
  ])

  if (!issuer || !candidate) {
    throw new Error('ユーザー情報の取得に失敗しました')
  }

  const vcId = await nextVcIdForHolder(db, holderId)
  const issuerOrg =
    [issuer.department, issuer.position].filter(Boolean).join(' ') || '株式会社GHI HR部'

  const vcData = {
    endorser_name: issuer.name,
    endorser_org: issuerOrg,
    endorser_user_id: ctx.holderId,
    activity_name: input.activity_name.trim(),
    activity_period: new Date().toISOString().slice(0, 7).replace('-', '年') + '月',
    public_feedback: input.public_feedback.trim(),
    is_public: true,
  }

  const { error: vcError } = await db.from('verifiable_credentials').insert({
    id: vcId,
    vc_type: 'endorsement',
    holder_id: holderId,
    issuer_name: '株式会社GHI',
    issuer_dept: issuer.department ?? 'HR部',
    issuer_person: issuer.name,
    status: 'valid',
    issued_at: now,
    e_sealed: false,
    data: vcData,
    verified: true,
    self_claimed: false,
  })

  if (vcError) throw new Error('エンドースの発行に失敗しました')

  if (input.skill_tag_ids.length > 0) {
    await db.from('vc_skill_tags').insert(
      input.skill_tag_ids.map((tag_id) => ({ vc_id: vcId, tag_id }))
    )
  }

  const freeTags = input.free_tags.map((t) => t.trim()).filter(Boolean)
  if (freeTags.length > 0) {
    await db.from('vc_free_tags').insert(
      freeTags.map((label) => ({
        vc_id: vcId,
        holder_id: holderId,
        label,
        input_by: ctx.holderId,
      }))
    )
  }

  const { data: scores } = await db
    .from('candidate_scores')
    .select('endorsement_count')
    .eq('holder_id', holderId)
    .maybeSingle()

  if (scores) {
    await db
      .from('candidate_scores')
      .update({
        endorsement_count: (scores.endorsement_count ?? 0) + 1,
        computed_at: now,
      })
      .eq('holder_id', holderId)
  } else {
    await db.from('candidate_scores').insert({
      holder_id: holderId,
      endorsement_count: 1,
    })
  }

  await db.from('notifications').insert({
    holder_id: holderId,
    type: 'endorse_completed',
    title: `${issuer.name}さん（株式会社GHI）からエンドースが届きました`,
    body: input.activity_name.trim(),
    data: { vc_id: vcId, issuer: issuer.name },
    is_read: false,
    action_url: `/student/wallet/endorsements/received?vc=${vcId}`,
  })

  await db.from('audit_logs').insert({
    holder_id: ctx.holderId,
    action: 'endorse_completed',
    resource_type: 'verifiable_credential',
    resource_id: vcId,
    success: true,
    metadata: { candidate_id: holderId },
  })

  return { vc_id: vcId, success: true }
}

export function getRequestMeta(request: Request) {
  const forwarded = request.headers.get('x-forwarded-for')
  return {
    ipAddress: forwarded?.split(',')[0]?.trim() ?? null,
    userAgent: request.headers.get('user-agent'),
  }
}
