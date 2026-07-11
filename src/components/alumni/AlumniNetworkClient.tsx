'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  membershipStatusLabel,
  type AlumniNetworkItem,
  type AlumniNetworksData,
} from '@/lib/alumni/queries'
import { RESKILL_EVENT_ID } from '@/lib/alumni/events'
import type { ReskillAiResponse } from '@/lib/ai/reskill-suggestion'

const TABS = [
  { id: 'info', label: 'インフォメーション' },
  { id: 'ai', label: 'AI参考情報' },
  { id: 'list', label: 'アルムナイ一覧' },
] as const

type TabId = (typeof TABS)[number]['id']

function NetworkHeader({ item }: { item: AlumniNetworkItem }) {
  const isUniv = item.network.org_type === 'university'
  const isPending = item.status === 'pending_vc'

  if (isPending) {
    return (
      <div className="flex items-center gap-3 bg-[#f4f6f9] px-4 py-3 opacity-65">
        <i
          className={`ti ${isUniv ? 'ti-school' : 'ti-building'} text-xl text-[#93a0ad]`}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-medium text-[#566270]">{item.network.name}</div>
          <div className="mt-px text-[11px] text-[#93a0ad]">
            {item.pending_reason ??
              '在学VC未取得 — 卒業証明書発行手続き中（突合処理済み）'}
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-[#FAEEDA] px-2 py-0.5 text-[10px] text-[#633806]">
          {membershipStatusLabel(item.status)}
        </span>
      </div>
    )
  }

  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 ${
        isUniv
          ? 'bg-gradient-to-br from-[#1d4e87] to-[#2a7a9b]'
          : 'bg-gradient-to-br from-[#2a3a6b] to-[#534AB7]'
      }`}
    >
      <i
        className={`ti ${isUniv ? 'ti-school' : 'ti-building'} text-xl text-white`}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-medium text-white">{item.network.name}</div>
        <div className="mt-px text-[11px] text-white/65">{item.network.description}</div>
      </div>
      <span
        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${
          item.status === 'active'
            ? 'bg-[#5DCAA5]/25 text-[#5DCAA5]'
            : 'bg-white/20 text-white/80'
        }`}
      >
        {membershipStatusLabel(item.status)}
      </span>
    </div>
  )
}

