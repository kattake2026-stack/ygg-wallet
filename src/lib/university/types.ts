export type MatchField = {
  label: string
  value: string
  matched: boolean
  note?: string
}

export type DeclaredEnrollment = {
  student_id: string
  graduated_at: string
  faculty: string
  degree_name?: string
}

export type AlumniMatchResult = {
  overall: 'full' | 'partial' | 'none'
  overall_label: string
  mynumber_fields: MatchField[]
  db_fields: MatchField[]
  summary: string
}

export type UniversityAlumniRequest = {
  id: string
  requester_id: string
  requester_name: string
  requester_avatar_color: string | null
  requester_avatar_initial: string | null
  former_name: string | null
  vc_type: string
  vc_type_label: string
  status: string
  status_label: string
  mynumber_verified: boolean
  mynumber_level: number | null
  requested_at: string
  requested_at_label: string
  graduation_label: string | null
  declared_enrollment: DeclaredEnrollment | null
  db_match_result: string | null
  match_details: AlumniMatchResult | null
  old_vc_id: string | null
  result_vc_id: string | null
}

export const UNIVERSITY_ORG_ID = 'ORG-A-UNIV'
