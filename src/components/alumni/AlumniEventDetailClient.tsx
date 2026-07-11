'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { useStudentDelight } from '@/components/student/delight/StudentDelightProvider'
import type { AlumniEventDetail } from '@/lib/alumni/events'

const START_OPTIONS = [
  { value: '2026-10', label: '2026年10月（第1期）' },
  { value: '2027-01', label: '2027年1月（第2期）' },
  { value: '2027-04', label: '2027年4月（第3期）' },
]

type Props = {
  eventId: string
  holderName: string
  holderEmail: string
}

export default function AlumniEventDetailClient({
  eventId,
  holderName,
  holderEmail,
}: Props) {
  const { showToast } = useStudentDelight()
  const [event, setEvent] = useState<AlumniEventDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [motivation, setMotivation] = useState('')
  const [preferredStart, setPreferredStart] = useState(START_OPTIONS[0].value)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/alumni/events/${eventId}`)
      const json = await res.json()
      if (json.data) setEvent(json.data)
    } finally {
      setLoading(false)
    }
  }, [eventId])

  useEffect(() => {
    load()
  }, [load])

  const isRegistered = event?.registration_status === 'registered'

  const handleRegister = async () => {
    if (!motivation.trim()) {
      showToast('受講動機を入力してください', '', 'err')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(`/api/alumni/events/${eventId}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          motivation: motivation.trim(),
          preferred_start: preferredStart,
        }),
      })
      const json = await res.json()
      if (!res.ok || json.error) {
        showToast(json.error ?? '受講申請に失敗しました', '', 'err')
        return
      }

      await load()
      showToast('受講申請が完了しました', 'A大学キャリアセンターに通知されます', 'ok')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="py-12 text-center text-sm text-[#93a0ad]">読み込み中...</div>
  }

  if (!event) {
    return (
      <div className="py-12 text-center text-sm text-[#93a0ad]">
        イベントが見つかりません
        <div className="mt-3">
          <Link href="/alumni/wallet/alumni?tab=info" className="text-[#1f6fb2] underline">
            アルムナイに戻る
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Link
        href="/alumni/wallet/alumni?tab=info"
        className="mb-4 inline-flex items-center gap-1 text-xs text-[#566270] hover:text-[#15202e]"
      >
        <i className="ti ti-arrow-left" aria-hidden="true" />
        インフォメーションに戻る
      </Link>

      <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm">
        <div className="bg-gradient-to-br from-[#1d4e87] to-[#2a7a9b] px-5 py-4">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {event.alumni_priority && (
              <span className="rounded-full bg-[#FAEEDA] px-2.5 py-0.5 text-[10px] font-semibold text-[#633806]">
                アルムナイ優先枠
              </span>
            )}
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                isRegistered
                  ? 'bg-[#e8f4ec] text-[#085041]'
                  : 'bg-white/15 text-white/90'
              }`}
            >
              {event.registration_status_label}
            </span>
          </div>
          <h1 className="text-lg font-bold text-white">{event.name}</h1>
          <div className="mt-1 text-[11px] text-white/70">
            主催：{event.host_name} / 日程：{event.schedule_label}
          </div>
        </div>

        <div className="space-y-4 px-5 py-4">
          <section>
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-[#93a0ad]">
              概要
            </div>
            <p className="text-sm leading-relaxed text-[#566270]">{event.overview}</p>
          </section>

          <section>
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-[#93a0ad]">
              対象者
            </div>
            <p className="text-sm leading-relaxed text-[#566270]">{event.target_audience}</p>
          </section>

          <section className="rounded-[10px] bg-[#f4f6f9] px-3.5 py-3">
            <div className="text-[11px] text-[#566270]">
              <div>
                <span className="font-medium text-[#15202e]">現在の申請ステータス：</span>
                {isRegistered ? '申請中（審査・確認中）' : '未申請'}
              </div>
            </div>
          </section>

          {isRegistered ? (
            <div className="flex items-center justify-center gap-2 rounded-[10px] border border-[#2a9d6f]/25 bg-[#e8f4ec] px-4 py-3 text-sm font-medium text-[#085041]">
              <i className="ti ti-check text-base" aria-hidden="true" />
              申請済み ✓
            </div>
          ) : (
            <>
              <div className="border-t border-black/5 pt-4">
                <div className="mb-3 text-sm font-bold text-[#15202e]">受講申請フォーム</div>

                <div className="mb-3">
                  <label className="mb-1 block text-[11px] font-medium text-[#566270]">
                    申請者名
                  </label>
                  <input
                    type="text"
                    value={holderName}
                    readOnly
                    className="h-10 w-full rounded-lg border border-black/10 bg-[#f4f6f9] px-3 text-sm text-[#566270]"
                  />
                </div>

                <div className="mb-3">
                  <label className="mb-1 block text-[11px] font-medium text-[#566270]">
                    メールアドレス
                  </label>
                  <input
                    type="email"
                    value={holderEmail}
                    readOnly
                    className="h-10 w-full rounded-lg border border-black/10 bg-[#f4f6f9] px-3 text-sm text-[#566270]"
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="motivation" className="mb-1 block text-[11px] font-medium text-[#566270]">
                    受講動機
                  </label>
                  <textarea
                    id="motivation"
                    value={motivation}
                    onChange={(e) => setMotivation(e.target.value)}
                    rows={4}
                    placeholder="NLP研究と現職のデータ分析スキルを活かし、生成AI活用を深めたいです。"
                    className="w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-[#15202e] outline-none focus:border-[#2a9d6f] focus:shadow-[0_0_0_3px_rgba(42,157,111,0.12)]"
                  />
                </div>

                <div className="mb-4">
                  <label htmlFor="preferred_start" className="mb-1 block text-[11px] font-medium text-[#566270]">
                    希望開始時期
                  </label>
                  <select
                    id="preferred_start"
                    value={preferredStart}
                    onChange={(e) => setPreferredStart(e.target.value)}
                    className="h-10 w-full rounded-lg border border-black/10 bg-white px-3 text-sm text-[#15202e] outline-none focus:border-[#2a9d6f]"
                  >
                    {START_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleRegister}
                  disabled={submitting}
                  className="w-full rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-4 py-3 text-sm font-bold text-white shadow-md disabled:opacity-60"
                >
                  {submitting ? '申請中...' : '受講申請する'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
