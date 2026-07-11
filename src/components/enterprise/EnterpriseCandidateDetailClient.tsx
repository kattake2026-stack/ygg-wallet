'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'

type Endorsement = {
  id: string
  title: string
  issuer_name: string
  issuer_dept: string | null
  issuer_person: string | null
  issued_at_label: string
  data: Record<string, unknown>
  skill_tags: { id: string; label: string; category: string }[]
  free_tags: { label: string; input_by: string }[]
}

type CandidateDetail = {
  holder_id: string
  name: string
  affiliation: string
  department: string | null
  position: string | null
  avatar_color: string | null
  avatar_initial: string | null
  verify_url: string
  is_bookmarked: boolean
  vcs: Endorsement[]
  endorsements: Endorsement[]
  skill_tags: { id: string; label: string; category: string }[]
  free_tags: { label: string; input_by: string }[]
  phd_score: {
    research_independence: number
    academic_contribution: number
    social_implementation: number
    international: number
    note: string
  } | null
}

type SkillTag = { id: string; label: string; category: string }

const PHD_LABELS = [
  { key: 'research_independence' as const, label: '研究独立性' },
  { key: 'academic_contribution' as const, label: '学術貢献' },
  { key: 'social_implementation' as const, label: '社会実装力' },
  { key: 'international' as const, label: '国際性' },
]

const TAG_BTN: Record<string, string> = {
  SK: 'bg-[#e8f4ec] text-[#085041] border-[#2a9d6f]/30',
  PH: 'bg-[#EEEDFE] text-[#3C3489] border-[#534AB7]/30',
  SP: 'bg-[#E6F1FB] text-[#0C447C] border-[#185FA5]/30',
}

