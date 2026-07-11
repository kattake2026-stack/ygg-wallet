'use client'

import Link from 'next/link'
import { format } from 'date-fns'
import { ja } from 'date-fns/locale'
import { useEffect, useState } from 'react'

type DashboardData = {
  stats: {
    viewed_count: number
    bookmark_count: number
    unread_actions: number
  }
  recent_candidates: Array<{
    holder_id: string
    name: string
    affiliation: string
    avatar_color: string | null
    avatar_initial: string | null
    is_bookmarked: boolean
    viewed_at: string
  }>
}

export default function EnterpriseDashboardClient() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/enterprise/dashboard')
      .then((r) => r.json())
      .then((json) => {
        if (json.data) setData(json.data)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="py-20 text-center text-sm text-[#93a0ad]">読み込み中...</div>
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-[#e63950]/30 bg-[#FCEBEB] px-4 py-8 text-center text-sm text-[#633806]">
        ダッシュボードの読み込みに失敗しました
      </div>
    )
  }

  return (
    <div>
      <div className="mb-[18px] grid grid-cols-4 gap-[11px]">
        <StatCard label="閲覧候補者" value={data.stats.viewed_count} delta="+2 今週" deltaType="up" />
        <StatCard label="ブックマーク" value={data.stats.bookmark_count} delta="±0" deltaType="flat" />
        <StatCard
          label="未対応アクション"
          value={data.stats.unread_actions}
          delta="要確認"
          deltaType="alert"
        />
        <StatCard label="エンドース滞留中" value={3} delta="要対応" deltaType="alert" />
      </div>

      <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#93a0ad]">
        対応が必要なアクション
      </div>
      <div className="mb-5 space-y-2">
        <ActionItem
          dot="u"
          title="エンドース依頼が3件、未記入のまま滞留しています（最長14日経過）"
          meta="インターン受け入れ部門側 — エンドース発行 > 依頼受信・滞留で確認"
          badge="要対応"
        />
        <ActionItem
          dot="u"
          title="田村 美咲さん（元 新規事業部）から再入社非公式面談の打診が届いています"
          meta="アルムナイ管理 — 本日受信"
          badge="本日"
        />
        <ActionItem
          dot="b"
          title="田中 葵さんのウォレット検証が完了しました"
          meta="VC署名確認済み・エンドース3件確認 — ATS連携：未連携"
          badge="昨日"
        />
      </div>

      <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#93a0ad]">
        最近閲覧した候補者
      </div>
      <div className="grid grid-cols-3 gap-2">
        {data.recent_candidates.map((c) => (
          <Link
            key={c.holder_id}
            href={`/enterprise/portal/candidates/${c.holder_id}`}
            className="rounded-2xl border border-black/10 bg-white p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#2a7a9b]/40 hover:shadow-md"
          >
            <div className="mb-2 flex items-center gap-2">
              <div
                className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full text-[11px] font-medium text-white"
                style={{ backgroundColor: c.avatar_color ?? '#566270' }}
              >
                {c.avatar_initial ?? c.name.slice(0, 1)}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-[#15202e]">{c.name}</div>
                <div className="truncate text-[10px] text-[#566270]">{c.affiliation}</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {c.is_bookmarked && (
                <span className="rounded-full bg-[#FAEEDA] px-2 py-0.5 text-[10px] font-semibold text-[#633806]">
                  ブックマーク
                </span>
              )}
              <span className="rounded-full bg-[#E6F1FB] px-2 py-0.5 text-[10px] font-semibold text-[#0C447C]">
                閲覧済み
              </span>
            </div>
            <div className="mt-2 text-[10px] text-[#93a0ad]">
              {format(new Date(c.viewed_at), 'M/d HH:mm', { locale: ja })}
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  delta,
  deltaType,
}: {
  label: string
  value: number
  delta: string
  deltaType: 'up' | 'flat' | 'alert'
}) {
  const deltaClass =
    deltaType === 'up'
      ? 'bg-[#e8f4ec] text-[#085041]'
      : deltaType === 'alert'
        ? 'bg-[#FCEBEB] text-[#9a2230]'
        : 'bg-[#f4f6f9] text-[#93a0ad]'

  return (
    <div className="relative overflow-hidden rounded-[10px] border border-black/10 bg-white px-[15px] py-[13px] shadow-sm before:absolute before:bottom-0 before:left-0 before:top-0 before:w-[3px] before:bg-gradient-to-b before:from-[#1f6fb2] before:to-[#2a9d6f]">
      <div className="flex items-baseline justify-between gap-1.5">
        <div className="text-2xl font-bold leading-none text-[#15202e]">{value}</div>
        <span className={`rounded-full px-1.5 py-px text-[9.5px] font-bold ${deltaClass}`}>
          {delta}
        </span>
      </div>
      <div className="mt-1.5 text-[10.5px] text-[#566270]">{label}</div>
    </div>
  )
}

function ActionItem({
  dot,
  title,
  meta,
  badge,
}: {
  dot: 'u' | 'g' | 'b'
  title: string
  meta: string
  badge: string
}) {
  const dotClass =
    dot === 'u'
      ? 'bg-[#e63950] shadow-[0_0_0_3px_rgba(230,57,80,0.15)]'
      : dot === 'g'
        ? 'bg-[#2a9d6f]'
        : 'bg-[#2a7a9b]'

  return (
    <div className="flex items-center gap-[11px] rounded-[10px] border border-black/10 bg-white px-3.5 py-3 shadow-sm">
      <div className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`} />
      <div className="min-w-0 flex-1">
        <div className="text-[12.5px] font-medium leading-snug text-[#15202e]">{title}</div>
        <div className="mt-0.5 text-[11px] text-[#566270]">{meta}</div>
      </div>
      <span className="shrink-0 text-[10px] text-[#93a0ad]">{badge}</span>
    </div>
  )
}
