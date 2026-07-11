'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

type DashboardData = {
  stats: {
    enrolled_count: number
    wallet_opened_count: number
    issued_vc_count: number
    monthly_issued_count: number
  }
  stat_deltas: Record<string, string>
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
      <div className="text-2xl font-bold leading-none text-[#15202e]">{value.toLocaleString()}</div>
      <div className="mt-1 text-[10px] text-[#566270]">{label}</div>
      <div className="mt-1 text-[10px] text-[#2a9d6f]">{delta}</div>
    </div>
  )
}

export default function UniversityDashboardClient({
  initialData,
}: {
  initialData?: DashboardData
}) {
  const [data, setData] = useState<DashboardData | null>(initialData ?? null)
  const [loading, setLoading] = useState(!initialData)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (initialData) return

    fetch('/api/university/dashboard', { credentials: 'same-origin' })
      .then(async (r) => {
        const json = await r.json()
        if (json.data) {
          setData(json.data)
          setError(null)
        } else {
          setError(json.error ?? 'ダッシュボードの読み込みに失敗しました')
        }
      })
      .catch(() => setError('ダッシュボードの読み込みに失敗しました'))
      .finally(() => setLoading(false))
  }, [initialData])

  if (loading) {
    return <div className="py-20 text-center text-sm text-[#93a0ad]">読み込み中...</div>
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-[#e63950]/30 bg-[#FCEBEB] px-4 py-8 text-center text-sm">
        {error ?? 'ダッシュボードの読み込みに失敗しました'}
      </div>
    )
  }

  return (
    <div>
      <div className="mb-[18px] grid grid-cols-4 gap-[11px]">
        <StatCard label="在籍学生数" value={data.stats.enrolled_count} delta={data.stat_deltas.enrolled} />
        <StatCard label="ウォレット開設済み" value={data.stats.wallet_opened_count} delta={data.stat_deltas.wallet} />
        <StatCard label="発行済みVC" value={data.stats.issued_vc_count} delta={data.stat_deltas.issued_vc} />
        <StatCard label="今月の証明書発行" value={data.stats.monthly_issued_count} delta={data.stat_deltas.monthly} />
      </div>

      <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#93a0ad]">
        対応が必要なアクション
      </div>
      <div className="mb-5 space-y-2">
        {data.actions.map((a) => (
          <Link
            key={a.id}
            href={a.href}
            className="flex items-center gap-3 rounded-[10px] border border-black/5 bg-white p-3 shadow-sm transition-all hover:-translate-y-px hover:shadow-md"
          >
            <div
              className={`h-2 w-2 shrink-0 rounded-full ${
                a.urgency === 'urgent' ? 'bg-[#e63950]' : 'bg-[#2a7a9b]'
              }`}
            />
            <div className="flex-1">
              <div className="text-[12.5px] font-medium leading-snug text-[#15202e]">{a.title}</div>
              <div className="mt-0.5 text-[11px] text-[#566270]">{a.meta}</div>
            </div>
            <span className="text-[10px] text-[#93a0ad]">{a.time_label}</span>
          </Link>
        ))}
      </div>

      <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#93a0ad]">
        発行種別サマリー（今月）
      </div>
      <div className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
        {data.issue_summary.map((item, i) => (
          <div
            key={item.label}
            className={`flex items-center justify-between py-2.5 ${
              i < data.issue_summary.length - 1 ? 'border-b border-black/5' : ''
            }`}
          >
            <div>
              <div className="text-[12.5px] font-medium text-[#15202e]">{item.label}</div>
              <div className="mt-0.5 text-[10px] text-[#566270]">{item.sub}</div>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                item.pill === 'ok'
                  ? 'bg-[#e8f4ec] text-[#085041]'
                  : 'bg-[#E6F1FB] text-[#0C447C]'
              }`}
            >
              {item.count}件発行
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
