'use client'

import { format } from 'date-fns'
import { ja } from 'date-fns/locale'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { disclosureItemLabel } from '@/lib/share/disclosure-items'

type DisclosureRequest = {
  id: string
  config_id: string
  requester_name: string
  requester_org: string
  requester_email: string
  requested_items: string[]
  message: string
  status: string
  responded_at: string | null
  response_note: string | null
  approved_items: string[] | null
  created_at: string
  share_token: string | null
}

const STATUS_LABEL: Record<string, { label: string; className: string }> = {
  pending: { label: '未対応', className: 'bg-[#EEEDFE] text-[#3C3489]' },
  approved: { label: '承認済み', className: 'bg-[#e8f4ec] text-[#085041]' },
  rejected: { label: '拒否', className: 'bg-[#FCEBEB] text-[#633806]' },
}

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_LABEL[status] ?? { label: status, className: 'bg-[#f4f6f9] text-[#566270]' }
  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${s.className}`}>
      {s.label}
    </span>
  )
}

function RequesterAvatar({ name }: { name: string }) {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6F1FB] text-sm font-bold text-[#185FA5]">
      {name.slice(0, 1)}
    </div>
  )
}

export default function DisclosureRequestsPanel() {
  const [requests, setRequests] = useState<DisclosureRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionId, setActionId] = useState<string | null>(null)
  const [approveTarget, setApproveTarget] = useState<DisclosureRequest | null>(null)
  const [selectedItems, setSelectedItems] = useState<string[]>([])
  const [rejectTarget, setRejectTarget] = useState<DisclosureRequest | null>(null)
  const [rejectNote, setRejectNote] = useState('')

  const fetchRequests = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/share/disclosure/requests')
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json.error ?? '開示依頼の取得に失敗しました')
      }
      setRequests(json.data ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : '開示依頼の取得に失敗しました')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRequests()
  }, [fetchRequests])

  const pending = useMemo(
    () => requests.filter((r) => r.status === 'pending'),
    [requests]
  )
  const history = useMemo(
    () => requests.filter((r) => r.status !== 'pending'),
    [requests]
  )

  const openApprove = (req: DisclosureRequest) => {
    setApproveTarget(req)
    setSelectedItems([...req.requested_items])
  }

  const closeApprove = () => {
    setApproveTarget(null)
    setSelectedItems([])
  }

  const toggleItem = (key: string) => {
    setSelectedItems((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    )
  }

  const handleApprove = async () => {
    if (!approveTarget || selectedItems.length === 0) return
    setActionId(approveTarget.id)
    try {
      const res = await fetch(
        `/api/share/disclosure/${approveTarget.id}/approve`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ approved_items: selectedItems }),
        }
      )
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json.error ?? '承認に失敗しました')
      }
      closeApprove()
      await fetchRequests()
    } catch (e) {
      alert(e instanceof Error ? e.message : '承認に失敗しました')
    } finally {
      setActionId(null)
    }
  }

  const handleReject = async () => {
    if (!rejectTarget) return
    setActionId(rejectTarget.id)
    try {
      const res = await fetch(
        `/api/share/disclosure/${rejectTarget.id}/reject`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ response_note: rejectNote.trim() || undefined }),
        }
      )
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json.error ?? '拒否に失敗しました')
      }
      setRejectTarget(null)
      setRejectNote('')
      await fetchRequests()
    } catch (e) {
      alert(e instanceof Error ? e.message : '拒否に失敗しました')
    } finally {
      setActionId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-[#93a0ad]">
        読み込み中...
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-[#e63950]/30 bg-[#FCEBEB] px-4 py-6 text-center text-sm text-[#633806]">
        {error}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <section>
        <div className="mb-3 flex items-center gap-2">
          <h3 className="text-sm font-bold text-[#15202e]">未対応の依頼</h3>
          {pending.length > 0 && (
            <span className="rounded-full bg-[#EEEDFE] px-2 py-0.5 text-[10px] font-bold text-[#3C3489]">
              {pending.length}件
            </span>
          )}
        </div>

        {pending.length === 0 ? (
          <div className="rounded-xl border border-dashed border-black/10 bg-white px-4 py-10 text-center text-xs text-[#93a0ad]">
            未対応の開示依頼はありません
          </div>
        ) : (
          <div className="space-y-3">
            {pending.map((req) => (
              <article
                key={req.id}
                className="overflow-hidden rounded-xl border border-black/10 bg-white shadow-sm"
              >
                <div className="flex items-center gap-3 border-b border-black/5 px-4 py-3">
                  <RequesterAvatar name={req.requester_name} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#15202e]">
                        {req.requester_name}
                      </span>
                      <StatusBadge status={req.status} />
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#566270]">
                      {req.requester_org} · {req.requester_email}
                    </div>
                  </div>
                  <time className="shrink-0 text-[10px] text-[#93a0ad]">
                    {format(new Date(req.created_at), 'M/d HH:mm', { locale: ja })}
                  </time>
                </div>

                <div className="space-y-3 px-4 py-3.5">
                  <div>
                    <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#93a0ad]">
                      依頼内容
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {req.requested_items.map((item) => (
                        <span
                          key={item}
                          className="rounded-full bg-[#E6F1FB] px-2.5 py-1 text-[10px] font-semibold text-[#0C447C]"
                        >
                          {disclosureItemLabel(item)}
                        </span>
                      ))}
                    </div>
                  </div>

                  {req.message && (
                    <div>
                      <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#93a0ad]">
                        メッセージ
                      </div>
                      <p className="rounded-lg bg-[#f4f6f9] px-3 py-2.5 text-xs leading-relaxed text-[#566270]">
                        {req.message}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openApprove(req)}
                      disabled={actionId === req.id}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#2a9d6f] to-[#1f6fb2] px-4 py-2 text-xs font-bold text-white shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      <i className="ti ti-check text-sm" aria-hidden="true" />
                      承認する
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRejectTarget(req)
                        setRejectNote('')
                      }}
                      disabled={actionId === req.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#e63950]/30 bg-white px-4 py-2 text-xs font-bold text-[#e63950] transition-colors hover:bg-[#FCEBEB] disabled:opacity-50"
                    >
                      <i className="ti ti-x text-sm" aria-hidden="true" />
                      拒否する
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {history.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-bold text-[#15202e]">対応履歴</h3>
          <div className="space-y-2">
            {history.map((req) => (
              <div
                key={req.id}
                className="flex items-start gap-3 rounded-xl border border-black/10 bg-white px-4 py-3"
              >
                <RequesterAvatar name={req.requester_name} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#15202e]">
                      {req.requester_name}
                    </span>
                    <span className="text-[10px] text-[#566270]">{req.requester_org}</span>
                    <StatusBadge status={req.status} />
                  </div>
                  <div className="mt-1 text-[10px] text-[#566270]">
                    {req.status === 'approved' && req.approved_items?.length
                      ? `承認: ${req.approved_items.map(disclosureItemLabel).join('、')}`
                      : req.response_note ?? '—'}
                  </div>
                  {req.share_token && req.status === 'approved' && (
                    <a
                      href={`/verify/${req.share_token}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-[10px] text-[#2a9d6f] hover:underline"
                    >
                      <i className="ti ti-external-link text-xs" aria-hidden="true" />
                      共有リンクを確認
                    </a>
                  )}
                </div>
                <time className="shrink-0 text-[10px] text-[#93a0ad]">
                  {req.responded_at
                    ? format(new Date(req.responded_at), 'M/d HH:mm', { locale: ja })
                    : format(new Date(req.created_at), 'M/d HH:mm', { locale: ja })}
                </time>
              </div>
            ))}
          </div>
        </section>
      )}

      {approveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-labelledby="approve-dialog-title"
            className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="border-b border-black/10 px-5 py-4">
              <h4 id="approve-dialog-title" className="text-sm font-bold text-[#15202e]">
                開示項目を選択
              </h4>
              <p className="mt-1 text-[11px] text-[#566270]">
                {approveTarget.requester_name}（{approveTarget.requester_org}）への開示範囲
              </p>
            </div>
            <div className="space-y-2 px-5 py-4">
              {approveTarget.requested_items.map((item) => (
                <label
                  key={item}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                    selectedItems.includes(item)
                      ? 'border-[#2a9d6f] bg-[#e8f4ec]'
                      : 'border-black/10 hover:border-[#2a9d6f]/40'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedItems.includes(item)}
                    onChange={() => toggleItem(item)}
                    className="h-4 w-4 rounded border-[#c5cdd6] text-[#2a9d6f]"
                  />
                  <span className="text-xs font-medium text-[#15202e]">
                    {disclosureItemLabel(item)}
                  </span>
                </label>
              ))}
              <button
                type="button"
                onClick={() => setSelectedItems([...approveTarget.requested_items])}
                className="text-[10px] text-[#2a9d6f] hover:underline"
              >
                すべて選択（全承認）
              </button>
            </div>
            <div className="flex justify-end gap-2 border-t border-black/10 px-5 py-4">
              <button
                type="button"
                onClick={closeApprove}
                className="rounded-lg px-4 py-2 text-xs font-medium text-[#566270] hover:bg-[#f4f6f9]"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={handleApprove}
                disabled={selectedItems.length === 0 || actionId === approveTarget.id}
                className="rounded-lg bg-[#2a9d6f] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {actionId === approveTarget.id ? '処理中...' : '承認を確定'}
              </button>
            </div>
          </div>
        </div>
      )}

      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-labelledby="reject-dialog-title"
            className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="border-b border-black/10 px-5 py-4">
              <h4 id="reject-dialog-title" className="text-sm font-bold text-[#15202e]">
                開示依頼を拒否
              </h4>
              <p className="mt-1 text-[11px] text-[#566270]">
                {rejectTarget.requester_name}（{rejectTarget.requester_org}）からの依頼
              </p>
            </div>
            <div className="px-5 py-4">
              <label className="mb-1.5 block text-[10px] font-bold text-[#93a0ad]">
                拒否理由（任意）
              </label>
              <textarea
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                rows={3}
                placeholder="依頼者へのメッセージ（任意）"
                className="w-full resize-none rounded-lg border border-black/10 px-3 py-2 text-xs text-[#15202e] outline-none focus:border-[#2a9d6f]"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-black/10 px-5 py-4">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-lg px-4 py-2 text-xs font-medium text-[#566270] hover:bg-[#f4f6f9]"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={handleReject}
                disabled={actionId === rejectTarget.id}
                className="rounded-lg bg-[#e63950] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {actionId === rejectTarget.id ? '処理中...' : '拒否を確定'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export function usePendingDisclosureCount() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    fetch('/api/share/disclosure/requests')
      .then((r) => r.json())
      .then((json) => {
        const pending = (json.data ?? []).filter(
          (r: DisclosureRequest) => r.status === 'pending'
        )
        setCount(pending.length)
      })
      .catch(() => {})
  }, [])

  return count
}
