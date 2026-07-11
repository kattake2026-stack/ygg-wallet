'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'

type Candidate = {
  holder_id: string
  name: string
  affiliation: string
  avatar_color: string | null
  avatar_initial: string | null
  skill_tags: string[]
  vc_count: number
  endorsement_count: number
  has_internship: boolean
  vc_verified: boolean
  is_bookmarked: boolean
  contact_status: string
}

const FILTERS = [
  { id: 'all', label: 'すべて' },
  { id: 'phd', label: '博士課程' },
  { id: 'ai_ds', label: 'AI・DS専攻' },
  { id: 'internship', label: 'インターン経験あり' },
  { id: 'vc_verified', label: 'VC検証済み' },
] as const

export default function EnterpriseCandidatesClient() {
  const [filter, setFilter] = useState<string>('all')
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [loading, setLoading] = useState(true)

  const fetchCandidates = useCallback(async (f: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/candidates?filter=${f}`)
      const json = await res.json()
      if (json.data?.candidates) setCandidates(json.data.candidates)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCandidates(filter)
  }, [filter, fetchCandidates])

  const toggleBookmark = async (e: React.MouseEvent, c: Candidate) => {
    e.preventDefault()
    e.stopPropagation()
    const action = c.is_bookmarked ? 'remove' : 'add'
    const res = await fetch(`/api/candidates/${c.holder_id}/bookmark`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    })
    if (!res.ok) return
    setCandidates((prev) =>
      prev.map((row) =>
        row.holder_id === c.holder_id
          ? { ...row, is_bookmarked: action === 'add' }
          : row
      )
    )
  }

  return (
    <div>
      <div className="mb-3 rounded-[10px] border border-[#FAC775]/80 bg-[#FAEEDA] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#633806]">
        <i className="ti ti-alert-triangle mr-1 text-[13px]" aria-hidden="true" />
        候補者の閲覧・ブックマーク・ATS連携はHR担当が行えます。AIによる情報はあくまで採用検討の参考資料です。
      </div>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-full border px-3.5 py-1.5 text-[11px] font-medium transition-all ${
              filter === f.id
                ? 'border-transparent bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] text-white shadow-sm'
                : 'border-black/10 bg-white text-[#566270] hover:border-[#2a7a9b]/50 hover:text-[#2a7a9b]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-[#93a0ad]">読み込み中...</div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {candidates.map((c) => (
            <Link
              key={c.holder_id}
              href={`/enterprise/portal/candidates/${c.holder_id}`}
              className={`relative rounded-2xl border bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#2a7a9b]/40 hover:shadow-md ${
                c.is_bookmarked ? 'border-[#FAC775]' : 'border-black/10'
              }`}
            >
              <button
                type="button"
                onClick={(e) => toggleBookmark(e, c)}
                className={`absolute right-2.5 top-2.5 border-none bg-transparent text-lg leading-none transition-transform hover:scale-110 ${
                  c.is_bookmarked ? 'text-[#E0A800]' : 'text-[#93a0ad]'
                }`}
                title="ブックマーク"
              >
                {c.is_bookmarked ? '★' : '☆'}
              </button>

              <div className="mb-2.5 flex items-start gap-2.5 pr-6">
                <div
                  className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full text-[13px] font-medium text-white"
                  style={{ backgroundColor: c.avatar_color ?? '#566270' }}
                >
                  {c.avatar_initial ?? c.name.slice(0, 1)}
                </div>
                <div>
                  <div className="text-[13px] font-medium text-[#15202e]">{c.name}</div>
                  <div className="mt-0.5 text-[10px] text-[#566270]">{c.affiliation}</div>
                </div>
              </div>

              <div className="mb-2 flex flex-wrap gap-1">
                {c.skill_tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-black/10 bg-[#f4f6f9] px-1.5 py-0.5 text-[10px] text-[#566270]"
                  >
                    {tag}
                  </span>
                ))}
                {c.has_internship && (
                  <span className="rounded-full border border-[#2a9d6f]/20 bg-[#e8f4ec] px-1.5 py-0.5 text-[10px] text-[#085041]">
                    インターン
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1">
                <div className="flex items-center gap-1 text-[10px] text-[#085041]">
                  {c.vc_verified ? (
                    <>
                      <i className="ti ti-circle-check" aria-hidden="true" />
                      VC検証済み · エンドース{c.endorsement_count}件
                    </>
                  ) : (
                    <>
                      <i className="ti ti-certificate" aria-hidden="true" />
                      VC {c.vc_count}件 · エンドース{c.endorsement_count}件
                    </>
                  )}
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    c.contact_status === 'contacted'
                      ? 'bg-[#e8f4ec] text-[#085041]'
                      : 'bg-[#E6F1FB] text-[#0C447C]'
                  }`}
                >
                  {c.contact_status === 'contacted' ? '閲覧済み' : '未閲覧'}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
