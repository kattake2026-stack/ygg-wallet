import type { DemoCareerPayload } from '@/lib/career/demo-career-payload'
import type { CareerRecordItem } from '@/lib/career/queries'

export function mapPayloadToRecords(
  payload: DemoCareerPayload,
  hrLinkStatus: string
): CareerRecordItem[] {
  return payload.records.map((rec) => ({
    id: rec.id,
    org_id: rec.org_id,
    org_name: rec.org_name,
    department: rec.department,
    position: rec.position,
    start_date: rec.start_date,
    end_date: rec.end_date,
    is_current: rec.is_current,
    hr_link_status: hrLinkStatus,
    projects: rec.projects.map((p) => ({
      id: p.id,
      name: p.name,
      period: p.period,
      role: p.role,
      team_size: p.team_size,
      skill_tags: p.skill_tags,
    })),
    evaluations: rec.evaluations.map((e) => ({
      id: e.id,
      period: e.period,
      rating: e.rating,
      summary: e.summary,
      ai_masked: true,
    })),
    awards: rec.awards.map((a) => ({
      id: a.id,
      name: a.name,
      issued_at: a.issued_at,
      issuer_dept: a.issuer_dept,
      vc_issued: false,
      vc_id: null,
    })),
  }))
}
