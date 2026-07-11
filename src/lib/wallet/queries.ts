import { createClient } from '@/lib/supabase/server'
import { sanitizeVC } from '@/lib/utils/exclude-private'
import { formatIssuedAt, getVcCategory, getVcTitle, isUniversityAcademicVc } from '@/lib/vc/utils'

type SkillTagRow = {
  tag_id: string
  skill_tags: { id: string; label: string; category: string } | null
}

type FreeTagRow = {
  label: string
  input_by: string
}

type VcRow = Record<string, unknown> & {
  id: string
  vc_type: string
  issuer_name: string
  issuer_dept: string | null
  issued_at: string | null
  status: string
  e_sealed: boolean
  verified: boolean
  self_claimed: boolean
  data: Record<string, unknown> | null
  vc_skill_tags?: SkillTagRow[]
  vc_free_tags?: FreeTagRow[]
}

function mapVc(vc: VcRow) {
  const sanitized = sanitizeVC(vc as Record<string, unknown>) as VcRow
  const data = (sanitized.data ?? {}) as Record<string, unknown>

  return {
    id: sanitized.id,
    vc_type: sanitized.vc_type,
    category: getVcCategory(sanitized.vc_type),
    title: getVcTitle(sanitized.vc_type, data),
    issuer_name: sanitized.issuer_name,
    issuer_dept: sanitized.issuer_dept,
    issued_at: sanitized.issued_at,
    issued_at_label: formatIssuedAt(sanitized.issued_at),
    status: sanitized.status,
    e_sealed: sanitized.e_sealed,
    verified: sanitized.verified,
    self_claimed: sanitized.self_claimed,
    data,
    skill_tags:
      sanitized.vc_skill_tags
        ?.map((row) => row.skill_tags)
        .filter((tag): tag is { id: string; label: string; category: string } =>
          Boolean(tag)
        ) ?? [],
    free_tags: sanitized.vc_free_tags ?? [],
  }
}

export async function getWalletSummary(holderId: string) {
  const supabase = await createClient()

  const { data: holder, error: holderError } = await supabase
    .from('wallet_holders')
    .select('id, name, department, position, wallet_stage, metadata, avatar_color, avatar_initial')
    .eq('id', holderId)
    .single()

  if (holderError || !holder) {
    throw new Error('ウォレットが見つかりません')
  }

  const [
    { data: affiliation },
    { count: vcCount },
    { count: pendingEndorse },
    { count: pendingDisclosure },
    { count: unreadNotifications },
    { data: scores },
  ] = await Promise.all([
    supabase
      .from('affiliations')
      .select('org_name, department, position')
      .eq('holder_id', holderId)
      .eq('is_current', true)
      .maybeSingle(),
    supabase
      .from('verifiable_credentials')
      .select('id', { count: 'exact', head: true })
      .eq('holder_id', holderId)
      .eq('status', 'valid'),
    supabase
      .from('endorse_requests')
      .select('id', { count: 'exact', head: true })
      .eq('endorser_id', holderId)
      .eq('status', 'pending'),
    supabase
      .from('disclosure_requests')
      .select('id', { count: 'exact', head: true })
      .eq('holder_id', holderId)
      .eq('status', 'pending'),
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('holder_id', holderId)
      .eq('is_read', false),
    supabase
      .from('candidate_scores')
      .select('endorsement_count')
      .eq('holder_id', holderId)
      .maybeSingle(),
  ])

  return {
    id: holder.id,
    name: holder.name,
    department: holder.department,
    position: holder.position,
    wallet_stage: holder.wallet_stage,
    avatar_color: holder.avatar_color,
    avatar_initial: holder.avatar_initial,
    login_streak:
      typeof (holder.metadata as { login_streak?: number } | null)?.login_streak ===
      'number'
        ? (holder.metadata as { login_streak: number }).login_streak
        : 0,
    current_affiliation: affiliation
      ? {
          org_name: affiliation.org_name,
          department: affiliation.department,
          position: affiliation.position,
        }
      : null,
    stats: {
      vc_count: vcCount ?? 0,
      endorsement_count: scores?.endorsement_count ?? 0,
      pending_endorse_requests: pendingEndorse ?? 0,
      pending_disclosure_requests: pendingDisclosure ?? 0,
      unread_notifications: unreadNotifications ?? 0,
    },
  }
}

export async function getWalletVcs(
  holderId: string,
  options?: { category?: string | null; status?: string | null }
) {
  const supabase = await createClient()
  const status = options?.status ?? 'valid'

  let query = supabase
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
    .eq('holder_id', holderId)
    .order('issued_at', { ascending: false })

  if (status && status !== 'all') {
    query = query.eq('status', status)
  }

  const { data: vcs, error } = await query

  if (error) {
    throw new Error('VCの取得に失敗しました')
  }

  let mapped = (vcs ?? []).map((vc) => mapVc(vc as VcRow))

  // 同一大学の学位VCが重複発行された場合は最新1件のみ表示
  const seenDegreeKeys = new Set<string>()
  mapped = mapped.filter((vc) => {
    if (!isUniversityAcademicVc(vc) || vc.vc_type !== 'degree') return true
    const key = `${vc.vc_type}:${vc.issuer_name}:${vc.title}`
    if (seenDegreeKeys.has(key)) return false
    seenDegreeKeys.add(key)
    return true
  })

  if (options?.category && options.category !== 'all') {
    mapped = mapped.filter((vc) => vc.category === options.category)
  }

  return {
    vcs: mapped,
    total: mapped.length,
  }
}

export async function getRecentVcs(holderId: string, limit = 4) {
  const { vcs } = await getWalletVcs(holderId, { status: 'valid' })
  return vcs.slice(0, limit)
}
