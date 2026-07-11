import { createServiceClient } from '@/lib/supabase/service'
import { UNIVERSITY_ORG_ID } from '@/lib/university/types'

export type UniversityDashboardData = {
  stats: {
    enrolled_count: number
    wallet_opened_count: number
    issued_vc_count: number
    monthly_issued_count: number
  }
  stat_deltas: {
    enrolled: string
    wallet: string
    issued_vc: string
    monthly: string
  }
  actions: Array<{
    id: string
    urgency: 'urgent' | 'info'
    title: string
    meta: string
    time_label: string
    href: string
  }>
  issue_summary: Array<{
    label: string
    sub: string
    count: number
    pill: 'info' | 'ok'
  }>
}

/** Matches ygg-university-v3.html — institution-wide dashboard stats */
const INSTITUTION_ENROLLED = 1247
const INSTITUTION_WALLET_OPENED = 834
const INSTITUTION_ISSUED_VC = 3621
const INSTITUTION_MONTHLY_ISSUED = 142
const DEMO_PENDING_ALUMNI = 2

export async function getUniversityDashboard(
  orgId: string = UNIVERSITY_ORG_ID
): Promise<UniversityDashboardData> {
  const db = createServiceClient()
  const orgIds = orgId === UNIVERSITY_ORG_ID ? [orgId] : [orgId, UNIVERSITY_ORG_ID]
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()

  let pendingCount = DEMO_PENDING_ALUMNI

  try {
    const { data: pendingRequests, error } = await db
      .from('university_vc_requests')
      .select('id')
      .in('university_id', orgIds)
      .in('status', ['pending_match', 'pending', 'partial_match'])

    if (!error && pendingRequests) {
      pendingCount = pendingRequests.length || DEMO_PENDING_ALUMNI
    }
  } catch {
    pendingCount = DEMO_PENDING_ALUMNI
  }

  const actions: UniversityDashboardData['actions'] = []

  if (pendingCount > 0) {
    actions.push({
      id: 'alumni-requests',
      urgency: 'urgent',
      title: `卒業生からの証明書再発行申請が${pendingCount}件届いています`,
      meta: 'VC・証明書発行 — 卒業生発行タブ',
      time_label: '要対応',
      href: '/university/portal/vc?tab=alumni',
    })
  }

  actions.push(
    {
      id: 'bulk-degree',
      urgency: 'urgent',
      title: '修士学位証明書の一括発行申請が3件届いています（2026年3月修了者）',
      meta: 'VC・証明書発行 — eシール付きデジタル証書',
      time_label: '本日',
      href: '/university/portal/vc?tab=pending',
    },
    {
      id: 'rubric',
      urgency: 'info',
      title: '情報理工学系研究科 DP第3軸のルーブリック更新が承認待ちです',
      meta: 'DP・ルーブリック管理 — 研究科長承認待ち',
      time_label: '3日前',
      href: '/university/portal/dp',
    }
  )

  return {
    stats: {
      enrolled_count: INSTITUTION_ENROLLED,
      wallet_opened_count: INSTITUTION_WALLET_OPENED,
      issued_vc_count: INSTITUTION_ISSUED_VC,
      monthly_issued_count: INSTITUTION_MONTHLY_ISSUED,
    },
    stat_deltas: {
      enrolled: '±0',
      wallet: '+38 今月',
      issued_vc: '+142',
      monthly: '+19',
    },
    actions,
    issue_summary: [
      {
        label: '在籍証明（eシール付きデジタル証書）',
        sub: '学認・JPKI連携で真正性担保',
        count: 87,
        pill: 'info',
      },
      {
        label: '修士・博士学位証明',
        sub: 'マクロクレデンシャル / eシール付き',
        count: 12,
        pill: 'info',
      },
      {
        label: 'PBL・課外活動 マイクロクレデンシャルバッジ',
        sub: 'IMS Global Open Badges v3.0準拠',
        count: 38,
        pill: 'ok',
      },
      {
        label: 'オープンバッジ（スキル認定）',
        sub: '短期講座・ワークショップ修了認定',
        count: 5,
        pill: 'ok',
      },
    ],
  }
}
