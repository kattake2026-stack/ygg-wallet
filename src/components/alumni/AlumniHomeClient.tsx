'use client'

import Link from 'next/link'
import CountUp from '@/components/student/delight/CountUp'
import type { AlumniHomeData } from '@/lib/alumni/home-queries'
import { membershipStatusLabel } from '@/lib/alumni/queries'

function firstName(fullName: string) {
  const parts = fullName.trim().split(/\s+/)
  return parts.length > 1 ? parts[1] : parts[0]
}

export default function AlumniHomeClient({ data }: { data: AlumniHomeData }) {
  const givenName = firstName(data.name)

  return (
    <div>
      <div
        className="relative mb-4 overflow-hidden rounded-2xl px-6 py-5 text-white shadow-md"
        style={{ background: 'linear-gradient(135deg,#1f6fb2 0%,#22885f 100%)' }}
      >
        <div className="pointer-events-none absolute -right-4 -top-4 h-[120px] w-[120px] rounded-full bg-white/10" />
        <div className="relative z-10 text-[10px] font-bold uppercase tracking-wide text-[#9FE1CB]">
          {data.hero_label}
        </div>
        <div className="relative z-10 mt-1 text-xl font-bold">{givenName}のウォレット</div>
        <div className="relative z-10 mt-1 text-[11.5px] leading-relaxed text-white/75">
          {data.hero_affiliation}
        </div>
        <div className="relative z-10 mt-3 flex flex-wrap gap-1.5">
          {data.hero_tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-white/30 bg-white/10 px-2.5 py-1 text-[10px] font-medium"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-2.5">
        {[
          { num: data.stats.vc_count, delta: data.stat_deltas.vc, label: 'VC / 証明' },
          { num: data.actions.length, delta: data.stat_deltas.actions, label: '未対応アクション', alert: true },
          { num: data.weekly_views, delta: data.stat_deltas.views, label: '体験談の閲覧数' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="relative overflow-hidden rounded-[10px] border border-black/5 bg-white px-3.5 py-3 shadow-sm"
          >
            <div className="absolute bottom-0 left-0 top-0 w-[3px] bg-gradient-to-b from-[#1f6fb2] to-[#2a9d6f]" />
            <div className="flex items-start justify-between">
              <CountUp value={stat.num} className="text-[23px] font-bold text-[#15202e]" />
              <span
                className={`text-[10px] font-medium ${
                  stat.alert ? 'text-[#e63950]' : 'text-[#2a9d6f]'
                }`}
              >
                {stat.delta}
              </span>
            </div>
            <div className="mt-1 text-[10.5px] text-[#566270]">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="mb-2.5 text-[10px] font-bold uppercase tracking-wide text-[#93a0ad]">
        対応が必要なアクション
      </div>
      {data.actions.map((action) => (
        <Link
          key={action.id}
          href={action.href}
          className="mb-2 flex items-center gap-2.5 rounded-[10px] border border-black/5 bg-white px-3 py-2.5 shadow-sm transition hover:bg-[#f4f6f9]"
        >
          <div
            className={`h-[7px] w-[7px] shrink-0 rounded-full ${
              action.urgency === 'urgent'
                ? 'bg-[#e63950] shadow-[0_0_0_3px_rgba(230,57,80,0.15)]'
                : 'bg-[#2a7a9b]'
            }`}
          />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-[#15202e]">{action.title}</div>
            <div className="mt-px text-[11px] text-[#566270]">{action.meta}</div>
          </div>
          <span className="shrink-0 text-[10px] text-[#93a0ad]">{action.timeLabel}</span>
        </Link>
      ))}

      <div className="mb-2.5 mt-5 text-[10px] font-bold uppercase tracking-wide text-[#93a0ad]">
        所属アルムナイネットワーク
      </div>
      {data.networks.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-black/10 bg-white px-4 py-8 text-center text-xs text-[#93a0ad]">
          所属ネットワークがありません
        </div>
      ) : (
        data.networks.map((m) => (
          <div
            key={m.id}
            className="mb-2.5 overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm"
          >
            <div
              className={`flex items-center gap-3 px-4 py-3 ${
                m.network.org_type === 'university'
                  ? 'bg-gradient-to-br from-[#1d4e87] to-[#2a7a9b]'
                  : 'bg-gradient-to-br from-[#2a3a6b] to-[#534AB7]'
              }`}
            >
              <i
                className={`ti ${m.network.org_type === 'university' ? 'ti-school' : 'ti-building'} text-xl text-white`}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium text-white">{m.network.name}</div>
                <div className="mt-px text-[11px] text-white/65">{m.network.description}</div>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${
                  m.status === 'active'
                    ? 'bg-[#5DCAA5]/25 text-[#5DCAA5]'
                    : 'bg-white/20 text-white/80'
                }`}
              >
                {membershipStatusLabel(m.status)}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  )
}
