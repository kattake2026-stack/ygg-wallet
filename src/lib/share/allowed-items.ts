export const VC_LIST_TYPES = [
  'enrollment',
  'degree',
  'graduation',
  'internship',
  'badge',
] as const

export const LOCKED_ITEM_CATALOG: Record<
  string,
  { label: string; requestKey: string }
> = {
  study_records: {
    label: '学修記録の科目別成績詳細',
    requestKey: 'study_records',
  },
  private_endorsement_messages: {
    label: '各エンドースの応援メッセージ（成長支援目的・本人専用）',
    requestKey: 'private_endorsement_messages',
  },
  phd_score_rationale: {
    label: 'PhDスコアの算出根拠ログ',
    requestKey: 'phd_score_rationale',
  },
  career_record_detail: {
    label: 'キャリア記録の詳細',
    requestKey: 'career_record',
  },
}

export function includesAllowedItem(
  allowedItems: string[],
  item: string
): boolean {
  return allowedItems.includes(item)
}

export function vcTypeAllowed(
  vcType: string,
  allowedItems: string[]
): boolean {
  if (vcType === 'endorsement') {
    return includesAllowedItem(allowedItems, 'endorsements')
  }
  if (VC_LIST_TYPES.includes(vcType as (typeof VC_LIST_TYPES)[number])) {
    return includesAllowedItem(allowedItems, 'vc_list')
  }
  return false
}

export function getLockedItems(allowedItems: string[]): string[] {
  const lockedKeys = [
    'private_endorsement_messages',
    'study_records',
    'phd_score_rationale',
  ] as const

  return lockedKeys
    .filter((key) => !allowedItems.includes(key))
    .map((key) => LOCKED_ITEM_CATALOG[key].label)
}
