import { createServiceClient } from '@/lib/supabase/service'
import {
  getBaselineCareerPayload,
  getFullCareerPayload,
} from '@/lib/career/demo-career-payload'
import {
  getActiveHrLinkRequest,
  hasCompletedHrLinkRequest,
} from '@/lib/career/hr-link-queries'
import { mapPayloadToRecords } from '@/lib/career/map-payload'

export type CareerProject = {
  id: string
  name: string
  period: string | null
  role: string | null
  team_size: number | null
  skill_tags: string[]
}

export type CareerEvaluation = {
  id: string
  period: string
  rating: string
  summary: string
  ai_masked: boolean
}

export type CareerAward = {
  id: string
  name: string
  issued_at: string | null
  issuer_dept: string | null
  vc_issued: boolean
  vc_id: string | null
}

export type CareerRecordItem = {
  id: string
  org_id: string | null
  org_name: string
  department: string | null
  position: string | null
  start_date: string | null
  end_date: string | null
  is_current: boolean
  hr_link_status: string | null
  projects: CareerProject[]
  evaluations: CareerEvaluation[]
  awards: CareerAward[]
}

export type HrLinkRequestSummary = {
  id: string
  status: string
  requested_at: string
}

export type CareerSyncState =
  | 'baseline'
  | 'update_pending'
  | 'update_processing'
  | 'latest'

export type CareerPortfolioData = {
  records: CareerRecordItem[]
  hr_linked: boolean
  link_request: HrLinkRequestSummary | null
  sync_state: CareerSyncState
  can_request_update: boolean
}

function formatPeriod(start: string | null, end: string | null, isCurrent: boolean) {
  const startLabel = start
    ? `${start.slice(0, 4)}年${Number(start.slice(5, 7))}月`
    : ''
  if (isCurrent) return `${startLabel}〜現在 / 現職`
  if (end) {
    return `${startLabel}〜${end.slice(0, 4)}年${Number(end.slice(5, 7))}月`
  }
  return startLabel
}

async function loadRecordsFromDb(holderId: string): Promise<CareerRecordItem[]> {
  const db = createServiceClient()
  const { data: records, error } = await db
    .from('career_records')
    .select('*')
    .eq('holder_id', holderId)
    .order('start_date', { ascending: false })

  if (error) throw new Error('キャリア記録の取得に失敗しました')

  const items: CareerRecordItem[] = []

  for (const rec of records ?? []) {
    const isCurrent = !rec.end_date
    const [{ data: projects }, { data: evaluations }, { data: awards }] =
      await Promise.all([
        db
          .from('career_projects')
          .select('*')
          .eq('career_id', rec.id)
          .order('sort_order', { ascending: true }),
        db
          .from('career_evaluations')
          .select('*')
          .eq('career_id', rec.id)
          .order('sort_order', { ascending: true }),
        db
          .from('career_awards')
          .select('*')
          .eq('career_id', rec.id)
          .order('issued_at', { ascending: false }),
      ])

    items.push({
      id: rec.id,
      org_id: rec.org_id,
      org_name: rec.org_name,
      department: rec.department,
      position: rec.position,
      start_date: rec.start_date,
      end_date: rec.end_date,
      is_current: isCurrent,
      hr_link_status: rec.hr_link_status,
      projects: (projects ?? []).map((p) => ({
        id: p.id,
        name: p.name,
        period: p.period,
        role: p.role,
        team_size: p.team_size,
        skill_tags: (p.skill_tags as string[]) ?? [],
      })),
      evaluations: (evaluations ?? []).map((e) => ({
        id: e.id,
        period: e.period,
        rating: e.rating,
        summary: e.summary,
        ai_masked: Boolean(e.ai_masked),
      })),
      awards: (awards ?? []).map((a) => ({
        id: a.id,
        name: a.name,
        issued_at: a.issued_at,
        issuer_dept: a.issuer_dept,
        vc_issued: Boolean(a.vc_issued),
        vc_id: a.vc_id,
      })),
    })
  }

  return items
}

function resolveSyncState(
  linkRequest: HrLinkRequestSummary | null,
  completed: boolean
): CareerSyncState {
  if (completed) return 'latest'
  if (linkRequest?.status === 'pending') return 'update_pending'
  if (linkRequest?.status === 'masked') return 'update_processing'
  return 'baseline'
}

export async function getCareerPortfolioData(
  holderId: string
): Promise<CareerPortfolioData> {
  const linkRequestRow = await getActiveHrLinkRequest(holderId)
  const completed = await hasCompletedHrLinkRequest(holderId)

  const linkRequest = linkRequestRow
    ? {
        id: linkRequestRow.id,
        status: linkRequestRow.status,
        requested_at: linkRequestRow.requested_at,
      }
    : null

  const sync_state = resolveSyncState(linkRequest, completed)

  if (completed) {
    const dbRecords = await loadRecordsFromDb(holderId)
    if (dbRecords.length > 0) {
      return {
        records: dbRecords,
        hr_linked: true,
        link_request: null,
        sync_state: 'latest',
        can_request_update: false,
      }
    }
    const full = getFullCareerPayload(holderId)
    if (full) {
      return {
        records: mapPayloadToRecords(full, 'linked'),
        hr_linked: true,
        link_request: null,
        sync_state: 'latest',
        can_request_update: false,
      }
    }
  }

  const baseline = getBaselineCareerPayload(holderId)
  let records = await loadRecordsFromDb(holderId)

  if (records.length === 0 && baseline) {
    records = mapPayloadToRecords(baseline, 'baseline')
  }

  if (holderId === 'U004' && records.length === 0 && baseline) {
    records = mapPayloadToRecords(baseline, 'baseline')
  }

  const hasBaseline = records.length > 0

  return {
    records,
    hr_linked: hasBaseline,
    link_request: linkRequest,
    sync_state,
    can_request_update: hasBaseline && !linkRequest && !completed,
  }
}

export { formatPeriod }
