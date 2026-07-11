'use client'

import { useCallback, useEffect, useState } from 'react'
import type { CareerPortfolioData, CareerRecordItem } from '@/lib/career/queries'
import { formatPeriod } from '@/lib/career/queries'

const RATING_STYLE: Record<string, string> = {
  S: 'bg-[#FAEEDA] text-[#633806]',
  A: 'bg-[#FAEEDA] text-[#633806]',
  B: 'bg-black/5 text-[#566270]',
  C: 'bg-black/5 text-[#566270]',
}

const SYNC_BANNER: Record<
  string,
  { className: string; text: string } | null
> = {
  baseline: {
    className: 'border-[#9CC7F0] bg-[#E6F1FB] text-[#0C447C]',
    text: '📁 25年度上期までのキャリアデータを保有しています。最新データはHR連携依頼で取得できます。',
  },
  update_pending: {
    className: 'border-[#FAC775] bg-[#FAEEDA] text-[#633806]',
    text: '📨 HR最新データ還元依頼を送信済みです。人事部門（佐々木 恵）が確認しています。',
  },
  update_processing: {
    className: 'border-[#C4B5FD] bg-[#F3E8FF] text-[#534AB7]',
    text: '⚙️ HRシステム連携・AIマスク処理が完了しました。人事部門が連携許諾を確認中です。',
  },
  latest: {
    className: 'border-[#9CC7F0] bg-[#E6F1FB] text-[#085041]',
    text: '✅ 最新キャリアデータがウォレットに還元されました（HR連携完了）',
  },
}

