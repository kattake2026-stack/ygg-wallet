const CATEGORY_BY_TYPE: Record<string, string> = {
  enrollment: '学歴',
  degree: '学歴',
  graduation: '学歴',
  internship: 'インターン・実績',
  endorsement: 'エンドースメント',
  badge: 'オープンバッジ',
}

export function getVcCategory(vcType: string): string {
  return CATEGORY_BY_TYPE[vcType] ?? 'その他'
}

export function getVcTitle(
  vcType: string,
  data: Record<string, unknown> | null | undefined
): string {
  if (!data) return vcType

  const title = data.title ?? data.degree_name ?? data.badge_name ?? data.activity_name
  if (typeof title === 'string' && title) return title

  switch (vcType) {
    case 'enrollment':
      return '在籍証明'
    case 'degree':
      return '学位証明'
    case 'graduation':
      return '卒業証明'
    case 'internship':
      return 'インターンシップ評価'
    case 'endorsement':
      return 'エンドースメント'
    case 'badge':
      return 'オープンバッジ'
    default:
      return vcType
  }
}

export function formatIssuedAt(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  return `${d.getFullYear()}年${d.getMonth() + 1}月`
}

const UNIVERSITY_ACADEMIC_TYPES = new Set(['degree', 'graduation', 'enrollment'])

export function isUniversityAcademicVc(vc: {
  vc_type: string
  status: string
  verified?: boolean
  e_sealed?: boolean
  issuer_name?: string
  issuer_org_id?: string | null
}): boolean {
  if (!UNIVERSITY_ACADEMIC_TYPES.has(vc.vc_type)) return false
  return (
    vc.status === 'valid' &&
    Boolean(vc.verified) &&
    Boolean(vc.e_sealed) &&
    (vc.issuer_name === 'A大学' || vc.issuer_org_id === 'ORG-A-UNIV')
  )
}

export function shouldShowAlumniVc(vc: {
  vc_type: string
  status: string
  verified?: boolean
  e_sealed?: boolean
  issuer_name?: string
  issuer_org_id?: string | null
}): boolean {
  if (UNIVERSITY_ACADEMIC_TYPES.has(vc.vc_type)) {
    return isUniversityAcademicVc(vc)
  }
  return vc.status === 'valid'
}
