'use client'

import AlumniMatchResultPanel from '@/components/university/AlumniMatchResultPanel'
import type { AlumniMatchResult, UniversityAlumniRequest } from '@/lib/university/types'
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'

type IssuedVc = {
  id: string
  holder_name: string
  title: string
  status_label: string
  issued_at_label: string
  e_sealed: boolean
}

const TABS = [
  { id: 'bulk', label: '発行' },
  { id: 'alumni', label: '卒業生発行' },
  { id: 'list', label: '発行履歴・管理' },
  { id: 'pending', label: '承認待ち' },
] as const

type TabId = (typeof TABS)[number]['id']

export default function UniversityVcClient() {
  const searchParams = useSearchParams()
  const initialTab = (searchParams.get('tab') as TabId) || 'bulk'
  const [tab, setTab] = useState<TabId>(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'bulk'
  )
  const [requests, setRequests] = useState<UniversityAlumniRequest[]>([])
  const [issued, setIssued] = useState<IssuedVc[]>([])
  const [pendingCount, setPendingCount] = useState(3)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [manualIds, setManualIds] = useState<Record<string, string>>({})
  const [bulkReport, setBulkReport] = useState<{
    success: number
    failed: number
    pending_wallet: string[]
  } | null>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  const loadAlumni = useCallback(() => {
    fetch('/api/university/alumni-requests')
      .then((r) => r.json())
      .then((json) => {
        if (json.data?.requests) setRequests(json.data.requests)
      })
  }, [])

  const loadIssued = useCallback(() => {
    fetch('/api/university/vc/issued')
      .then((r) => r.json())
      .then((json) => {
        if (json.data?.vcs) setIssued(json.data.vcs)
      })
  }, [])

  useEffect(() => {
    loadAlumni()
  }, [loadAlumni])

  useEffect(() => {
    if (tab === 'list') loadIssued()
    if (tab === 'pending') {
      fetch('/api/university/vc/pending')
        .then((r) => r.json())
        .then((json) => {
          if (json.data) setPendingCount(json.data.total ?? 3)
        })
    }
  }, [tab, loadIssued])

  const runMatch = async (requestId: string, manualStudentId?: string) => {
    setLoading(true)
    const res = await fetch(`/api/university/alumni-requests/${requestId}/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ manual_student_id: manualStudentId }),
    })
    const json = await res.json()
    setLoading(false)
    if (json.error) {
      showToast(json.error)
      return
    }
    loadAlumni()
    showToast('突合が完了しました')
  }

  const issueVc = async (requestId: string, manualStudentId?: string) => {
    setLoading(true)
    const req = requests.find((r) => r.id === requestId)
    if (req?.status === 'partial_match' && manualStudentId) {
      const matchRes = await fetch(`/api/university/alumni-requests/${requestId}/match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ manual_student_id: manualStudentId }),
      })
      const matchJson = await matchRes.json()
      if (matchJson.error) {
        setLoading(false)
        showToast(matchJson.error)
        return
      }
    }

    const res = await fetch(`/api/university/alumni-requests/${requestId}/issue`, {
      method: 'POST',
    })
    const json = await res.json()
    setLoading(false)
    if (json.error) {
      showToast(json.error)
      return
    }
    loadAlumni()
    loadIssued()
    showToast('eシール付きVCを発行・送付しました')
  }

  const rejectRequest = async (requestId: string) => {
    await fetch(`/api/university/alumni-requests/${requestId}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: '書類不備' }),
    })
    loadAlumni()
    showToast('申請を差し戻しました')
  }

  const runBulkIssue = async () => {
    setLoading(true)
    const res = await fetch('/api/university/vc/bulk-issue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        holder_ids: ['U001', 'U010', 'U011'],
        vc_types: ['enrollment'],
      }),
    })
    const json = await res.json()
    setLoading(false)
    if (json.data) {
      setBulkReport(json.data)
      showToast('一括発行が完了しました')
    }
  }

  const pendingAlumni = requests.filter((r) =>
    ['pending_match', 'pending', 'partial_match', 'matched'].includes(r.status)
  )
  const issuedAlumni = requests.filter((r) => r.status === 'issued')

  return (
    <div>
      {toast ? (
        <div className="fixed right-4 top-4 z-50 rounded-[10px] border border-black/10 bg-white px-4 py-3 text-xs shadow-lg">
          {toast}
        </div>
      ) : null}

      <div className="mb-4 flex flex-wrap border-b border-black/5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-3.5 py-2.5 text-[12.5px] transition-all ${
              tab === t.id
                ? 'border-[#2a9d6f] font-bold text-[#2a9d6f]'
                : 'border-transparent font-medium text-[#566270] hover:text-[#15202e]'
            }`}
          >
            {t.label}
            {t.id === 'alumni' && pendingAlumni.length > 0 ? (
              <span className="ml-1.5 rounded-full bg-[#534AB7] px-1.5 py-px text-[9px] font-bold text-white">
                {pendingAlumni.length}
              </span>
            ) : null}
            {t.id === 'pending' ? (
              <span className="ml-1.5 rounded-full bg-[#e63950] px-1.5 py-px text-[9px] font-bold text-white">
                {pendingCount}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {tab === 'bulk' ? (
        <BulkIssuePanel
          loading={loading}
          bulkReport={bulkReport}
          onRunBulk={runBulkIssue}
        />
      ) : null}

      {tab === 'alumni' ? (
        <div>
          <div className="mb-4 flex items-center gap-2.5 rounded-[10px] bg-gradient-to-br from-[#534AB7] to-[#2a3a6b] p-3 text-white">
            <i className="ti ti-user-check text-xl" aria-hidden="true" />
            <div>
              <div className="text-[13px] font-medium">卒業生への証明書発行</div>
              <div className="mt-0.5 text-[11px] text-white/70">
                マイナンバー本人確認済みの卒業生から申請受信 → 大学ローカルDB突合 → eシール付きVC発行
              </div>
            </div>
          </div>

          <div className="mb-2.5 text-[11px] font-medium uppercase tracking-wide text-[#566270]">
            申請受信（{pendingAlumni.length}件）
          </div>

          {pendingAlumni.length === 0 ? (
            <div className="rounded-2xl border border-black/5 bg-white p-8 text-center text-sm text-[#93a0ad]">
              現在、処理待ちの申請はありません
            </div>
          ) : (
            pendingAlumni.map((req) => (
              <AlumniRequestCard
                key={req.id}
                req={req}
                loading={loading}
                manualStudentId={manualIds[req.id]}
                onManualChange={(v) =>
                  setManualIds((prev) => ({ ...prev, [req.id]: v }))
                }
                onMatch={() => runMatch(req.id, manualIds[req.id])}
                onRematch={() => runMatch(req.id, manualIds[req.id])}
                onIssue={() => issueVc(req.id, manualIds[req.id])}
                onReject={() => rejectRequest(req.id)}
              />
            ))
          )}

          <>
              <div className="mb-2.5 mt-6 text-[11px] font-medium uppercase tracking-wide text-[#566270]">
                発行済み履歴
              </div>
              <div className="overflow-hidden rounded-2xl border border-black/5 bg-white">
                {issuedAlumni.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between border-b border-black/5 px-3.5 py-2.5 last:border-b-0"
                  >
                    <div>
                      <div className="text-xs font-medium text-[#15202e]">
                        {req.requester_name} — {req.vc_type_label}
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#566270]">
                        {req.requested_at_label} / DB突合完全一致 / eシール発行済み
                      </div>
                    </div>
                    <span className="text-[10px] text-[#085041]">✓ 完了</span>
                  </div>
                ))}
                {issuedAlumni.length === 0 ? (
                  <>
                    <div className="flex items-center justify-between border-b border-black/5 px-3.5 py-2.5">
                      <div>
                        <div className="text-xs font-medium text-[#15202e]">
                          鈴木 翔太 — 卒業証明書VC
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#566270]">
                          2026年5月12日 / DB突合完全一致 / eシール発行済み
                        </div>
                      </div>
                      <span className="text-[10px] text-[#085041]">✓ 完了</span>
                    </div>
                    <div className="flex items-center justify-between px-3.5 py-2.5">
                      <div>
                        <div className="text-xs font-medium text-[#15202e]">
                          林 美奈 — 在籍証明書VC（卒業生申請）
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#566270]">
                          2026年4月3日 / DB突合完全一致 / eシール発行済み
                        </div>
                      </div>
                      <span className="text-[10px] text-[#085041]">✓ 完了</span>
                    </div>
                  </>
                ) : null}
              </div>
            </>
        </div>
      ) : null}

      {tab === 'list' ? (
        <div className="space-y-2">
          {issued.map((vc) => (
            <div
              key={vc.id}
              className="flex items-center justify-between rounded-2xl border border-black/5 bg-white p-3.5 text-xs"
            >
              <div>
                <div className="font-medium text-[#15202e]">{vc.title}</div>
                <div className="mt-0.5 text-[#566270]">
                  {vc.holder_name} · {vc.issued_at_label}
                  {vc.e_sealed ? ' · eシール付き' : ''}
                </div>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  vc.status_label === '有効'
                    ? 'bg-[#e8f4ec] text-[#085041]'
                    : 'bg-[#f4f6f9] text-[#566270]'
                }`}
              >
                {vc.status_label}
              </span>
            </div>
          ))}
        </div>
      ) : null}

      {tab === 'pending' ? (
        <div className="rounded-2xl border border-black/5 bg-[#f4f6f9] p-8 text-center">
          <div className="text-sm font-medium text-[#566270]">
            研究科長承認が必要な発行申請 {pendingCount}件
          </div>
          <div className="mt-2 text-xs text-[#93a0ad]">
            {/* [FUTURE] 承認ワークフロー詳細 */}
            詳細ワークフローは今後実装予定です
          </div>
        </div>
      ) : null}
    </div>
  )
}

function AlumniRequestCard({
  req,
  loading,
  manualStudentId,
  onManualChange,
  onMatch,
  onRematch,
  onIssue,
  onReject,
}: {
  req: UniversityAlumniRequest
  loading: boolean
  manualStudentId?: string
  onManualChange: (v: string) => void
  onMatch: () => void
  onRematch: () => void
  onIssue: () => void
  onReject: () => void
}) {
  const displayName = req.former_name
    ? `${req.requester_name}（旧：${req.former_name}）`
    : req.requester_name

  const canIssue =
    (req.status === 'matched' && req.match_details?.overall === 'full') ||
    (req.status === 'partial_match' && manualStudentId && manualStudentId === 'A2017044')

  return (
    <div className="mb-3 overflow-hidden rounded-2xl border border-black/5 bg-white">
      <div className="flex items-center gap-3 border-b border-black/5 p-4">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-medium text-white"
          style={{ backgroundColor: req.requester_avatar_color ?? '#534AB7' }}
        >
          {req.requester_avatar_initial ?? '田'}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-medium text-[#15202e]">{displayName}</div>
          <div className="mt-0.5 text-[11px] text-[#566270]">
            申請：{req.vc_type_label}
            {req.mynumber_verified ? ' / マイナンバー確認済み（Lv.3）' : ''}
          </div>
          {req.declared_enrollment ? (
            <div className="mt-1 rounded-[8px] bg-[#f4f6f9] px-2 py-1 text-[10px] text-[#566270]">
              申告 — 学籍番号: {req.declared_enrollment.student_id} / 卒業:{' '}
              {req.declared_enrollment.graduated_at.replace('-', '年')}月 /{' '}
              {req.declared_enrollment.faculty}
            </div>
          ) : null}
          <div className="mt-0.5 text-[10px] text-[#93a0ad]">
            {req.requested_at_label} 申請
            {req.graduation_label ? ` / ${req.graduation_label}` : ''}
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-[#FAEEDA] px-2 py-0.5 text-[10px] font-semibold text-[#633806]">
          {req.status_label}
        </span>
      </div>

      <div className="p-4">
        {!req.db_match_result ? (
          <div>
            <div className="mb-2.5 rounded-[10px] bg-[#f4f6f9] p-2.5 text-[11px] leading-relaxed text-[#566270]">
              <i className="ti ti-database mr-1" aria-hidden="true" />
              大学ローカルDB（卒業生リスト）と突合します。マイナンバーで確認済みの氏名・生年月日・旧姓情報を照合します。
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={onMatch}
              className="flex w-full items-center justify-center gap-1 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] py-2.5 text-xs font-medium text-white disabled:opacity-50"
            >
              <i className="ti ti-database-search" aria-hidden="true" />
              大学ローカルDBと突合する
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <AlumniMatchResultPanel
              result={req.match_details as AlumniMatchResult}
              manualStudentId={manualStudentId}
              onManualStudentIdChange={onManualChange}
              onRematch={onRematch}
              showManualInput={req.status === 'partial_match'}
            />
            <div className="flex gap-2">
              {canIssue ? (
                <button
                  type="button"
                  disabled={loading}
                  onClick={onIssue}
                  className="flex flex-1 items-center justify-center gap-1 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] py-2.5 text-xs font-medium text-white disabled:opacity-50"
                >
                  <i className="ti ti-certificate" aria-hidden="true" />
                  {req.status === 'partial_match'
                    ? '手動確認済み — VCを発行する'
                    : 'eシール付きVCを発行・送付する'}
                </button>
              ) : null}
              <button
                type="button"
                disabled={loading}
                onClick={onReject}
                className="rounded-[10px] border border-black/10 px-4 py-2.5 text-xs text-[#566270]"
              >
                差し戻す
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

type BulkStudent = {
  holder_id: string
  name: string
  avatar_color: string | null
  avatar_initial: string | null
  program_label: string
  student_id: string | null
  wallet_opened: boolean
}

type BulkScope = 'individual' | 'grade' | 'all' | 'csv'

function BulkIssuePanel({
  loading,
  bulkReport,
  onRunBulk,
}: {
  loading: boolean
  bulkReport: { success: number; failed: number; pending_wallet: string[] } | null
  onRunBulk: () => void
}) {
  const [scope, setScope] = useState<BulkScope>('individual')
  const [students, setStudents] = useState<BulkStudent[]>([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<string[]>(['U001', 'U010', 'U011'])
  const [enrollmentVc, setEnrollmentVc] = useState(true)
  const [degreeVc, setDegreeVc] = useState(false)
  const [badgeVc, setBadgeVc] = useState(false)
  const [showReport, setShowReport] = useState(false)

  useEffect(() => {
    fetch('/api/university/students')
      .then((r) => r.json())
      .then((json) => {
        if (json.data?.students) setStudents(json.data.students)
      })
  }, [])

  const filtered = students.filter(
    (s) =>
      s.wallet_opened &&
      (search === '' ||
        s.name.includes(search) ||
        (s.student_id?.includes(search) ?? false))
  )

  const targetCount =
    scope === 'all' ? 312 : scope === 'grade' ? 89 : selected.length

  const typeCount = [enrollmentVc, degreeVc, badgeVc].filter(Boolean).length || 1
  const issueCount = targetCount * typeCount

  const toggleSelect = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-2.5 rounded-[10px] bg-gradient-to-br from-[#1d4e87] to-[#2a7a9b] p-3 text-white">
        <i className="ti ti-stack text-xl" aria-hidden="true" />
        <div>
          <div className="text-[13px] font-medium">VC・バッジ発行</div>
          <div className="mt-0.5 text-[11px] text-white/70">
            対象を1名から全学生まで柔軟に指定。研究科長の承認フロー・発行レポートに対応。
          </div>
        </div>
      </div>

      <div className="mb-2.5 flex items-center gap-2">
        <div className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#1d4e87] text-[11px] font-medium text-white">
          1
        </div>
        <div className="text-xs font-medium text-[#15202e]">発行対象の選択</div>
      </div>
      <div className="mb-3.5 rounded-2xl border border-black/5 p-4">
        <div className="mb-3 flex flex-wrap gap-2">
          {(
            [
              ['individual', '個別指定（1〜数名）'],
              ['grade', '学年・研究科で絞り込み'],
              ['all', '全在籍学生'],
              ['csv', 'CSVアップロード'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setScope(id)}
              className={`rounded-[10px] border px-3 py-1.5 text-[11px] font-medium transition-colors ${
                scope === id
                  ? 'border-[#1d4e87] bg-[#E6F1FB] text-[#0C447C]'
                  : 'border-black/10 bg-white text-[#566270] hover:bg-[#f4f6f9]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {scope === 'individual' ? (
          <>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="氏名・学籍番号で検索..."
              className="mb-2 w-full rounded-[10px] border border-black/10 px-3 py-2 text-xs"
            />
            <div className="mb-2 overflow-hidden rounded-[10px] border border-black/5">
              {filtered.slice(0, 6).map((s, i) => (
                <div
                  key={s.holder_id}
                  className={`flex items-center gap-2.5 px-3 py-2.5 ${
                    i < filtered.length - 1 ? 'border-b border-black/5' : ''
                  }`}
                >
                  <div
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-medium text-white"
                    style={{ backgroundColor: s.avatar_color ?? '#2a7a9b' }}
                  >
                    {s.avatar_initial ?? s.name.slice(0, 1)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-[#15202e]">{s.name}</div>
                    <div className="text-[10px] text-[#566270]">
                      {s.student_id} / {s.program_label}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSelect(s.holder_id)}
                    className={`rounded-[10px] border px-2 py-1 text-[10px] ${
                      selected.includes(s.holder_id)
                        ? 'border-[#2a9d6f] bg-[#e8f4ec] text-[#085041]'
                        : 'border-black/10 text-[#566270]'
                    }`}
                  >
                    {selected.includes(s.holder_id) ? '選択中' : '追加'}
                  </button>
                </div>
              ))}
            </div>
            <div className="text-[11px] text-[#566270]">選択中：{selected.length}名</div>
          </>
        ) : null}

        {scope === 'all' ? (
          <div className="rounded-[10px] bg-[#f4f6f9] px-3 py-2 text-[11px] text-[#566270]">
            現在の在籍学生 <strong className="text-[#15202e]">312名</strong> が対象になります
          </div>
        ) : null}

        {scope === 'grade' ? (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <select className="rounded-[10px] border border-black/10 px-2 py-1.5 text-xs">
                <option>情報理工学系研究科</option>
                <option>経営情報学研究科</option>
                <option>工学研究科</option>
              </select>
              <select className="rounded-[10px] border border-black/10 px-2 py-1.5 text-xs">
                <option>全学年</option>
                <option>M1</option>
                <option>M2</option>
                <option>D1</option>
              </select>
            </div>
            <div className="rounded-[10px] bg-[#f4f6f9] px-3 py-2 text-[11px] text-[#566270]">
              絞り込み対象：
              <strong className="text-[#15202e]">情報理工学系研究科 全学年 — 89名</strong>
            </div>
          </div>
        ) : null}

        {scope === 'csv' ? (
          <div className="cursor-pointer rounded-[10px] border border-dashed border-black/15 px-4 py-5 text-center text-[11px] text-[#93a0ad]">
            <i className="ti ti-upload mb-1.5 block text-2xl" aria-hidden="true" />
            CSVをドラッグ&ドロップ、またはクリックしてアップロード
            <br />
            <span className="text-[10px]">形式：学籍番号,氏名 / 1行1名</span>
          </div>
        ) : null}
      </div>

      <div className="mb-2.5 flex items-center gap-2">
        <div className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#1d4e87] text-[11px] font-medium text-white">
          2
        </div>
        <div className="text-xs font-medium text-[#15202e]">発行種別の選択（複数可）</div>
      </div>
      <div className="mb-3.5 overflow-hidden rounded-2xl border border-black/5">
        <label className="flex cursor-pointer items-center gap-2.5 border-b border-black/5 px-3.5 py-2.5">
          <input
            type="checkbox"
            checked={enrollmentVc}
            onChange={(e) => setEnrollmentVc(e.target.checked)}
          />
          <div className="flex-1">
            <div className="text-xs font-medium text-[#15202e]">在籍証明VC（eシール付き）</div>
            <div className="mt-0.5 text-[10px] text-[#566270]">
              全在籍学生 / JPKI連携 / 毎学期更新
            </div>
          </div>
          <span className="rounded-full bg-[#E6F1FB] px-2 py-0.5 text-[10px] text-[#0C447C]">
            定期発行
          </span>
        </label>
        <label className="flex cursor-pointer items-center gap-2.5 border-b border-black/5 px-3.5 py-2.5">
          <input
            type="checkbox"
            checked={degreeVc}
            onChange={(e) => setDegreeVc(e.target.checked)}
          />
          <div className="flex-1">
            <div className="text-xs font-medium text-[#15202e]">学位証明VC（eシール付き）</div>
            <div className="mt-0.5 text-[10px] text-[#566270]">
              修了予定者のみ / 研究科長承認必須
            </div>
          </div>
          <span className="rounded-full bg-[#FAEEDA] px-2 py-0.5 text-[10px] text-[#633806]">
            要承認
          </span>
        </label>
        <label className="flex cursor-pointer items-center gap-2.5 px-3.5 py-2.5">
          <input type="checkbox" checked={badgeVc} onChange={(e) => setBadgeVc(e.target.checked)} />
          <div className="flex-1">
            <div className="text-xs font-medium text-[#15202e]">オープンバッジ（種別選択）</div>
            <div className="mt-0.5 text-[10px] text-[#566270]">
              PBL修了・各種認定 / Open Badges v3.0
            </div>
          </div>
          <select
            className="rounded-[10px] border border-black/10 px-2 py-1 text-[11px]"
            onClick={(e) => e.stopPropagation()}
          >
            <option>PBL修了バッジ</option>
            <option>リーダーシップ認定バッジ</option>
          </select>
        </label>
      </div>

      <div className="mb-2.5 flex items-center gap-2">
        <div className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#1d4e87] text-[11px] font-medium text-white">
          3
        </div>
        <div className="text-xs font-medium text-[#15202e]">プレビュー確認・承認申請</div>
      </div>
      <div className="mb-3.5 rounded-2xl border border-black/5 p-4">
        <div className="mb-3 flex justify-around text-center">
          <div>
            <div className="text-[22px] font-medium text-[#15202e]">{targetCount}</div>
            <div className="text-[10px] text-[#93a0ad]">対象学生</div>
          </div>
          <div>
            <div className="text-[22px] font-medium text-[#15202e]">{typeCount}</div>
            <div className="text-[10px] text-[#93a0ad]">発行種別</div>
          </div>
          <div>
            <div className="text-[22px] font-medium text-[#2a9d6f]">{issueCount}</div>
            <div className="text-[10px] text-[#93a0ad]">発行予定件数</div>
          </div>
          <div>
            <div className="text-[22px] font-medium text-[#93a0ad]">0</div>
            <div className="text-[10px] text-[#93a0ad]">要確認</div>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              onRunBulk()
              setShowReport(true)
            }}
            className="flex flex-1 items-center justify-center gap-1 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] py-2.5 text-xs font-medium text-white disabled:opacity-50"
          >
            <i className="ti ti-send" aria-hidden="true" />
            研究科長に一括承認申請を送る
          </button>
          <button
            type="button"
            className="rounded-[10px] border border-black/10 px-3 py-2.5 text-xs text-[#566270]"
          >
            <i className="ti ti-eye mr-1" aria-hidden="true" />
            プレビュー
          </button>
        </div>
      </div>

      {(showReport && bulkReport) || bulkReport ? (
        <div className="overflow-hidden rounded-2xl border border-black/5">
          <div className="flex items-center gap-2 bg-[#1d4e87] px-3.5 py-2.5 text-xs font-medium text-white">
            <i className="ti ti-check text-[#5DCAA5]" aria-hidden="true" />
            一括発行完了レポート
          </div>
          <div className="p-4 text-xs">
            <div className="mb-3 flex justify-around text-center">
              <div>
                <div className="text-xl font-medium text-[#2a9d6f]">{bulkReport?.success ?? 87}</div>
                <div className="text-[10px] text-[#93a0ad]">成功</div>
              </div>
              <div>
                <div className="text-xl font-medium text-[#c0392b]">{bulkReport?.failed ?? 2}</div>
                <div className="text-[10px] text-[#93a0ad]">失敗（要確認）</div>
              </div>
              <div>
                <div className="text-xl font-medium text-[#93a0ad]">0</div>
                <div className="text-[10px] text-[#93a0ad]">スキップ</div>
              </div>
            </div>
            <div className="mb-2 rounded-[10px] bg-[#FCEBEB] p-2 text-[11px] text-[#c0392b]">
              ⚠️ 山田 太一（A2024023）/ 中川 誠（A2025012）—
              ウォレット未連携のため発行保留。開設後に自動送付されます。
            </div>
            <button
              type="button"
              className="flex w-full items-center justify-center gap-1 rounded-[10px] border border-black/10 py-2 text-[11px] text-[#566270]"
            >
              <i className="ti ti-download" aria-hidden="true" />
              発行レポートをダウンロード
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
