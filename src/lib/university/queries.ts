import { createServiceClient } from '@/lib/supabase/service'
import { isUniversityAcademicVc } from '@/lib/vc/utils'
import {
  getPortfolioData,
  type PortfolioData,
  type PortfolioEndorsement,
  type PortfolioStudyRecord,
} from '@/lib/portfolio/queries'

export type UniversityPortfolioData = PortfolioData & {
  study_records: (PortfolioStudyRecord & {
    verified: boolean
    self_claimed: boolean
    vc_application_pending?: boolean
  })[]
  university_banner: 'verified' | 'self_claimed' | 'empty'
}

function stripPrivateFromEndorsement(item: PortfolioEndorsement): PortfolioEndorsement {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { private_message, private_hint, ...rest } = item
  return rest as PortfolioEndorsement
}

function stripPrivatePortfolio(data: PortfolioData): PortfolioData {
  return {
    ...data,
    endorsements: data.endorsements.map(stripPrivateFromEndorsement),
    eval_items: data.eval_items.map(stripPrivateFromEndorsement),
  }
}

function u003SelfClaimedEnrollment(vcPending = false) {
  return {
    id: 'self-u003-enrollment',
    program: '修士課程',
    program_key: 'master',
    org_name: 'A大学',
    department: '情報理工学系研究科 修士課程',
    faculty: null,
    cumulative_gpa: null,
    is_current: false,
    completed_at: '2019-03-31',
    completed_year: 2019,
    degree_badge_title: '修士（情報理工学）',
    degree_badge_subtitle: vcPending
      ? '大学審査中 — 卒業証明書VC申請済み'
      : '自己申告データ — 卒業証明書VC未申請',
    credit_progress: [],
    terms: [],
    courses: [],
    verified: false,
    self_claimed: true,
    vc_application_pending: vcPending,
  }
}

function u003SelfClaimedResearch() {
  return [
    {
      id: 'research-u003',
      kind: 'research' as const,
      title: '修士研究 — ユーザー行動ログ分析によるサービス改善手法',
      meta: 'A大学（自己申告）',
      tags: ['修士研究'],
      has_vc: false,
      status_badge: '申告',
      icon: 'file' as const,
    },
  ]
}

function u003SelfClaimedActivities() {
  return [
    {
      id: 'intern-u003',
      kind: 'activity' as const,
      title: 'インターンシップ — 株式会社GHI',
      meta: '2019年8月（自己申告）/ インターン修了バッジ未取得',
      tags: ['インターン'],
      has_vc: false,
      status_badge: '申告',
      icon: 'building' as const,
    },
  ]
}

async function hasPendingGraduationRequest(holderId: string): Promise<boolean> {
  const db = createServiceClient()
  const { data } = await db
    .from('university_vc_requests')
    .select('id')
    .eq('requester_id', holderId)
    .in('status', ['pending_match', 'pending', 'partial_match', 'matched'])
    .limit(1)
    .maybeSingle()
  return Boolean(data)
}

async function buildSelfClaimedEnrollment(
  holderId: string,
  vcPending = false
): Promise<(PortfolioStudyRecord & {
  verified: boolean
  self_claimed: boolean
  vc_application_pending?: boolean
}) | null> {
  if (holderId === 'U003') {
    return u003SelfClaimedEnrollment(vcPending)
  }
  const db = createServiceClient()

  const { data: degreeVc } = await db
    .from('verifiable_credentials')
    .select('*')
    .eq('holder_id', holderId)
    .eq('vc_type', 'degree')
    .eq('self_claimed', true)
    .maybeSingle()

  if (!degreeVc) return null

  const data = (degreeVc.data ?? {}) as Record<string, unknown>
  const graduatedAt =
    typeof data.graduated_at === 'string' ? data.graduated_at : null
  const completedYear = graduatedAt ? new Date(graduatedAt).getFullYear() : null

  return {
    id: `self-${degreeVc.id}`,
    program: '修士課程',
    program_key: 'master',
    org_name: String(data.university_name ?? 'A大学'),
    department: String(data.faculty ?? degreeVc.issuer_dept ?? ''),
    faculty: null,
    cumulative_gpa: null,
    is_current: false,
    completed_at: graduatedAt,
    completed_year: completedYear,
    degree_badge_title: String(data.degree_name ?? '修士（経営情報学）'),
    degree_badge_subtitle:
      typeof data.note === 'string'
        ? data.note
        : vcPending
          ? '大学審査中 — 卒業証明書VC申請済み'
          : '自己申告データ — 卒業証明書VC未申請',
    credit_progress: [],
    terms: [],
    courses: [],
    verified: false,
    self_claimed: true,
    vc_application_pending: vcPending,
  }
}

async function buildSelfClaimedResearch(holderId: string) {
  if (holderId === 'U003') {
    return u003SelfClaimedResearch()
  }

  const db = createServiceClient()
  const { data: degreeVc } = await db
    .from('verifiable_credentials')
    .select('*')
    .eq('holder_id', holderId)
    .eq('vc_type', 'degree')
    .eq('self_claimed', true)
    .maybeSingle()

  if (!degreeVc) return []

  const data = (degreeVc.data ?? {}) as Record<string, unknown>
  const theme =
    typeof data.thesis_title === 'string'
      ? data.thesis_title
      : 'ユーザー行動ログ分析によるサービス改善手法'

  return [
    {
      id: `research-${degreeVc.id}`,
      kind: 'research' as const,
      title: `修士研究 — ${theme}`,
      meta: `${data.university_name ?? 'A大学'}（自己申告）`,
      tags: ['修士研究'],
      has_vc: false,
      status_badge: '申告',
      icon: 'file' as const,
    },
  ]
}

