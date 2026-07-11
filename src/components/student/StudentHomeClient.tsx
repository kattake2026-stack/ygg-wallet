'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import CountUp from '@/components/student/delight/CountUp'
import { useStudentDelight } from '@/components/student/delight/StudentDelightProvider'
import type { WalletHomeData } from '@/lib/wallet/home-queries'

function firstName(fullName: string) {
  const parts = fullName.trim().split(/\s+/)
  return parts.length > 1 ? parts[1] : parts[0]
}

function statusBadge(status: string, selfClaimed: boolean) {
  if (selfClaimed) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FAEEDA] px-2 py-0.5 text-[10px] font-semibold text-[#633806]">
        申告
      </span>
    )
  }
  if (status === 'valid') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f4ec] px-2 py-0.5 text-[10px] font-semibold text-[#085041]">
        <i className="ti ti-check text-[11px]" aria-hidden="true" />
        有効
      </span>
    )
  }
  return (
    <span className="rounded-full bg-[#f4f6f9] px-2 py-0.5 text-[10px] font-semibold text-[#566270]">
      {status}
    </span>
  )
}

export default function StudentHomeClient({ data }: { data: WalletHomeData }) {
  const { showToast, showEndorseScroll } = useStudentDelight()
  const booted = useRef(false)
  const givenName = firstName(data.name)

  useEffect(() => {
    if (booted.current) return
    booted.current = true

    setTimeout(() => {
      showToast(
        `おかえりなさい、${givenName}さん`,
        `今週 ${data.weekly_views} 件があなたのウォレットを参照しました`,
        'info',
        4600
      )
    }, 900)

    if (data.endorse_ceremony) {
      setTimeout(() => {
        showEndorseScroll(data.endorse_ceremony!)
      }, 3200)
    }
  }, [data, givenName, showToast, showEndorseScroll])

  return (
    <div>
      {/* Daily ribbon */}
      <div className="student-daily-ribbon relative mb-3.5 flex items-center gap-3 overflow-hidden rounded-[10px] border border-black/5 bg-gradient-to-br from-[#eaf6ff] to-[#e7f7ee] px-4 py-3">
        <div className="relative z-10 flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[11px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] text-white shadow-md">
          <i className="ti ti-sparkles text-lg" aria-hidden="true" />
        </div>
        <div className="relative z-10 flex-1">
          <div className="text-xs font-medium text-[#15202e]">
            おかえりなさい、{givenName}さん
          </div>
          <div className="mt-0.5 text-[11px] text-[#566270]">{data.welcome_sub}</div>
        </div>
        {data.login_streak > 0 && (
          <span className="relative z-10 inline-flex items-center gap-1 rounded-full border border-black/5 bg-white px-2.5 py-1 text-[11px] font-bold text-[#1d4e87] shadow-sm">
            <i className="ti ti-trending-up student-flame text-xs text-[#e63950]" aria-hidden="true" />
            <CountUp value={data.login_streak} suffix="日連続" className="text-[11px]" />
          </span>
        )}
      </div>

      {/* Week notice */}
      <div className="mb-3.5 flex items-center gap-2.5 rounded-[10px] border border-black/5 bg-[#f4f6f9] px-3.5 py-2.5">
        <i className="ti ti-building text-[22px] text-[#1d4e87]" aria-hidden="true" />
        <div className="flex-1">
          <div className="text-xs font-medium text-[#15202e]">
            今週、アカデミア・IT系企業・他大学ユーザーを含む
            <CountUp value={data.weekly_views} className="mx-0.5" />
            件があなたの情報を参照しました
          </div>
          <div className="mt-0.5 text-[11px] text-[#566270]">
            大学・研究機関 / IT系企業 / 他大学関係者 — 先週比 +2件
          </div>
        </div>
        <Link
          href="/student/wallet/share"
          className="shrink-0 rounded-[10px] border border-black/10 bg-white px-3 py-1.5 text-[11px] text-[#566270] hover:bg-[#f4f6f9]"
        >
          詳細
        </Link>
      </div>

      {/* Hero */}
      <div className="relative mb-3.5 overflow-hidden rounded-2xl bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-[22px] py-[22px] shadow-[0_8px_24px_rgba(31,111,178,0.22)]">
        <div className="absolute -right-[30px] -top-[30px] h-40 w-40 rounded-full bg-white/10" />
        <div className="absolute right-10 -bottom-[50px] h-[120px] w-[120px] rounded-full bg-white/[0.07]" />
        <div className="relative">
          <div className="text-[10px] text-white/70 mb-1">あなたのウォレット</div>
          <h2 className="text-[19px] font-bold text-white mb-3">{data.name}さんの歩み</h2>
          <div className="flex flex-wrap gap-1.5">
            {data.hero_tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-white/40 bg-white/10 px-2.5 py-1 text-[10px] font-medium text-white"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Stats with count-up */}
      <div className="mb-3.5 grid grid-cols-3 gap-2.5">
        <div className="rounded-[10px] border border-black/5 bg-white p-3.5 shadow-sm">
          <div className="mb-0.5 flex items-baseline justify-between gap-1">
            <CountUp value={data.stats.vc_count} className="text-[22px] font-bold text-[#15202e]" />
            {data.stat_deltas.vc && (
              <span className="rounded-full bg-[#e8f4ec] px-1.5 py-px text-[9.5px] font-bold text-[#085041]">
                {data.stat_deltas.vc}
              </span>
            )}
          </div>
          <div className="text-[10px] font-medium text-[#566270]">VC / 証明</div>
        </div>
        <div className="rounded-[10px] border border-black/5 bg-white p-3.5 shadow-sm">
          <div className="mb-0.5 flex items-baseline justify-between gap-1">
            <CountUp
              value={data.stats.endorsement_count}
              className="text-[22px] font-bold text-[#15202e]"
            />
            {data.stat_deltas.endorse && (
              <span className="rounded-full bg-[#e8f4ec] px-1.5 py-px text-[9.5px] font-bold text-[#085041]">
                {data.stat_deltas.endorse}
              </span>
            )}
          </div>
          <div className="text-[10px] font-medium text-[#566270]">エンドースメント</div>
        </div>
        <div className="rounded-[10px] border border-black/5 bg-white p-3.5 shadow-sm">
          <div className="mb-0.5 flex items-baseline justify-between gap-1">
            <CountUp value={data.weekly_views} className="text-[22px] font-bold text-[#15202e]" />
            {data.stat_deltas.views && (
              <span className="rounded-full bg-[#e8f4ec] px-1.5 py-px text-[9.5px] font-bold text-[#085041]">
                {data.stat_deltas.views}
              </span>
            )}
          </div>
          <div className="text-[10px] font-medium text-[#566270]">今週の参照数</div>
        </div>
      </div>

      {/* Next actions */}
      {data.actions.length > 0 && (
        <>
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-[13px] font-medium text-[#15202e]">次のアクション</h3>
          </div>
          <div className="mb-3.5 flex flex-col gap-1.5">
            {data.actions.map((action) => (
              <Link
                key={action.id}
                href={action.href}
                className="flex items-center gap-2.5 rounded-[10px] border border-black/5 bg-white px-3.5 py-3 shadow-sm transition-all hover:-translate-y-px hover:border-black/10 hover:shadow-md"
              >
                <div
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    action.urgency === 'urgent'
                      ? 'bg-[#e63950] shadow-[0_0_0_3px_rgba(230,57,80,0.15)]'
                      : 'bg-[#1d4e87]'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-[#15202e]">{action.title}</div>
                  <div className="mt-0.5 truncate text-[11px] text-[#566270]">{action.meta}</div>
                </div>
                {action.timeLabel && (
                  <span className="shrink-0 text-[10px] text-[#93a0ad]">{action.timeLabel}</span>
                )}
              </Link>
            ))}
          </div>
        </>
      )}

      {/* Recent VCs */}
      <div className="mb-2.5 flex items-center justify-between mt-3.5">
        <h3 className="text-[13px] font-medium text-[#15202e]">最近の証明</h3>
        <Link href="/student/wallet/vcs" className="text-[11px] text-[#2a9d6f] hover:underline">
          すべて見る
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {data.recent_vcs.map((vc) => (
          <div
            key={vc.id}
            className="student-vc-mini relative overflow-hidden rounded-[10px] border border-[#2a9d6f]/35 bg-white p-2.5 before:absolute before:bottom-0 before:left-0 before:top-0 before:w-[3px] before:bg-gradient-to-b before:from-[#1f6fb2] before:to-[#2a9d6f]"
          >
            <div className="text-[10px] text-[#566270] mb-0.5">{vc.issuer_name}</div>
            <div className="text-xs font-medium text-[#15202e] mb-1.5 line-clamp-2">
              {vc.title}
            </div>
            {statusBadge(vc.status, vc.self_claimed)}
          </div>
        ))}
      </div>
    </div>
  )
}