function CareerRecordRow({ record }: { record: CareerRecordItem }) {
  const period = formatPeriod(record.start_date, record.end_date, record.is_current)
  const deptLine = [record.department, record.position].filter(Boolean).join(' — ')

  return (
    <div
      className={`flex items-center gap-2.5 px-3.5 py-2.5 ${
        record.is_current
          ? 'border-b border-black/5 bg-[#e8f4ec]'
          : 'border-b border-black/5 last:border-b-0'
      }`}
    >
      <div
        className={`h-[7px] w-[7px] shrink-0 rounded-full ${
          record.is_current ? 'bg-[#2a9d6f]' : 'bg-[#93a0ad]'
        }`}
      />
      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium text-[#15202e]">
          {deptLine || record.org_name}
        </div>
        <div className="mt-px text-[10px] text-[#566270]">
          {period} / {record.org_name}
        </div>
      </div>
      {record.is_current && (
        <span className="rounded-full bg-[#e8f4ec] px-2 py-0.5 text-[10px] text-[#085041]">
          現職
        </span>
      )}
    </div>
  )
}

type Props = {
  holderId: string
  variant?: 'wallet' | 'enterprise'
}

export default function CareerPortfolioClient({
  holderId,
  variant = 'wallet',
}: Props) {
  const [data, setData] = useState<CareerPortfolioData | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/wallet/${holderId}/career`)
      const json = await res.json()
      if (json.data) setData(json.data)
    } finally {
      setLoading(false)
    }
  }, [holderId])

  useEffect(() => {
    load()
  }, [load])

  const requestHrLink = async () => {
    setSubmitting(true)
    setError(null)
    setMessage(null)
    try {
      const res = await fetch(`/api/wallet/${holderId}/hr-link-request`, {
        method: 'POST',
      })
      const json = await res.json()
      if (json.error) {
        setError(json.error)
        return
      }
      setMessage('HR最新データ還元依頼を送信しました。人事部門の処理をお待ちください。')
      await load()
      if (variant === 'enterprise') {
        window.dispatchEvent(new CustomEvent('employee-dashboard-refresh'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="py-12 text-center text-sm text-[#93a0ad]">読み込み中...</div>
  }

  if (!data || data.records.length === 0) {
    return (
      <div>
        <div className="mb-3 rounded-[10px] border border-[#FAC775] bg-[#FAEEDA] px-3 py-2.5 text-[11px] text-[#633806]">
          ⚠️ キャリアデータがありません。HRシステム連携を依頼してください。
        </div>
        {error && (
          <div className="mb-3 rounded-[10px] border border-[#f5c2c7] bg-[#fde8ea] px-3 py-2.5 text-[11px] text-[#842029]">
            {error}
          </div>
        )}
        <button
          type="button"
          disabled={submitting}
          onClick={requestHrLink}
          className="w-full rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-4 py-3 text-[13px] font-bold text-white shadow-md disabled:opacity-60"
        >
          {submitting ? '送信中...' : 'HRシステム連携を依頼する'}
        </button>
      </div>
    )
  }

  const banner = SYNC_BANNER[data.sync_state]
  const allProjects = data.records.flatMap((r) =>
    r.projects.map((p) => ({ ...p, org_name: r.org_name }))
  )
  const allEvaluations = data.records.flatMap((r) => r.evaluations)
  const allAwards = data.records.flatMap((r) => r.awards)

  return (
    <div>
      {banner && (
        <div
          className={`mb-3 rounded-[10px] border px-3 py-2.5 text-[11px] leading-relaxed ${banner.className}`}
        >
          {banner.text}
        </div>
      )}

      {message && (
        <div className="mb-3 rounded-[10px] border border-[#9CC7F0] bg-[#E6F1FB] px-3 py-2.5 text-[11px] text-[#0C447C]">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-3 rounded-[10px] border border-[#f5c2c7] bg-[#fde8ea] px-3 py-2.5 text-[11px] text-[#842029]">
          {error}
        </div>
      )}

      <div className="mb-3 rounded-[10px] bg-[#f4f6f9] px-3 py-2.5 text-[11px] text-[#566270]">
        HRシステムから連携されたキャリアデータです。秘匿情報はAIによりマスク化・抽象化されています。
      </div>

      <div className="mb-2 text-[10px] font-medium uppercase tracking-wide text-[#93a0ad]">
        所属・異動歴
      </div>
      <div className="mb-3.5 overflow-hidden rounded-2xl border border-black/5 bg-white">
        {data.records.map((record) => (
          <CareerRecordRow key={record.id} record={record} />
        ))}
      </div>

      {allProjects.length > 0 && (
        <>
          <div className="mb-2 text-[10px] font-medium uppercase tracking-wide text-[#93a0ad]">
            プロジェクト従事歴
          </div>
          <div className="mb-3.5 overflow-hidden rounded-2xl border border-black/5 bg-white">
            {allProjects.map((project, i) => (
              <div
                key={project.id}
                className={`px-3.5 py-2.5 ${i < allProjects.length - 1 ? 'border-b border-black/5' : ''}`}
              >
                <div className="text-xs font-medium text-[#15202e]">{project.name}</div>
                <div className="mt-0.5 text-[10px] text-[#566270]">
                  {project.period}
                  {project.role ? ` / ${project.role}` : ''}
                  {project.team_size ? ` / 参画人数：${project.team_size}名` : ''}
                </div>
                {project.skill_tags.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {project.skill_tags.map((tag) => (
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
            ))}
          </div>
        </>
      )}

      {allEvaluations.length > 0 && (
        <>
          <div className="mb-2 text-[10px] font-medium uppercase tracking-wide text-[#93a0ad]">
            期末評価サマリー{' '}
            <span className="font-normal normal-case">AIにより秘匿情報マスク化済み</span>
          </div>
          <div className="mb-3.5 overflow-hidden rounded-2xl border border-black/5 bg-white">
            {allEvaluations.map((ev, i) => (
              <div
                key={ev.id}
                className={`px-3.5 py-2.5 ${i < allEvaluations.length - 1 ? 'border-b border-black/5' : ''}`}
              >
                <div className="mb-1 flex items-center justify-between">
                  <div className="text-xs font-medium text-[#15202e]">{ev.period}</div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      RATING_STYLE[ev.rating] ?? RATING_STYLE.B
                    }`}
                  >
                    {ev.rating}評価
                  </span>
                </div>
                <div className="text-[11px] leading-relaxed text-[#566270]">{ev.summary}</div>
              </div>
            ))}
          </div>
        </>
      )}

      {allAwards.length > 0 && (
        <>
          <div className="mb-2 text-[10px] font-medium uppercase tracking-wide text-[#93a0ad]">
            表彰・認定
          </div>
          <div className="mb-3.5 overflow-hidden rounded-2xl border border-black/5 bg-white">
            {allAwards.map((award) => (
              <div key={award.id} className="flex items-center gap-2.5 px-3.5 py-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FAEEDA] text-[15px]">
                  <i className="ti ti-award text-[#633806]" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-[#15202e]">{award.name}</div>
                  <div className="mt-px text-[10px] text-[#566270]">
                    {award.issued_at
                      ? `${award.issued_at.slice(0, 7).replace('-', '年')}月`
                      : ''}{' '}
                    / {award.issuer_dept}
                    {award.vc_issued ? ' / バッジVC発行済み' : ''}
                  </div>
                </div>
                {award.vc_issued && (
                  <span className="rounded-full bg-[#FAEEDA] px-2 py-0.5 text-[10px] text-[#633806]">
                    バッジ化済み
                  </span>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {data.can_request_update && (
        <button
          type="button"
          disabled={submitting}
          onClick={requestHrLink}
          className="w-full rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-4 py-3 text-[13px] font-bold text-white shadow-md disabled:opacity-60"
        >
          <i className="ti ti-refresh mr-1" aria-hidden="true" />
          {submitting ? '送信中...' : 'HR最新データ還元を依頼する'}
        </button>
      )}
    </div>
  )
}