export default function EnterpriseCandidateDetailClient({
  holderId,
}: {
  holderId: string
}) {
  const [data, setData] = useState<CandidateDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [endorseOpen, setEndorseOpen] = useState(false)
  const [skillTags, setSkillTags] = useState<SkillTag[]>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [feedback, setFeedback] = useState('')
  const [activityName, setActivityName] = useState('採用選考過程での評価')
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/candidates/${holderId}`)
      const json = await res.json()
      if (json.data) setData(json.data)
    } finally {
      setLoading(false)
    }
  }, [holderId])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!endorseOpen) return
    fetch('/api/skill-tags')
      .then((r) => r.json())
      .then((json) => {
        if (json.data?.tags) setSkillTags(json.data.tags)
      })
  }, [endorseOpen])

  const toggleBookmark = async () => {
    if (!data) return
    const action = data.is_bookmarked ? 'remove' : 'add'
    const res = await fetch(`/api/candidates/${holderId}/bookmark`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    })
    if (res.ok) setData({ ...data, is_bookmarked: action === 'add' })
  }

  const submitEndorse = async () => {
    setSubmitting(true)
    try {
      const res = await fetch(`/api/candidates/${holderId}/endorse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skill_tag_ids: selectedTags,
          free_tags: [],
          public_feedback: feedback,
          activity_name: activityName,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        alert(json.error ?? 'エンドースの発行に失敗しました')
        return
      }
      setEndorseOpen(false)
      setFeedback('')
      setSelectedTags([])
      await load()
      alert('エンドースを発行しました')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="py-20 text-center text-sm text-[#93a0ad]">読み込み中...</div>
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-[#e63950]/30 bg-[#FCEBEB] px-4 py-8 text-center text-sm text-[#633806]">
        候補者情報の取得に失敗しました
      </div>
    )
  }

  return (
    <div>
      <Link
        href="/enterprise/portal/candidates"
        className="mb-4 inline-flex items-center gap-1 text-xs text-[#566270] hover:text-[#2a9d6f]"
      >
        <i className="ti ti-arrow-left" aria-hidden="true" />
        候補者一覧に戻る
      </Link>

      <div className="flex gap-3">
        <div className="min-w-0 flex-1 space-y-3">
          <section className="rounded-2xl border border-black/10 bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-base font-medium text-white"
                style={{ backgroundColor: data.avatar_color ?? '#566270' }}
              >
                {data.avatar_initial ?? data.name.slice(0, 1)}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[15px] font-medium text-[#15202e]">{data.name}</h2>
                <p className="mt-0.5 text-[11px] text-[#566270]">{data.affiliation}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-[#e8f4ec] px-2 py-0.5 text-[10px] font-semibold text-[#085041]">
                    VC検証済み
                  </span>
                  {data.is_bookmarked && (
                    <span className="rounded-full bg-[#FAEEDA] px-2 py-0.5 text-[10px] font-semibold text-[#633806]">
                      ブックマーク
                    </span>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-1.5">
                <a
                  href={data.verify_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-3 py-2 text-[11px] font-medium text-white shadow-sm hover:brightness-105"
                >
                  <i className="ti ti-external-link text-sm" aria-hidden="true" />
                  検証ページを開く
                </a>
                <button
                  type="button"
                  onClick={() => setEndorseOpen(true)}
                  className="inline-flex items-center gap-1 rounded-[10px] border border-black/10 bg-white px-3 py-2 text-[11px] font-medium text-[#566270] hover:bg-[#f4f6f9]"
                >
                  <i className="ti ti-star text-sm" aria-hidden="true" />
                  エンドースを発行する
                </button>
                <button
                  type="button"
                  onClick={toggleBookmark}
                  className="inline-flex items-center gap-1 rounded-[10px] border border-black/10 bg-white px-3 py-2 text-[11px] font-medium text-[#566270] hover:bg-[#f4f6f9]"
                >
                  <i className="ti ti-bookmark text-sm" aria-hidden="true" />
                  {data.is_bookmarked ? 'ブックマーク解除' : 'ブックマーク'}
                </button>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-black/10 bg-white p-4 shadow-sm">
            <h3 className="mb-3 flex items-center gap-2 text-[12.5px] font-bold text-[#15202e]">
              <i className="ti ti-certificate text-[#2a9d6f]" aria-hidden="true" />
              VC / 証明
            </h3>
            <div className="space-y-2">
              {data.vcs.length === 0 ? (
                <p className="text-[11px] text-[#93a0ad]">開示設定により表示できるVCがありません</p>
              ) : (
                data.vcs.map((vc) => (
                  <div
                    key={vc.id}
                    className="flex items-center justify-between border-b border-black/5 pb-2 last:border-0 last:pb-0"
                  >
                    <div>
                      <div className="text-[11px] text-[#15202e]">{vc.title}</div>
                      <div className="mt-0.5 text-[10px] text-[#566270]">
                        {vc.issuer_name}
                        {vc.issued_at_label ? ` · ${vc.issued_at_label}` : ''}
                      </div>
                    </div>
                    <span className="rounded-full bg-[#e8f4ec] px-2 py-0.5 text-[10px] font-semibold text-[#085041]">
                      ✓ 有効
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-black/10 bg-white p-4 shadow-sm">
            <h3 className="mb-3 flex items-center gap-2 text-[12.5px] font-bold text-[#15202e]">
              <i className="ti ti-star text-[#2a9d6f]" aria-hidden="true" />
              エンドースメント
            </h3>
            <div className="space-y-2">
              {data.endorsements.map((e) => {
                const feedbackText =
                  typeof e.data.public_feedback === 'string'
                    ? e.data.public_feedback
                    : ''
                const endorserName =
                  typeof e.data.endorser_name === 'string'
                    ? e.data.endorser_name
                    : e.issuer_person ?? e.issuer_name
                const endorserOrg =
                  typeof e.data.endorser_org === 'string'
                    ? e.data.endorser_org
                    : e.issuer_dept ?? ''

                return (
                  <div key={e.id} className="rounded-[10px] bg-[#f4f6f9] px-3 py-2.5">
                    <div className="mb-1.5 flex items-center gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2a7a9b] text-[9px] font-medium text-white">
                        {endorserName.slice(0, 1)}
                      </div>
                      <div>
                        <div className="text-[11px] font-medium text-[#15202e]">
                          {endorserName}
                        </div>
                        <div className="text-[10px] text-[#566270]">{endorserOrg}</div>
                      </div>
                    </div>
                    {e.skill_tags.length > 0 && (
                      <div className="mb-1.5 flex flex-wrap gap-1">
                        {e.skill_tags.map((tag) => (
                          <span
                            key={tag.id}
                            className={`rounded-full px-1.5 py-0.5 text-[9px] ${
                              tag.category === 'PH'
                                ? 'bg-[#EEEDFE] text-[#3C3489]'
                                : 'bg-[#e8f4ec] text-[#085041]'
                            }`}
                          >
                            {tag.label}
                          </span>
                        ))}
                      </div>
                    )}
                    {feedbackText && (
                      <p className="text-[11px] italic leading-relaxed text-[#566270]">
                        「{feedbackText}」
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          {(data.skill_tags.length > 0 || data.free_tags.length > 0) && (
            <section className="rounded-2xl border border-black/10 bg-white p-4 shadow-sm">
              <h3 className="mb-3 flex items-center gap-2 text-[12.5px] font-bold text-[#15202e]">
                <i className="ti ti-tags text-[#2a9d6f]" aria-hidden="true" />
                スキルタグ
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {data.skill_tags.map((tag) => (
                  <span
                    key={tag.id}
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      TAG_BTN[tag.category] ?? 'bg-[#f4f6f9] text-[#566270]'
                    }`}
                  >
                    {tag.label}
                  </span>
                ))}
                {data.free_tags.map((tag) => (
                  <span
                    key={`${tag.label}-${tag.input_by}`}
                    className="rounded-full border border-black/10 bg-[#f4f6f9] px-2 py-0.5 text-[10px] text-[#566270]"
                  >
                    {tag.label}
                  </span>
                ))}
              </div>
            </section>
          )}

          {data.phd_score && (
            <section className="rounded-2xl border border-black/10 bg-white p-4 shadow-sm">
              <h3 className="mb-3 flex items-center gap-2 text-[12.5px] font-bold text-[#15202e]">
                <i className="ti ti-chart-radar text-[#2a9d6f]" aria-hidden="true" />
                PhDスコア
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {PHD_LABELS.map(({ key, label }) => {
                  const val = data.phd_score![key]
                  return (
                    <div key={key} className="text-center">
                      <div className="mb-1 text-xs font-bold text-[#15202e]">{val}</div>
                      <div className="mx-auto flex h-[54px] w-full items-end overflow-hidden rounded-lg border border-black/10 bg-[#f4f6f9]">
                        <div
                          className="w-full rounded-lg bg-gradient-to-t from-[#1f6fb2] to-[#2a9d6f]"
                          style={{ height: `${val}%` }}
                        />
                      </div>
                      <div className="mt-1 text-[9px] leading-tight text-[#93a0ad]">{label}</div>
                    </div>
                  )
                })}
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-[#566270]">
                {data.phd_score.note}
              </p>
            </section>
          )}
        </div>

        <aside className="w-[270px] shrink-0 space-y-3">
          <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm">
            <div className="flex items-center gap-2 bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-4 py-3">
              <i className="ti ti-robot text-lg text-white" aria-hidden="true" />
              <div className="text-[12.5px] font-bold text-white">AI参考情報</div>
            </div>
            <div className="border-b border-black/5 p-3">
              <div className="mb-2 text-[10px] font-medium uppercase tracking-wide text-[#93a0ad]">
                当社JD・採用計画との相関
              </div>
              <p className="text-[11px] leading-relaxed text-[#15202e]">
                {/* [FUTURE] AI分析エンジン連携 */}
                AIによるJD相関分析は今後提供予定です。現在はエンドース・VC情報を手動でご確認ください。
              </p>
            </div>
            <div className="p-3">
              <div className="mb-2 text-[10px] font-medium uppercase tracking-wide text-[#93a0ad]">
                採用後フォローについて
              </div>
              <p className="text-[11px] leading-relaxed text-[#566270]">
                {/* [FUTURE] 定着予測モデル */}
                定着傾向の参考情報は今後提供予定です。
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#FAC775]/80 bg-[#FAEEDA] p-3">
            <div className="flex gap-2">
              <i className="ti ti-database text-[#633806]" aria-hidden="true" />
              <div>
                <div className="text-[10px] font-bold text-[#633806]">ATS連携</div>
                <p className="mt-1 text-[10px] leading-relaxed text-[#854F0B]">
                  {/* [FUTURE] SmartHR / HRMOS 連携 */}
                  ATS連携機能は今後提供予定です。UI上の連携ボタンはデモ用に表示されています。
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {endorseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f1e37]/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-black/10 bg-white shadow-xl">
            <div className="border-b border-black/10 px-5 py-4">
              <h4 className="text-sm font-bold text-[#15202e]">エンドースを発行</h4>
              <p className="mt-1 text-[11px] text-[#566270]">{data.name}さんへ</p>
            </div>
            <div className="space-y-3 px-5 py-4">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#566270]">
                  活動名
                </label>
                <input
                  value={activityName}
                  onChange={(e) => setActivityName(e.target.value)}
                  className="w-full rounded-[10px] border border-black/10 px-3 py-2 text-xs outline-none focus:border-[#2a9d6f]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#566270]">
                  公開フィードバック
                </label>
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  rows={4}
                  placeholder="候補者への評価・所見を入力"
                  className="w-full resize-none rounded-[10px] border border-black/10 px-3 py-2 text-xs outline-none focus:border-[#2a9d6f]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-[#566270]">
                  スキルタグ
                </label>
                <div className="flex max-h-32 flex-wrap gap-1 overflow-y-auto">
                  {skillTags.map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() =>
                        setSelectedTags((prev) =>
                          prev.includes(tag.id)
                            ? prev.filter((id) => id !== tag.id)
                            : [...prev, tag.id]
                        )
                      }
                      className={`rounded-full border px-2 py-0.5 text-[10px] ${
                        selectedTags.includes(tag.id)
                          ? 'border-[#2a9d6f] bg-[#e8f4ec] text-[#085041]'
                          : TAG_BTN[tag.category] ?? 'border-black/10 text-[#566270]'
                      }`}
                    >
                      {tag.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-black/10 px-5 py-4">
              <button
                type="button"
                onClick={() => setEndorseOpen(false)}
                className="rounded-[10px] px-4 py-2 text-xs text-[#566270] hover:bg-[#f4f6f9]"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={submitEndorse}
                disabled={submitting || !feedback.trim() || selectedTags.length === 0}
                className="rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {submitting ? '発行中...' : '発行する'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
