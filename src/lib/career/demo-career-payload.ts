export type DemoCareerPayload = {
  records: Array<{
    id: string
    org_id: string
    org_name: string
    department: string | null
    position: string | null
    start_date: string | null
    end_date: string | null
    is_current: boolean
    projects: Array<{
      id: string
      name: string
      period: string | null
      role: string | null
      team_size: number | null
      skill_tags: string[]
      sort_order: number
    }>
    evaluations: Array<{
      id: string
      period: string
      rating: string
      summary: string
      sort_order: number
    }>
    awards: Array<{
      id: string
      name: string
      issued_at: string | null
      issuer_dept: string | null
    }>
  }>
}

export function getDemoCareerPayload(holderId: string): DemoCareerPayload | null {
  if (holderId === 'U003') return U003_CAREER
  if (holderId === 'U004') return U004_FULL_CAREER
  return null
}

/** ① 25年度上期まで保有（ベースライン） */
export function getBaselineCareerPayload(holderId: string): DemoCareerPayload | null {
  if (holderId === 'U004') return U004_BASELINE_CAREER
  return null
}

/** ⑤ HR還元後の最新データ */
export function getFullCareerPayload(holderId: string): DemoCareerPayload | null {
  return getDemoCareerPayload(holderId)
}

const U004_BASELINE_CAREER: DemoCareerPayload = {
  records: [
    {
      id: 'career-u004-current',
      org_id: 'ORG-GHI',
      org_name: '株式会社GHI',
      department: '営業DX部',
      position: 'DXソリューション推進グループ',
      start_date: '2024-04-01',
      end_date: null,
      is_current: true,
      projects: [
        {
          id: 'proj-u004-1',
          name: '顧客向け営業DXシステム導入支援プロジェクト',
          period: '2024年6月〜2025年3月',
          role: 'PM補佐',
          team_size: 8,
          skill_tags: ['PM補佐', '顧客折衝', 'Salesforce'],
          sort_order: 1,
        },
      ],
      evaluations: [
        {
          id: 'eval-u004-1',
          period: '2025年度 上期',
          rating: 'A',
          summary:
            '顧客折衝において自律的な提案力が向上。複数顧客の要件を構造化して整理し、提案精度が前期比で向上した点が評価された。',
          sort_order: 1,
        },
      ],
      awards: [],
    },
  ],
}

const U004_FULL_CAREER: DemoCareerPayload = {
  records: [
    {
      id: 'career-u004-current',
      org_id: 'ORG-GHI',
      org_name: '株式会社GHI',
      department: '営業DX部',
      position: 'DXソリューション推進グループ',
      start_date: '2024-04-01',
      end_date: null,
      is_current: true,
      projects: [
        {
          id: 'proj-u004-1',
          name: '顧客向け営業DXシステム導入支援プロジェクト',
          period: '2024年6月〜2025年3月',
          role: 'PM補佐',
          team_size: 8,
          skill_tags: ['PM補佐', '顧客折衝', 'Salesforce'],
          sort_order: 1,
        },
        {
          id: 'proj-u004-2',
          name: '社内業務効率化プロジェクト（AI活用）',
          period: '2025年4月〜2025年9月',
          role: 'メンバー',
          team_size: 5,
          skill_tags: ['AI活用', '業務改善'],
          sort_order: 2,
        },
      ],
      evaluations: [
        {
          id: 'eval-u004-1',
          period: '2025年度 上期',
          rating: 'A',
          summary:
            '顧客折衝において自律的な提案力が向上。複数顧客の要件を構造化して整理し、提案精度が前期比で向上した点が評価された。',
          sort_order: 1,
        },
        {
          id: 'eval-u004-2',
          period: '2024年度 下期',
          rating: 'B',
          summary:
            'DX部門への異動初期として基礎業務は達成。新しい技術領域への習得意欲が高く評価されたが、成果の定量的な可視化に改善の余地あり。',
          sort_order: 2,
        },
      ],
      awards: [
        {
          id: 'award-u004-1',
          name: '営業DX部門 第3四半期 最優秀メンバー賞',
          issued_at: '2025-09-01',
          issuer_dept: '株式会社GHI 人事部',
        },
      ],
    },
    {
      id: 'career-u004-past',
      org_id: 'ORG-GHI',
      org_name: '株式会社GHI',
      department: '営業部',
      position: '第二営業グループ',
      start_date: '2022-04-01',
      end_date: '2024-03-31',
      is_current: false,
      projects: [],
      evaluations: [],
      awards: [],
    },
  ],
}

const U003_CAREER: DemoCareerPayload = {
  records: [
    {
      id: 'career-u003-current',
      org_id: 'ORG-GHI',
      org_name: '株式会社GHI',
      department: '営業DX部',
      position: 'DXソリューション推進グループ',
      start_date: '2024-04-01',
      end_date: null,
      is_current: true,
      projects: [
        {
          id: 'proj-u003-1',
          name: '顧客向け営業DXシステム導入支援プロジェクト',
          period: '2024年6月〜2025年3月',
          role: 'PM補佐',
          team_size: 8,
          skill_tags: ['PM補佐', '顧客折衝', 'Salesforce'],
          sort_order: 1,
        },
        {
          id: 'proj-u003-2',
          name: '社内業務効率化プロジェクト（AI活用）',
          period: '2023年10月〜2024年3月',
          role: 'メンバー',
          team_size: null,
          skill_tags: ['AI活用', '業務改善'],
          sort_order: 2,
        },
      ],
      evaluations: [
        {
          id: 'eval-u003-1',
          period: '2025年度 上期',
          rating: 'A',
          summary:
            '顧客折衝において自律的な提案力が向上。複数顧客の要件を構造化して整理し、提案精度が前期比で向上した点が評価された。',
          sort_order: 1,
        },
        {
          id: 'eval-u003-2',
          period: '2024年度 下期',
          rating: 'B',
          summary:
            'DX部門への異動初期として基礎業務は達成。新しい技術領域への習得意欲が高く評価されたが、成果の定量的な可視化に改善の余地あり。',
          sort_order: 2,
        },
      ],
      awards: [
        {
          id: 'award-u003-1',
          name: '営業DX部門 第3四半期 最優秀メンバー賞',
          issued_at: '2025-09-01',
          issuer_dept: '株式会社GHI 人事部',
        },
      ],
    },
    {
      id: 'career-u003-past',
      org_id: 'ORG-GHI',
      org_name: '株式会社GHI',
      department: '営業部',
      position: '第二営業グループ',
      start_date: '2022-04-01',
      end_date: '2024-03-31',
      is_current: false,
      projects: [],
      evaluations: [],
      awards: [],
    },
  ],
}
