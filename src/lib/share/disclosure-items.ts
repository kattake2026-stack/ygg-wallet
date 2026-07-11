export const DISCLOSURE_ITEM_OPTIONS = [
  {
    key: 'study_records',
    label: '学修記録の科目別成績詳細',
    description: '履修科目・成績・GPAの詳細',
  },
  {
    key: 'private_endorsement_messages',
    label: 'エンドースの応援メッセージ',
    description: '本人専用の成長支援メッセージ',
  },
  {
    key: 'phd_score_rationale',
    label: 'PhDスコアの算出根拠ログ',
    description: 'スコア算出の根拠データ',
  },
  {
    key: 'career_record',
    label: 'キャリア記録の詳細',
    description: '職歴・プロジェクトの詳細',
  },
] as const

export type DisclosureItemKey = (typeof DISCLOSURE_ITEM_OPTIONS)[number]['key']

export function disclosureItemLabel(key: string): string {
  return (
    DISCLOSURE_ITEM_OPTIONS.find((o) => o.key === key)?.label ?? key
  )
}
