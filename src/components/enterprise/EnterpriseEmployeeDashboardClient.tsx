'use client'

import { useCallback, useEffect, useState } from 'react'
import CareerPortfolioClient from '@/components/student/CareerPortfolioClient'

type DashboardData = {
  stats: {
    career_records: number
    project_count: number
    evaluation_count: number
    badge_count: number
  }
  stat_deltas: Record<string, string>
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

function StatCard({
  label,
  value,
  delta,
}: {
  label: string
  value: number
  delta: string
}) {
  return (
    <div className="relative overflow-hidden rounded-[10px] border border-black/5 bg-white px-[15px] py-[13px] shadow-sm">
      <div className="absolute bottom-0 left-0 top-0 w-[3px] bg-gradient-to-b from-[#1f6fb2] to-[#2a9d6f]" />
      <div className="text-2xl font-bold leading-none text-[#15202e]">{value}</div>
      <div className="mt-1 text-[10px] text-[#566270]">{label}</div>
      <div className="mt-1 text-[10px] text-[#2a9d6f]">{delta}</div>
    </div>
  )
}

const HR_TONE_CLASS = {
  ok: 'border-[#9CC7F0] bg-[#E6F1FB] text-[#0C447C]',
  pending: 'border-[#FAC775] bg-[#FAEEDA] text-[#633806]',
  processing: 'border-[#C4B5FD] bg-[#F3E8FF] text-[#534AB7]',
  latest: 'border-[#9CC7F0] bg-[#E6F1FB] text-[#085041]',
}

export default function EnterpriseEmployeeDashboardClient({
  holderId,
  employeeName,
}: {
  holderId: string
  employeeName: string
}) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  const loadDashboard = useCallback(() => {
    setLoading(true)
    fetch('/api/enterprise/employee-dashboard')
      .then((r) => r.json())
      .then((json) => {
        if (json.data) setData(json.data)
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  useEffect(() => {
    const onRefresh = () => loadDashboard()
    window.addEventListener('employee-dashboard-refresh', onRefresh)
    return () => window.removeEventListener('employee-dashboard-refresh', onRefresh)
  }, [loadDashboard])

  if (loading) {
    return <div className="py-20 text-center text-sm text-[#93a0ad]">読み込み中...</div>
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-[#e63950]/30 bg-[#FCEBEB] px-4 py-8 text-center text-sm">
        ダッシュボードの読み込みに失敗しました
      </div>
    )
  }

  return (
    <div>
      <div className="mb-[18px] grid grid-cols-4 gap-[11px]">
        <StatCard label="所属・異動歴" value={data.stats.career_records} delta={data.stat_deltas.career} />
        <StatCard label="プロジェクト" value={data.stats.project_count} delta={data.stat_deltas.project} />
        <StatCard label="期末評価" value={data.stats.evaluation_count} delta={data.stat_deltas.evaluation} />
        <StatCard label="表彰バッジVC" value={data.stats.badge_count} delta={data.stat_deltas.badge} />
      </div>

      <div
        className={`mb-4 rounded-[10px] border px-3.5 py-3 text-[11px] leading-relaxed ${HR_TONE_CLASS[data.hr_status.tone]}`}
      >
        <div className="font-bold">{data.hr_status.label}</div>
        <div className="mt-0.5 opacity-90">{data.hr_status.description}</div>
      </div>

      {data.actions.length > 0 && (
        <>
          <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#93a0ad]">
            対応が必要なアクション
          </div>
          <div className="mb-5 space-y-2">
            {data.actions.map((a) => (
              <a
                key={a.id}
                href={a.href}
                className="flex items-center gap-[11px] rounded-[10px] border border-black/10 bg-white px-3.5 py-3 shadow-sm transition hover:border-[#2a7a9b]/30"
              >
                <div
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    a.urgency === 'urgent'
                      ? 'bg-[#e63950] shadow-[0_0_0_3px_rgba(230,57,80,0.15)]'
                      : 'bg-[#2a7a9b]'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-medium leading-snug text-[#15202e]">
                    {a.title}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#566270]">{a.meta}</div>
                </div>
                <span className="shrink-0 text-[10px] text-[#93a0ad]">{a.time_label}</span>
              </a>
            ))}
          </div>
        </>
      )}

      <div id="career-wallet" className="scroll-mt-4">
        <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#93a0ad]">
          キャリアウォレット — {employeeName}
        </div>
        <div className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
          <CareerPortfolioClient holderId={holderId} variant="enterprise" />
        </div>
      </div>
    </div>
  )
}
