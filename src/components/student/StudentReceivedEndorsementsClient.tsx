'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useStudentDelight } from '@/components/student/delight/StudentDelightProvider'

type Endorsement = {
  id: string
  title: string
  endorser_name: string
  endorser_org: string
  activity_name: string
  activity_period: string | null
  issued_at_label: string
  is_public: boolean
}

type Props = {
  holderId: string
}

export default function StudentReceivedEndorsementsClient({ holderId }: Props) {
  const searchParams = useSearchParams()
  const highlightVc = searchParams.get('vc')
  const { showToast } = useStudentDelight()

  const [endorsements, setEndorsements] = useState<Endorsement[]>([])
  const [loading, setLoading] = useState(true)
  const [actionId, setActionId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Endorsement | null>(null)
  const highlightRef = useRef<HTMLDivElement>(null)

  const fetchEndorsements = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/wallet/${holderId}/endorsements`)
      const json = await res.json()
      if (json.data?.endorsements) {
        setEndorsements(json.data.endorsements)
      }
    } finally {
      setLoading(false)
    }
  }, [holderId])

  useEffect(() => {
    fetchEndorsements()
  }, [fetchEndorsements])

  useEffect(() => {
    if (highlightVc && highlightRef.current) {
      highlightRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [highlightVc, endorsements])

  const toggleVisibility = async (item: Endorsement) => {
    setActionId(item.id)
    try {
      const res = await fetch(`/api/wallet/${holderId}/endorsements/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_public: !item.is_public }),
      })
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json.error ?? '更新に失敗しました')
      }
      setEndorsements((prev) =>
        prev.map((e) =>
          e.id === item.id ? { ...e, is_public: !e.is_public } : e
        )
      )
      showToast(
        item.is_public ? '非公開にしました' : '公開しました',
        `${item.endorser_name}さんからのエンドース`,
        'ok'
      )
    } catch (e) {
      showToast(
        '更新に失敗しました',
        e instanceof Error ? e.message : undefined,
        'err'
      )
    } finally {
      setActionId(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setActionId(deleteTarget.id)
    try {
      const res = await fetch(
        `/api/wallet/${holderId}/endorsements/${deleteTarget.id}`,
        { method: 'DELETE' }
      )
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json.error ?? '削除に失敗しました')
      }
      setEndorsements((prev) => prev.filter((e) => e.id !== deleteTarget.id))
      showToast('エンドースを削除しました', undefined, 'ok')
      setDeleteTarget(null)
    } catch (e) {
      showToast(
        '削除に失敗しました',
        e instanceof Error ? e.message : undefined,
        'err'
      )
    } finally {
      setActionId(null)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FAEEDA] text-[#BA7517]">
            <i className="ti ti-star text-xl" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#15202e]">受け取ったエンドースの管理</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#566270]">
              届いたエンドースメントの公開・非公開、削除を管理できます。非公開にしたエンドースは共有リンクに表示されません。
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-[#93a0ad]">読み込み中...</div>
      ) : endorsements.length === 0 ? (
        <div className="rounded-xl border border-dashed border-black/10 bg-white px-4 py-12 text-center text-xs text-[#93a0ad]">
          受け取ったエンドースはありません
        </div>
      ) : (
        <div className="space-y-3">
          {endorsements.map((item) => {
            const highlighted = highlightVc === item.id
            return (
              <article
                key={item.id}
                ref={highlighted ? highlightRef : undefined}
                className={`rounded-xl border bg-white p-4 shadow-sm transition-shadow ${
                  highlighted
                    ? 'border-[#2a9d6f] ring-2 ring-[#2a9d6f]/20'
                    : 'border-black/10'
                }`}
              >
                <div className="flex gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6F1FB] text-sm font-bold text-[#185FA5]">
                    {item.endorser_name.slice(0, 1)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-[#15202e]">
                      {item.endorser_name}
                      <span className="ml-1 text-xs font-normal text-[#566270]">
                        （{item.endorser_org}）
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#566270]">
                      {item.activity_name}
                      {item.activity_period ? ` — ${item.activity_period}` : ''}
                      {item.issued_at_label ? ` / VC化済み` : ''}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          item.is_public
                            ? 'bg-[#e8f4ec] text-[#085041]'
                            : 'bg-[#f4f6f9] text-[#566270]'
                        }`}
                      >
                        {item.is_public ? '公開中' : '非公開'}
                      </span>
                      <button
                        type="button"
                        disabled={actionId === item.id}
                        onClick={() => toggleVisibility(item)}
                        className="rounded-lg border border-black/10 px-3 py-1 text-[10px] font-medium text-[#566270] hover:bg-[#f4f6f9] disabled:opacity-50"
                      >
                        {item.is_public ? '非公開にする' : '公開する'}
                      </button>
                      <button
                        type="button"
                        disabled={actionId === item.id}
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#e63950]/25 px-3 py-1 text-[10px] font-medium text-[#e63950] hover:bg-[#FCEBEB] disabled:opacity-50"
                      >
                        <i className="ti ti-trash text-xs" aria-hidden="true" />
                        削除
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-labelledby="delete-endorse-title"
            className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="border-b border-black/10 px-5 py-4">
              <h4 id="delete-endorse-title" className="text-sm font-bold text-[#A32D2D]">
                エンドースを削除しますか？
              </h4>
              <p className="mt-2 text-[11px] leading-relaxed text-[#566270]">
                {deleteTarget.endorser_name}さんからの「{deleteTarget.activity_name}
                」をウォレットから削除します。削除後は復元できません。
              </p>
            </div>
            <div className="flex gap-2 px-5 py-4">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-[2] rounded-lg px-4 py-2 text-xs font-medium text-[#566270] hover:bg-[#f4f6f9]"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={actionId === deleteTarget.id}
                className="flex-1 rounded-lg bg-[#A32D2D] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {actionId === deleteTarget.id ? '削除中...' : '削除する'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