async function buildSelfClaimedActivities(holderId: string) {
  if (holderId === 'U003') {
    return u003SelfClaimedActivities()
  }

  const db = createServiceClient()
  const { data: aff } = await db
    .from('affiliations')
    .select('*')
    .eq('holder_id', holderId)
    .eq('org_id', 'ORG-GHI')
    .maybeSingle()

  if (!aff) return []

  return [
    {
      id: `intern-${aff.id}`,
      kind: 'activity' as const,
      title: `インターンシップ — ${aff.org_name}`,
      meta: '2019年8月（自己申告）/ インターン修了バッジ未取得',
      tags: ['インターン'],
      has_vc: false,
      status_badge: '申告',
      icon: 'building' as const,
    },
  ]
}

async function buildVerifiedEnrollmentFromDegreeVc(
  holderId: string
): Promise<(PortfolioStudyRecord & {
  verified: boolean
  self_claimed: boolean
  vc_application_pending?: boolean
}) | null> {
  const db = createServiceClient()
  const { data: vcs } = await db
    .from('verifiable_credentials')
    .select('*')
    .eq('holder_id', holderId)
    .eq('vc_type', 'degree')
    .eq('status', 'valid')
    .order('issued_at', { ascending: false })

  const degreeVc = (vcs ?? []).find((vc) => isUniversityAcademicVc(vc))
  if (!degreeVc) return null

  const data = (degreeVc.data ?? {}) as Record<string, unknown>
  const graduatedAt =
    typeof data.graduated_at === 'string' ? data.graduated_at : null
  const completedYear = graduatedAt ? new Date(graduatedAt).getFullYear() : null

  return {
    id: `vc-${degreeVc.id}`,
    program: '修士課程',
    program_key: 'master',
    org_name: String(data.university_name ?? degreeVc.issuer_name ?? 'A大学'),
    department: String(data.faculty ?? degreeVc.issuer_dept ?? ''),
    faculty: null,
    cumulative_gpa: null,
    is_current: false,
    completed_at: graduatedAt,
    completed_year: completedYear,
    degree_badge_title: String(data.degree_name ?? '修士（情報理工学）'),
    degree_badge_subtitle: 'A大学発行 — eシール付きデジタル証書',
    credit_progress: [],
    terms: [],
    courses: [],
    verified: true,
    self_claimed: false,
    vc_application_pending: false,
  }
}

export async function getUniversityPortfolioData(
  holderId: string
): Promise<UniversityPortfolioData> {
  const db = createServiceClient()
  const base = stripPrivatePortfolio(await getPortfolioData(holderId))

  const { data: enrollments } = await db
    .from('academic_enrollments')
    .select('id, vc_id')
    .eq('holder_id', holderId)

  const verifiedByEnrollment = new Map<string, boolean>()
  for (const en of enrollments ?? []) {
    verifiedByEnrollment.set(en.id, Boolean(en.vc_id))
  }

  let studyRecords: (PortfolioStudyRecord & {
    verified: boolean
    self_claimed: boolean
  })[] = base.study_records.map((r) => ({
    ...r,
    verified: verifiedByEnrollment.get(r.id) ?? true,
    self_claimed: !verifiedByEnrollment.get(r.id),
  }))

  let university_banner: UniversityPortfolioData['university_banner'] =
    studyRecords.length > 0 && studyRecords.every((r) => r.verified)
      ? 'verified'
      : studyRecords.some((r) => !r.verified)
        ? 'self_claimed'
        : 'empty'

  let research = base.research
  let activities = base.activities

  const { data: academicVcs } = await db
    .from('verifiable_credentials')
    .select('vc_type, status, verified, e_sealed, issuer_name, issuer_org_id')
    .eq('holder_id', holderId)
    .in('vc_type', ['degree', 'graduation', 'enrollment'])

  const hasVerifiedUnivVc = (academicVcs ?? []).some((vc) => isUniversityAcademicVc(vc))
  const vcPending = !hasVerifiedUnivVc && (await hasPendingGraduationRequest(holderId))

  if (hasVerifiedUnivVc) {
    const verifiedEnrollment = await buildVerifiedEnrollmentFromDegreeVc(holderId)
    if (verifiedEnrollment) {
      studyRecords = [verifiedEnrollment]
      university_banner = 'verified'
      research = await buildSelfClaimedResearch(holderId)
      activities = await buildSelfClaimedActivities(holderId)
    }
  } else if (!hasVerifiedUnivVc) {
    const selfEnrollment = await buildSelfClaimedEnrollment(holderId, vcPending)
    if (selfEnrollment) {
      studyRecords = [selfEnrollment]
      university_banner = 'self_claimed'
      research = await buildSelfClaimedResearch(holderId)
      activities = await buildSelfClaimedActivities(holderId)
    } else if (studyRecords.length === 0) {
      university_banner = 'empty'
    }
  }

  return {
    ...base,
    study_records: studyRecords,
    research,
    activities,
    endorsements: [],
    eval_items: [],
    eval_unread_count: 0,
    phd_score: null,
    phd_score_rationale: null,
    phd_basis: [],
    university_banner,
  }
}
