'use client'

import { useCallback, useEffect, useState } from 'react'
import type { HrLinkRequestItem } from '@/lib/career/hr-link-queries'

const STATUS_LABEL: Record<string, string> = {
  pending: '依頼受付（②）',
  masked: 'AIマスク済み・確認待ち（③→④）',
  completed: '還元完了（⑤）',
}

function PreviewPanel({ request }: { request: HrLinkRequestItem }) {
  if (!request.preview) return null
  const projects = request.preview.records.flatMap((r) => r.projects)
  const evaluations = request.preview.records.flatMap((r) => r.evaluations)
  const awards = request.preview.records.flatMap((r) => r.awards)

  return (
    <div className="mt-3 rounded-[10px] border border-[#C4B5FD] bg-[#F9F7FF] p-3">
      <div className="mb-2 text-[11px] font-bold text-[#534AB7]">
        ④ 連携許諾前プレビュー（AIマスク済み）
      </div>
      <div className="space-y-2 text-[11px] text-[#566270]">
        <div>所属・異動歴: {request.preview.records.length} 件</div>
        <div>プロジェクト: {projects.length} 件（新規: 社内業務効率化プロジェクト 等）</div>
        <div>期末評価: {evaluations.length} 期</div>
        <div>表彰: {awards.length > 0 ? awards[0]?.name : 'なし'}</div>
      </div>
    </div>
  )
}

export default function EnterpriseHrRequestsClient() {
  const [requests, setRequests] = useState<HrLinkRequestItem[]>([])
  const [loading, setLoading] = useState(true)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/enterprise/hr-link-requests')
      const json = await res.json()
      if (json.data) setRequests(json.data.requests ?? [])
      if (json.error) setError(json.error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const runAction = async (
    requestId: string,
    action: 'mask' | 'complete' | 'issue_badge'
  ) => {
    setProcessingId(requestId)
    setError(null)
    setMessage(null)
    try {
      const res = await fetch(`/api/enterprise/hr-link-requests/${requestId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      const json = await res.json()
      if (json.error) {
        setError(json.error)
        return
      }
      const labels = {
        mask: 'HRシステム連携・AIマスクが完了しました（③）',
        complete: '連携許諾・ウォレット還元が完了しました（④→⑤）',
        issue_badge: '表彰バッジVCを発行しました',
      }
      setMessage(labels[action])
      await load()
    } finally {
      setProcessingId(null)
    }
  }

  if (loading) {
    return <div className="py-12 text-center text-sm text-[#93a0ad]">読み込み中...</div>
  }

  return (
    <div>
      <div className="mb-4 rounded-2xl border border-black/5 bg-white p-4">
        <h2 className="text-sm font-bold text-[#15202e]">HRデータ還元ワークフロー</h2>
        <p className="mt-1 text-[11px] leading-relaxed text-[#566270]">
          ② 従業員依頼 → ③ HR連携・AIマスク → ④ 内容確認・連携許諾 → ⑤ ウォレット還元
        </p>
      </div>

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

      {requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/10 bg-white px-4 py-12 text-center text-xs text-[#93a0ad]">
          処理待ちのHR還元依頼はありません
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <div
              key={req.id}
              className="overflow-hidden rounded-2xl border border-black/5 bg-white"
            >
              <div className="border-b border-black/5 bg-[#f4f6f9] px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#15202e]">{req.holder_name}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-[#566270]">
                    {req.holder_department ?? '—'}
                  </span>
                  <span className="ml-auto rounded-full bg-[#E6F1FB] px-2 py-0.5 text-[10px] font-medium text-[#0C447C]">
                    {STATUS_LABEL[req.status] ?? req.status}
                  </span>
                </div>
                <div className="mt-1 text-[10px] text-[#93a0ad]">
                  依頼者: {req.requester_name} /{' '}
                  {new Date(req.requested_at).toLocaleString('ja-JP')}
                </div>
              </div>

              <div className="px-4 py-3">
                {req.status === 'masked' && <PreviewPanel request={req} />}

                <div className="mt-3 flex flex-wrap gap-2">
                  {req.status === 'pending' && (
                    <button
                      type="button"
                      disabled={processingId === req.id}
                      onClick={() => runAction(req.id, 'mask')}
                      className="inline-flex items-center gap-1.5 rounded-[10px] bg-gradient-to-br from-[#534AB7] to-[#185FA5] px-3 py-2 text-xs font-bold text-white disabled:opacity-60"
                    >
                      <i className="ti ti-cloud-download" aria-hidden="true" />
                      {processingId === req.id ? '実行中...' : 'HRシステム連携・AIマスク（③）'}
                    </button>
                  )}
                  {req.status === 'masked' && (
                    <button
                      type="button"
                      disabled={processingId === req.id}
                      onClick={() => runAction(req.id, 'complete')}
                      className="inline-flex items-center gap-1.5 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-3 py-2 text-xs font-bold text-white disabled:opacity-60"
                    >
                      <i className="ti ti-circle-check" aria-hidden="true" />
                      {processingId === req.id ? '還元中...' : '連携許諾・ウォレット還元（④→⑤）'}
                    </button>
                  )}
                  {req.status === 'completed' && !req.badge_vc_id && (
                    <button
                      type="button"
                      disabled={processingId === req.id}
                      onClick={() => runAction(req.id, 'issue_badge')}
                      className="inline-flex items-center gap-1.5 rounded-[10px] bg-gradient-to-br from-[#BA7517] to-[#633806] px-3 py-2 text-xs font-bold text-white disabled:opacity-60"
                    >
                      <i className="ti ti-award" aria-hidden="true" />
                      {processingId === req.id ? '発行中...' : '表彰バッジVC発行'}
                    </button>
                  )}
                  {req.badge_vc_id && req.badge_vc_id !== 'none' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FAEEDA] px-2.5 py-1 text-[10px] text-[#633806]">
                      バッジVC発行済み
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