export default function AlumniNetworkClient() {
  const searchParams = useSearchParams()
  const initialTab = (searchParams.get('tab') as TabId | null) ?? 'info'
  const [tab, setTab] = useState<TabId>(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'info'
  )
  const [networks, setNetworks] = useState<AlumniNetworksData | null>(null)
  const [aiData, setAiData] = useState<ReskillAiResponse | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [netRes, aiRes] = await Promise.all([
        fetch('/api/alumni/networks'),
        fetch('/api/alumni/reskill-ai'),
      ])
      const netJson = await netRes.json()
      const aiJson = await aiRes.json()
      if (netJson.data) setNetworks(netJson.data)
      if (aiJson.data) setAiData(aiJson.data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return <div className="py-12 text-center text-sm text-[#93a0ad]">読み込み中...</div>
  }

  const memberships = networks?.memberships ?? []

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-0.5 border-b border-black/5">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`mb-[-1px] whitespace-nowrap border-b-[2.5px] px-3.5 py-2 text-xs font-medium transition-colors ${
              tab === item.id
                ? 'border-[#2a9d6f] font-bold text-[#2a9d6f]'
                : 'border-transparent text-[#566270] hover:text-[#15202e]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'info' && (
        <div>
          <div className="mb-3.5 rounded-[10px] bg-[#f4f6f9] px-3 py-2.5 text-[11px] text-[#566270]">
            大学・前所属企業からのイベント案内・お知らせ、組織からの連絡です。
          </div>

          {memberships.map((m) => (
            <div key={m.id} className="mb-3.5">
              <div className="mb-2 text-[11px] font-medium uppercase tracking-wide text-[#566270]">
                {m.network.org_type === 'university' ? '🎓' : '🏢'} {m.network.name}
              </div>

              {m.status === 'pending_vc' && m.network.org_type === 'university' ? (
                <div className="mb-2 overflow-hidden rounded-2xl border border-black/5 opacity-50">
                  <div className="flex items-center gap-3 px-4 py-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#f4f6f9]">
                      <i className="ti ti-lock text-base text-[#93a0ad]" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-[#566270]">
                        A大学アルムナイ向けイベント情報
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#93a0ad]">
                        卒業証明書VC取得・アルムナイネットワーク有効化後に表示されます
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {m.status !== 'pending_vc' && m.events.length > 0 && (
                <div className="mb-2 overflow-hidden rounded-2xl border border-black/5 bg-white">
                  {m.events.map((ev, i) => (
                    <div
                      key={ev.id}
                      className={`flex items-center gap-3 px-4 py-3 ${
                        i < m.events.length - 1 ? 'border-b border-black/5' : ''
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${
                          ev.event_type === 'reskill' ? 'bg-[#534AB7]' : 'bg-[#1d4e87]'
                        }`}
                      >
                        <i
                          className={`ti ${ev.event_type === 'reskill' ? 'ti-brain' : 'ti-calendar-event'} text-base text-white`}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[#15202e]">{ev.name}</div>
                        <div className="mt-0.5 text-[10px] text-[#566270]">
                          主催：{ev.host_name}
                          {ev.event_date ? ` / 日程：${ev.event_date.replace(/-/g, '/')}〜` : ''}
                        </div>
                        {ev.event_type === 'reskill' && (
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-[#FAEEDA] px-2 py-px text-[10px] font-semibold text-[#633806]">
                              アルムナイ優先枠あり
                            </span>
                            <span
                              className={`rounded-full px-2 py-px text-[10px] font-semibold ${
                                ev.registration_status === 'registered'
                                  ? 'bg-[#e8f4ec] text-[#085041]'
                                  : 'bg-[#f4f6f9] text-[#566270]'
                              }`}
                            >
                              {ev.registration_status_label}
                            </span>
                          </div>
                        )}
                        {ev.event_type !== 'reskill' && (
                          <div className="mt-0.5 text-[10px] text-[#93a0ad]">{ev.description}</div>
                        )}
                      </div>
                      {ev.event_type === 'reskill' ? (
                        <Link
                          href={`/alumni/wallet/alumni/events/${ev.id}`}
                          className="shrink-0 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-2.5 py-1.5 text-[11px] text-white"
                        >
                          詳細を見る
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className="shrink-0 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-2.5 py-1.5 text-[11px] text-white"
                        >
                          参加する
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {m.contacts
                .filter((c) => c.direction === 'org_to_member')
                .map((contact) => (
                  <div
                    key={contact.id}
                    className="mb-2 overflow-hidden rounded-2xl border border-black/5 bg-white"
                  >
                    <div className="border-b border-black/5 px-4 py-3">
                      <div className="text-xs font-medium text-[#15202e]">
                        {m.network.name} から
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#566270]">{contact.purpose}</div>
                    </div>
                    <div className="px-4 py-3">
                      <div className="rounded-[10px] border-l-[3px] border-[#2a7a9b] bg-[#f4f6f9] px-2.5 py-2 text-[11px] leading-relaxed text-[#15202e]">
                        {contact.message}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          ))}
        </div>
      )}

      {tab === 'ai' && aiData && (
        <div>
          <div className="mb-3.5 rounded-[10px] bg-[#f4f6f9] px-3 py-2.5 text-[11px] text-[#566270]">
            ウォレットの公開情報をもとにAIがキャリア形成の参考情報を提示します。意思決定はご自身で行ってください。
          </div>

          <div className="overflow-hidden rounded-2xl border border-black/5 bg-white">
            <div className="flex items-center gap-2 bg-[#1d4e87] px-3.5 py-2.5">
              <i className="ti ti-robot text-base text-[#5DCAA5]" aria-hidden="true" />
              <div className="text-xs font-medium text-white">リスキリング・キャリア形成の参考情報</div>
              <span className="ml-auto text-[10px] text-white/50">公開情報のみ参照</span>
            </div>
            <div className="flex flex-col gap-2.5 px-4 py-3">
              {aiData.suggestions.map((s, i) => (
                <div
                  key={i}
                  className={`rounded-[10px] border-l-[3px] bg-[#f4f6f9] px-3 py-2.5 ${
                    s.type === 'skill_trend' ? 'border-[#2a7a9b]' : 'border-[#5DCAA5]'
                  }`}
                >
                  <div className="mb-1 text-[11px] font-medium text-[#15202e]">
                    {s.type === 'skill_trend' ? '🔵' : '🟢'} {s.title}
                  </div>
                  <div className="text-[11px] leading-relaxed text-[#566270]">{s.body}</div>
                  <div className="mt-1 text-[10px] text-[#93a0ad]">
                    参照：{s.evidence_fields.join('・')}
                  </div>
                  {s.type === 'reskill_match' && (
                    <Link
                      href={`/alumni/wallet/alumni/events/${RESKILL_EVENT_ID}`}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#1f6fb2] hover:underline"
                    >
                      リカレント講座の詳細を見る
                      <i className="ti ti-chevron-right text-xs" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              ))}
              <div className="rounded-[10px] bg-[#f4f6f9] px-2 py-1.5 text-[10px] text-[#93a0ad]">
                ⚠️ {aiData.disclaimer}
                {aiData.is_mock && ' （モック版）'}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'list' && (
        <div>
          <div className="mb-3.5 rounded-[10px] bg-[#f4f6f9] px-3 py-2.5 text-[11px] text-[#566270]">
            自分が所属しているアルムナイネットワークの一覧です。
          </div>
          {memberships.map((m) => (
            <div
              key={m.id}
              className={`mb-3 overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm ${
                m.status === 'pending_vc' ? 'opacity-65' : ''
              }`}
            >
              <NetworkHeader item={m} />
              <div className="px-4 py-3 text-[11px] text-[#566270]">
                {m.status === 'pending_vc'
                  ? 'A大学アルムナイは卒業証明書VCの発行完了後に自動的に有効化されます。'
                  : m.network.description}
                {m.reskill_interests.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {m.reskill_interests.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#E6F1FB] px-2 py-0.5 text-[10px] text-[#0C447C]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
