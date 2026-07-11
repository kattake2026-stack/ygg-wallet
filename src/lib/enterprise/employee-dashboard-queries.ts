import type { EnterpriseContext } from '@/lib/enterprise/get-enterprise-context'

export type EmployeeDashboardData = {
  employee: {
    name: string
    department: string | null
    position: string | null
    org_name: string
  }
  stats: {
    career_records: number
    project_count: number
    evaluation_count: number
    badge_count: number
  }
  stat_deltas: {
    career: string
    project: string
    evaluation: string
    badge: string
  }
  hr_status: {
    label: string
    tone: 'ok' | 'pending' | 'processing' | 'latest'
    description: string
  }
  actions: Array<{
    id: string
    urgency: 'urgent' | 'info'
    title: string
    meta: string
    time_label: string
    href: string
  }>
}

export async function getEmployeeDashboard(
  ctx: EnterpriseContext
): Promise<EmployeeDashboardData> {
  const { getCareerPortfolioData } = await import('@/lib/career/queries')

  const career = await getCareerPortfolioData(ctx.holderId)
  const projects = career.records.flatMap((r) => r.projects)
  const evaluations = career.records.flatMap((r) => r.evaluations)
  const awards = career.records.flatMap((r) => r.awards)

  const hrStatusMap = {
    baseline: {
      label: 'ベースライン連携済み',
      tone: 'ok' as const,
      description: '25年度上期までのキャリアデータを保有しています',
    },
    update_pending: {
      label: '最新データ還元依頼中',
      tone: 'pending' as const,
      description: '人事部門（佐々木 恵）が依頼を確認しています',
    },
    update_processing: {
      label: 'HR連携・AIマスク処理中',
      tone: 'processing' as const,
      description: '人事部門が連携内容を確認・許諾待ちです',
    },
    latest: {
      label: '最新データ反映済み',
      tone: 'latest' as const,
      description: 'HRシステムから最新キャリアデータが還元されています',
    },
  }

  const hr = hrStatusMap[career.sync_state]
  const actions: EmployeeDashboardData['actions'] = []

  if (career.can_request_update) {
    actions.push({
      id: 'hr-request',
      urgency: 'urgent',
      title: 'HRシステムから最新キャリアデータの還元を依頼できます',
      meta: 'キャリアウォレット — HR連携依頼',
      time_label: '要対応',
      href: '#career-wallet',
    })
  }

  if (career.sync_state === 'update_pending') {
    actions.push({
      id: 'hr-waiting',
      urgency: 'info',
      title: 'HR最新データ還元依頼を送信済みです',
      meta: '佐々木 恵（人事部門）が処理します',
      time_label: '処理待ち',
      href: '#career-wallet',
    })
  }

  if (career.sync_state === 'latest') {
    actions.push({
      id: 'hr-done',
      urgency: 'info',
      title: '最新キャリアデータの還元が完了しました',
      meta: '表彰バッジVCの確認 — キャリアウォレット',
      time_label: '完了',
      href: '#career-wallet',
    })
  }

  return {
    employee: {
      name: ctx.name,
      department: ctx.department,
      position: ctx.position,
      org_name: '株式会社GHI',
    },
    stats: {
      career_records: career.records.length,
      project_count: projects.length,
      evaluation_count: evaluations.length,
      badge_count: awards.filter((a) => a.vc_issued).length,
    },
    stat_deltas: {
      career: career.sync_state === 'latest' ? '+1 異動歴' : '25上期末まで',
      project: career.sync_state === 'latest' ? '+1 件' : `${projects.length} 件`,
      evaluation: career.sync_state === 'latest' ? '+1 期' : `${evaluations.length} 期`,
      badge: awards.some((a) => a.vc_issued) ? 'VC済み' : '未発行',
    },
    hr_status: hr,
    actions,
  }
}
