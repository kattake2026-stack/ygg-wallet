'use client'

import { format } from 'date-fns'
import { ja } from 'date-fns/locale'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { checkRatatoskr, sleep, type RatatoskrResult } from '@/lib/endorse/ratatoskr'

type EndorsePerson = {
  name: string
  org: string
  avatar_color: string | null
  avatar_initial: string | null
}

type EndorseRequest = {
  id: string
  activity_name: string
  activity_period: string
  message: string | null
  status: string
  deadline: string | null
  requested_at: string
  result_vc_id: string | null
  requester?: EndorsePerson
  endorser?: EndorsePerson
}

type Contact = {
  key: string
  holder_id: string | null
  name: string
  org: string
  avatar_color: string | null
  avatar_initial: string | null
  is_wallet_holder: boolean
  sources: string[]
}

const SOURCE_LABEL: Record<string, string> = {
  supervisor: '指導教員',
  vc_issuer: 'VC・エンドース発行者',
  endorse_history: '過去の依頼先',
}

function formatContactSources(sources: string[]): string {
  return sources.map((s) => SOURCE_LABEL[s] ?? s).join(' / ')
}

type SkillTag = {
  id: string
  label: string
  category: string
}

const TAG_CATEGORY_LABEL: Record<string, string> = {
  SK: '社会人基礎力（SK）',
  PH: 'PhD・研究能力（PH）',
  SP: '専門性（SP）',
}

const TAG_BTN_CLASS: Record<string, string> = {
  SK: 'bg-[#e8f4ec] text-[#085041] border-[#2a9d6f]/30',
  PH: 'bg-[#EEEDFE] text-[#3C3489] border-[#534AB7]/30',
  SP: 'bg-[#E6F1FB] text-[#0C447C] border-[#185FA5]/30',
}

const EMPTY_WRITE_FORM = {
  skill_tag_ids: [] as string[],
  free_tags: [] as string[],
  public_feedback: '',
  private_message: '',
  custom_tag: '',
}

const EMPTY_FORM = {
  endorser_id: '',
  endorser_name: '',
  endorser_org: '',
  activity_name: '',
  activity_period: '',
  message: '',
  deadline: '',
}

const STATUS_LABEL: Record<string, { label: string; className: string }> = {
  pending: { label: '依頼中', className: 'bg-[#EEEDFE] text-[#3C3489]' },
  accepted: { label: '承認済み', className: 'bg-[#E6F1FB] text-[#0C447C]' },
  completed: { label: '完了', className: 'bg-[#e8f4ec] text-[#085041]' },
  declined: { label: '辞退', className: 'bg-[#FCEBEB] text-[#633806]' },
  cancelled: { label: 'キャンセル', className: 'bg-[#f4f6f9] text-[#566270]' },
}

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_LABEL[status] ?? { label: status, className: 'bg-[#f4f6f9] text-[#566270]' }
  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${s.className}`}>
      {s.label}
    </span>
  )
}

function PersonAvatar({ person }: { person: EndorsePerson }) {
  return (
    <div
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-medium text-white"
      style={{ backgroundColor: person.avatar_color ?? '#566270' }}
    >
      {person.avatar_initial ?? person.name.slice(0, 1)}
    </div>
  )
}

function ContactCard({
  contact,
  selected,
  onSelect,
}: {
  contact: Contact
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
        selected
          ? 'border-[#2a9d6f] bg-[#e8f4ec]'
          : 'border-black/10 hover:border-[#2a9d6f]/50 hover:bg-[#e8f4ec]/40'
      }`}
    >
      <div
        className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full text-[11px] font-medium text-white"
        style={{ backgroundColor: contact.avatar_color ?? '#566270' }}
      >
        {contact.avatar_initial ?? contact.name.slice(0, 1)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium text-[#15202e]">{contact.name}</div>
        <div className="text-[10px] text-[#566270] mt-0.5 truncate">
          {contact.org} — {formatContactSources(contact.sources)}
        </div>
      </div>
      <div
        className={`flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full border text-[10px] text-white ${
          selected ? 'border-[#2a9d6f] bg-[#2a9d6f]' : 'border-[#c5cdd6]'
        }`}
      >
        {selected && '✓'}
      </div>
    </button>
  )
}

function RequestCard({
  person,
  personLabel,
  request,
}: {
  person: EndorsePerson
  personLabel: string
  request: EndorseRequest
}) {
  return (
    <div className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <PersonAvatar person={person} />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[13px] font-medium text-[#15202e]">
                {personLabel}：{person.name}
              </div>
              <div className="text-[11px] text-[#566270] mt-0.5">{person.org}</div>
            </div>
            <StatusBadge status={request.status} />
          </div>
          <div className="mt-2 text-xs font-medium text-[#15202e]">{request.activity_name}</div>
          <div className="text-[11px] text-[#566270] mt-0.5">期間：{request.activity_period}</div>
          {request.message && (
            <p className="text-[11px] text-[#566270] mt-2 line-clamp-2">{request.message}</p>
          )}
          <div className="flex flex-wrap items-center gap-3 mt-2 text-[10px] text-[#93a0ad]">
            <span>
              依頼日：
              {format(new Date(request.requested_at), 'yyyy/MM/dd', { locale: ja })}
            </span>
            {request.result_vc_id && (
              <span>VC：{request.result_vc_id}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function canWriteEndorse(status: string) {
  return status === 'pending' || status === 'accepted'
}

function daysUntilDeadline(deadline: string | null): number | null {
  if (!deadline) return null
  const end = new Date(deadline)
  end.setHours(23, 59, 59, 999)
  const diff = end.getTime() - Date.now()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

type RatatoskrStatus = 'idle' | 'checking' | 'passed' | 'failed'

function RatatoskrCheckPanel({
  status,
  result,
}: {
  status: RatatoskrStatus
  result: RatatoskrResult | null
}) {
  if (status === 'idle') return null

  if (status === 'checking') {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-black/10 bg-[#f4f6f9] px-3 py-2.5 mb-3">
        <span className="text-lg shrink-0">🐿</span>
        <p className="text-[11px] text-[#566270]">ラタトスクがチェック中です…</p>
      </div>
    )
  }

  if (status === 'failed' && result) {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-[#F5C2C7] bg-[#FCEBEB] px-3 py-2.5 mb-3">
        <span className="text-lg shrink-0">🐿</span>
        <div>
          <p className="text-[11px] font-medium text-[#A32D2D] mb-1">
            ラタトスクが問題を検出しました
          </p>
          <p className="text-[11px] text-[#791F1F] leading-relaxed">
            「{result.foundWords.join('」「')}」などの表現が含まれています。
            コンプライアンス・誹謗中傷に該当する可能性があります。内容を見直してください。
          </p>
        </div>
      </div>
    )
  }

  if (status === 'passed' && result) {
    return (
      <div className="rounded-xl border border-[#2a9d6f]/25 bg-[#e8f4ec] px-3 py-2.5 mb-3">
        <div className="flex items-start gap-2">
          <span className="text-lg shrink-0">🐿</span>
          <div>
            <p className="text-[11px] font-medium text-[#085041] mb-1">
              ラタトスクがチェックしました
            </p>
            <p className="text-[11px] text-[#0F6E56] leading-relaxed">
              暴力・差別・誹謗中傷・強制的な表現は検出されませんでした。
            </p>
          </div>
        </div>
        {result.warnings.length > 0 && (
          <div className="mt-2 ml-7 rounded-lg border border-[#FAC775]/60 bg-[#FAEEDA] px-2.5 py-2 text-[10px] text-[#854F0B] leading-relaxed">
            「{result.warnings[0]}」という表現は評価者に期待値を押し付ける可能性があります。
            必要に応じて「率直にお伝えいただけると」などに言い換えてください。
          </div>
        )}
      </div>
    )
  }

  return null
}

function ReceivedRequestCard({
  request,
  skillTags,
  isWriting,
  writeForm,
  writeError,
  completing,
  onOpenWrite,
  onCloseWrite,
  onToggleTag,
  onAddCustomTag,
  onRemoveFreeTag,
  onChangeWriteForm,
  onComplete,
  ratatoskrStatus,
  ratatoskrResult,
  complianceConfirmed,
  onRunRatatoskrCheck,
  onComplianceChange,
}: {
  request: EndorseRequest
  skillTags: SkillTag[]
  isWriting: boolean
  writeForm: typeof EMPTY_WRITE_FORM
  writeError: string
  completing: boolean
  onOpenWrite: () => void
  onCloseWrite: () => void
  onToggleTag: (tagId: string) => void
  onAddCustomTag: () => void
  onRemoveFreeTag: (label: string) => void
  onChangeWriteForm: (field: 'public_feedback' | 'private_message' | 'custom_tag', value: string) => void
  onComplete: (e: React.FormEvent) => void
  ratatoskrStatus: RatatoskrStatus
  ratatoskrResult: RatatoskrResult | null
  complianceConfirmed: boolean
  onRunRatatoskrCheck: () => void
  onComplianceChange: (checked: boolean) => void
}) {
  const person = request.requester!
  const writable = canWriteEndorse(request.status)
  const daysLeft = daysUntilDeadline(request.deadline)
  const selectedCount = writeForm.skill_tag_ids.length + writeForm.free_tags.length
  const tagsByCategory = ['SK', 'PH', 'SP'].map((cat) => ({
    cat,
    tags: skillTags.filter((t) => t.category === cat),
  }))

  return (
    <div className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-2.5 mb-2">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[13px] font-medium text-white"
          style={{ backgroundColor: person.avatar_color ?? '#534AB7' }}
        >
          {person.avatar_initial ?? person.name.slice(0, 1)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-medium text-[#15202e]">
            {person.name}さんへのエンドース記入依頼
          </div>
          <div className="text-[11px] text-[#566270] mt-0.5">
            依頼者：{person.name}（{person.org}）/ 活動：{request.activity_name}
          </div>
          {writable && daysLeft !== null && (
            <div className="text-[10px] text-[#93a0ad] mt-1">
              期限まで{daysLeft}日 — 他研究室からの依頼
            </div>
          )}
        </div>
        {writable ? (
          <span className="shrink-0 rounded-full bg-[#EEEDFE] px-2 py-0.5 text-[10px] font-medium text-[#3C3489]">
            他研究室
          </span>
        ) : (
          <StatusBadge status={request.status} />
        )}
      </div>

      {request.message && (
        <p className="text-[11px] text-[#566270] mb-2 whitespace-pre-wrap leading-relaxed">
          {request.message}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3 text-[10px] text-[#93a0ad]">
        <span>期間：{request.activity_period}</span>
        <span>
          依頼日：{format(new Date(request.requested_at), 'yyyy/MM/dd', { locale: ja })}
        </span>
        {request.deadline && (
          <span>
            期限：{format(new Date(request.deadline), 'yyyy/MM/dd', { locale: ja })}
          </span>
        )}
        {request.result_vc_id && <span>VC：{request.result_vc_id}</span>}
      </div>

      {writable && !isWriting && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={onOpenWrite}
            className="flex-1 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-4 py-2.5 text-xs font-medium text-white"
          >
            記入する
          </button>
          <button
            type="button"
            disabled
            title="辞退機能は準備中です"
            className="rounded-[10px] border border-black/10 px-4 py-2.5 text-xs text-[#93a0ad]"
          >
            今回は辞退する
          </button>
        </div>
      )}

      {writable && isWriting && (
        <form onSubmit={onComplete} className="mt-4 border-t border-black/5 pt-4">
          <div className="mb-3">
            <label className="block text-[11px] font-medium text-[#566270] mb-2">
              能力タグ（最大5つ選択 / 専門性は自由記載も可）
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              <span className="rounded-full bg-[#e8f4ec] px-2 py-0.5 text-[10px] text-[#085041]">
                SK 社会人基礎力
              </span>
              <span className="rounded-full bg-[#EEEDFE] px-2 py-0.5 text-[10px] text-[#3C3489]">
                PH PhD・研究能力
              </span>
              <span className="rounded-full bg-[#E6F1FB] px-2 py-0.5 text-[10px] text-[#0C447C]">
                SP 専門性
              </span>
            </div>
            {tagsByCategory.map(({ cat, tags }) =>
              tags.length === 0 ? null : (
                <div key={cat} className="mb-2">
                  <div className="text-[10px] text-[#93a0ad] mb-1">
                    ── {TAG_CATEGORY_LABEL[cat] ?? cat} ──
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {tags.map((tag) => {
                      const selected = writeForm.skill_tag_ids.includes(tag.id)
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => onToggleTag(tag.id)}
                          className={`rounded-full border px-2.5 py-1 text-[10px] transition-colors ${
                            selected
                              ? TAG_BTN_CLASS[cat] ?? 'bg-[#f4f6f9] text-[#566270] border-black/10'
                              : 'border-black/10 text-[#566270] hover:border-[#2a9d6f]/40'
                          }`}
                        >
                          {tag.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            )}
            <div className="mt-2 flex gap-2">
              <input
                value={writeForm.custom_tag}
                onChange={(e) => onChangeWriteForm('custom_tag', e.target.value)}
                placeholder="専門性を自由記載（例：研究発表・プレゼン）"
                className="flex-1 h-8 rounded-lg border border-black/10 px-3 text-[11px]"
              />
              <button
                type="button"
                onClick={onAddCustomTag}
                className="shrink-0 rounded-lg border border-black/10 px-3 text-[11px] text-[#566270]"
              >
                追加
              </button>
            </div>
            {writeForm.free_tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {writeForm.free_tags.map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onRemoveFreeTag(label)}
                    className="rounded-full bg-[#E6F1FB] text-[#0C447C] border border-[#185FA5]/30 px-2.5 py-1 text-[10px]"
                  >
                    {label} ×
                  </button>
                ))}
              </div>
            )}
            <div className="text-[10px] text-[#93a0ad] mt-1">選択中: {selectedCount} / 5</div>
          </div>

          <div className="mb-3">
            <label className="block text-[11px] font-medium text-[#566270] mb-1">
              観測者フィードバック（公開）
            </label>
            <textarea
              required
              value={writeForm.public_feedback}
              onChange={(e) => onChangeWriteForm('public_feedback', e.target.value)}
              rows={4}
              placeholder="研究業際イベントでの発表内容・議論の様子をもとに記入してください"
              className="w-full rounded-lg border border-black/10 px-3 py-2 text-xs resize-none"
            />
          </div>

          <div className="mb-3">
            <label className="block text-[11px] font-medium text-[#566270] mb-1">
              応援メッセージ（本人のみ・非公開）
            </label>
            <textarea
              value={writeForm.private_message}
              onChange={(e) => onChangeWriteForm('private_message', e.target.value)}
              rows={2}
              placeholder="本人への励ましや一言アドバイス"
              className="w-full rounded-lg border border-black/10 px-3 py-2 text-xs resize-none"
            />
          </div>

          {writeError && <p className="mb-3 text-xs text-[#e63950]">{writeError}</p>}

          <p className="mb-2 text-[10px] text-[#93a0ad] leading-relaxed px-1">
            送信前にラタトスクが自動でコンプライアンスチェックを行います。
            問題が検出された場合は送信できません。
          </p>

          <RatatoskrCheckPanel status={ratatoskrStatus} result={ratatoskrResult} />

          {ratatoskrStatus === 'passed' && (
            <label className="flex items-start gap-2 mb-3 rounded-lg border border-black/5 bg-[#f4f6f9]/80 px-3 py-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={complianceConfirmed}
                onChange={(e) => onComplianceChange(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#c5cdd6] text-[#2a9d6f] focus:ring-[#2a9d6f]"
              />
              <span className="text-[11px] text-[#566270] leading-relaxed">
                AIによるコンプライアンスチェックの結果、誹謗中傷・差別・強制的な表現など
                コンプライアンス違反の表現がないことを確認しました
              </span>
            </label>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onRunRatatoskrCheck}
              disabled={ratatoskrStatus === 'checking' || completing}
              className="flex-1 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-4 py-2.5 text-xs font-medium text-white disabled:opacity-60"
            >
              {ratatoskrStatus === 'checking'
                ? 'チェック中...'
                : '🐿 ラタトスクでチェック'}
            </button>
            <button
              type="submit"
              disabled={
                completing ||
                ratatoskrStatus !== 'passed' ||
                !complianceConfirmed
              }
              className="flex-1 rounded-[10px] border border-[#2a9d6f] bg-white px-4 py-2.5 text-xs font-medium text-[#085041] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {completing ? '送信中...' : '記入を完了する（VC発行）'}
            </button>
            <button
              type="button"
              onClick={onCloseWrite}
              className="rounded-[10px] border border-black/10 px-4 py-2 text-xs text-[#566270]"
            >
              戻る
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default function StudentEndorseClient() {
  const [tab, setTab] = useState<'sent' | 'received' | 'done'>('sent')
  const [sentRequests, setSentRequests] = useState<EndorseRequest[]>([])
  const [receivedRequests, setReceivedRequests] = useState<EndorseRequest[]>([])
  const [receivedPending, setReceivedPending] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [contacts, setContacts] = useState<Contact[]>([])
  const [contactsLoading, setContactsLoading] = useState(false)
  const [contactsError, setContactsError] = useState('')
  const [selectedContactKey, setSelectedContactKey] = useState<string | null>(null)
  const [skillTags, setSkillTags] = useState<SkillTag[]>([])
  const [writingRequestId, setWritingRequestId] = useState<string | null>(null)
  const [writeForm, setWriteForm] = useState(EMPTY_WRITE_FORM)
  const [writeError, setWriteError] = useState('')
  const [completing, setCompleting] = useState(false)
  const [ratatoskrStatus, setRatatoskrStatus] = useState<RatatoskrStatus>('idle')
  const [ratatoskrResult, setRatatoskrResult] = useState<RatatoskrResult | null>(null)
  const [complianceConfirmed, setComplianceConfirmed] = useState(false)

  const [form, setForm] = useState(EMPTY_FORM)

  const resetRatatoskr = useCallback(() => {
    setRatatoskrStatus('idle')
    setRatatoskrResult(null)
    setComplianceConfirmed(false)
  }, [])

  const resetForm = useCallback(() => {
    setForm(EMPTY_FORM)
    setSelectedContactKey(null)
    setFormError('')
  }, [])

  const loadContacts = useCallback(async () => {
    setContactsLoading(true)
    setContactsError('')
    try {
      const res = await fetch('/api/people/contacts')
      const json = await res.json()
      if (!res.ok || json.error) {
        setContactsError(json.error ?? '接点一覧の取得に失敗しました')
        setContacts([])
        return
      }
      setContacts(json.data?.contacts ?? [])
    } finally {
      setContactsLoading(false)
    }
  }, [])

  const openForm = () => {
    setShowForm(true)
    resetForm()
    loadContacts()
  }

  const selectContact = (contact: Contact) => {
    setSelectedContactKey(contact.key)
    setFormError('')
    if (contact.is_wallet_holder && contact.holder_id) {
      setForm((f) => ({
        ...f,
        endorser_id: contact.holder_id!,
        endorser_name: '',
        endorser_org: '',
      }))
    } else {
      setForm((f) => ({
        ...f,
        endorser_id: '',
        endorser_name: contact.name,
        endorser_org: contact.org === '—' ? '' : contact.org,
      }))
    }
  }

  const handleManualChange = (field: 'endorser_name' | 'endorser_org', value: string) => {
    setSelectedContactKey(null)
    setForm((f) => ({
      ...f,
      endorser_id: '',
      [field]: value,
    }))
  }

  const loadRequests = useCallback(async () => {
    setLoading(true)
    try {
      const [sentRes, receivedRes] = await Promise.all([
        fetch('/api/endorse/requests?type=sent'),
        fetch('/api/endorse/requests?type=received'),
      ])
      const sentJson = await sentRes.json()
      const receivedJson = await receivedRes.json()
      if (sentJson.data) setSentRequests(sentJson.data.requests ?? [])
      if (receivedJson.data) {
        setReceivedRequests(receivedJson.data.requests ?? [])
        setReceivedPending(receivedJson.data.pending_count ?? 0)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRequests()
  }, [loadRequests])

  const loadSkillTags = useCallback(async () => {
    if (skillTags.length > 0) return
    const res = await fetch('/api/skill-tags')
    const json = await res.json()
    if (json.data?.tags) setSkillTags(json.data.tags)
  }, [skillTags.length])

  const receivedActive = useMemo(
    () => receivedRequests.filter((r) => canWriteEndorse(r.status)),
    [receivedRequests]
  )
  const receivedDone = useMemo(
    () => receivedRequests.filter((r) => !canWriteEndorse(r.status)),
    [receivedRequests]
  )
  const firstActiveRequestId = receivedActive[0]?.id

  useEffect(() => {
    if (tab !== 'received' || loading || !firstActiveRequestId) return
    if (!writingRequestId) {
      setWritingRequestId(firstActiveRequestId)
      setWriteForm(EMPTY_WRITE_FORM)
      setWriteError('')
      resetRatatoskr()
      loadSkillTags()
    }
  }, [tab, loading, firstActiveRequestId, writingRequestId, loadSkillTags, resetRatatoskr])

  useEffect(() => {
    if (tab !== 'received') {
      setWritingRequestId(null)
    }
  }, [tab])

  const openWriteForm = (requestId: string) => {
    setWritingRequestId(requestId)
    setWriteForm(EMPTY_WRITE_FORM)
    setWriteError('')
    resetRatatoskr()
    loadSkillTags()
  }

  const switchToReceived = () => {
    setTab('received')
    loadSkillTags()
  }

  const closeWriteForm = () => {
    setWritingRequestId(null)
    setWriteForm(EMPTY_WRITE_FORM)
    setWriteError('')
    resetRatatoskr()
  }

  const changeWriteFormField = (
    field: 'public_feedback' | 'private_message' | 'custom_tag',
    value: string
  ) => {
    setWriteForm((f) => ({ ...f, [field]: value }))
    if (field === 'public_feedback' || field === 'private_message') {
      resetRatatoskr()
    }
  }

  const runRatatoskrCheck = async () => {
    setWriteError('')
    setRatatoskrStatus('checking')
    setComplianceConfirmed(false)
    setRatatoskrResult(null)
    await sleep(1600)
    const result = checkRatatoskr(
      writeForm.public_feedback.trim(),
      writeForm.private_message.trim()
    )
    setRatatoskrResult(result)
    setRatatoskrStatus(result.passed ? 'passed' : 'failed')
  }

  const toggleWriteTag = (tagId: string) => {
    setWriteForm((f) => {
      const has = f.skill_tag_ids.includes(tagId)
      if (has) {
        return { ...f, skill_tag_ids: f.skill_tag_ids.filter((id) => id !== tagId) }
      }
      if (f.skill_tag_ids.length + f.free_tags.length >= 5) return f
      return { ...f, skill_tag_ids: [...f.skill_tag_ids, tagId] }
    })
  }

  const addCustomTag = () => {
    const label = writeForm.custom_tag.trim()
    if (!label) return
    setWriteForm((f) => {
      if (f.free_tags.includes(label)) return { ...f, custom_tag: '' }
      if (f.skill_tag_ids.length + f.free_tags.length >= 5) return f
      return { ...f, free_tags: [...f.free_tags, label], custom_tag: '' }
    })
  }

  const handleComplete = async (e: React.FormEvent, requestId: string) => {
    e.preventDefault()
    if (ratatoskrStatus !== 'passed' || !complianceConfirmed) {
      setWriteError('ラタトスクでのチェックと確認チェックを完了してください')
      return
    }

    setCompleting(true)
    setWriteError('')

    const res = await fetch(`/api/endorse/requests/${requestId}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        skill_tag_ids: writeForm.skill_tag_ids,
        free_tags: writeForm.free_tags,
        public_feedback: writeForm.public_feedback.trim(),
        private_message: writeForm.private_message.trim(),
        is_public: true,
      }),
    })
    const json = await res.json()

    if (!res.ok || json.error) {
      setWriteError(json.error ?? '記入の完了に失敗しました')
      setCompleting(false)
      return
    }

    closeWriteForm()
    setCompleting(false)
    await loadRequests()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setFormError('')

    if (!form.endorser_id && !form.endorser_name.trim()) {
      setFormError('依頼先を選ぶか、非保有者の場合は名前を入力してください')
      setSubmitting(false)
      return
    }

    const payload = {
      endorser_id: form.endorser_id.trim() || null,
      endorser_name: form.endorser_name.trim() || null,
      endorser_org: form.endorser_org.trim() || null,
      activity_name: form.activity_name.trim(),
      activity_period: form.activity_period.trim(),
      message: form.message.trim(),
      deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
    }

    const res = await fetch('/api/endorse/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const json = await res.json()

    if (!res.ok || json.error) {
      setFormError(json.error ?? '送信に失敗しました')
      setSubmitting(false)
      return
    }

    setShowForm(false)
    resetForm()
    setSubmitting(false)
    await loadRequests()
    setTab('sent')
  }

  const currentList =
    tab === 'sent'
      ? sentRequests
      : tab === 'received'
        ? receivedActive
        : receivedDone

  return (
    <div>
      <div className="flex border-b border-black/10 mb-4 gap-0.5">
        <button
          type="button"
          onClick={() => setTab('sent')}
          className={`px-4 py-2 text-xs font-medium border-b-2 -mb-px transition-colors ${
            tab === 'sent'
              ? 'border-[#2a9d6f] text-[#2a9d6f] font-bold'
              : 'border-transparent text-[#566270] hover:text-[#15202e]'
          }`}
        >
          依頼する
        </button>
        <button
          type="button"
          onClick={switchToReceived}
          className={`px-4 py-2 text-xs font-medium border-b-2 -mb-px transition-colors flex items-center gap-1.5 ${
            tab === 'received'
              ? 'border-[#2a9d6f] text-[#2a9d6f] font-bold'
              : 'border-transparent text-[#566270] hover:text-[#15202e]'
          }`}
        >
          記入する（受信）
          {receivedPending > 0 && (
            <span className="rounded-full bg-[#e63950] px-1.5 py-px text-[9px] font-bold text-white">
              {receivedPending}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab('done')}
          className={`px-4 py-2 text-xs font-medium border-b-2 -mb-px transition-colors ${
            tab === 'done'
              ? 'border-[#2a9d6f] text-[#2a9d6f] font-bold'
              : 'border-transparent text-[#566270] hover:text-[#15202e]'
          }`}
        >
          完了済み
        </button>
      </div>

      {tab === 'sent' && (
        <div className="mb-4">
          <button
            type="button"
            onClick={() => (showForm ? (setShowForm(false), resetForm()) : openForm())}
            className="inline-flex items-center gap-2 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-4 py-2 text-xs font-medium text-white shadow-sm hover:opacity-90"
          >
            <i className="ti ti-plus text-sm" aria-hidden="true" />
            新規依頼
          </button>
        </div>
      )}

      {showForm && tab === 'sent' && (
        <form
          onSubmit={handleSubmit}
          className="mb-4 rounded-2xl border border-black/5 bg-white p-4 shadow-sm"
        >
          <h3 className="text-sm font-medium text-[#15202e] mb-3">エンドースメントを依頼する</h3>
          <div className="mb-3 rounded-lg border border-[#FAC775] bg-[#FAEEDA] px-3 py-2 text-[11px] text-[#854F0B] leading-relaxed">
            依頼はあくまでお願いです。よい評価を強制するものではありません。
          </div>

          <div className="grid gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#566270] mb-2">
                依頼先を選ぶ
              </label>
              {contactsLoading ? (
                <div className="py-6 text-center text-xs text-[#93a0ad]">
                  接点のある方を読み込み中...
                </div>
              ) : contactsError ? (
                <div className="rounded-lg border border-[#F5C2C7] bg-[#FCEBEB] px-3 py-2 text-[11px] text-[#633806]">
                  {contactsError}
                </div>
              ) : contacts.length === 0 ? (
                <div className="rounded-lg bg-[#f4f6f9] px-3 py-4 text-center text-[11px] text-[#566270]">
                  接点のある依頼先が見つかりませんでした
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {contacts.map((contact) => (
                    <ContactCard
                      key={contact.key}
                      contact={contact}
                      selected={selectedContactKey === contact.key}
                      onSelect={() => selectContact(contact)}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-black/5 bg-[#f4f6f9]/60 px-3 py-2.5">
              <div className="text-[10px] font-medium text-[#566270] mb-2">
                依頼先名（非保有者の場合）
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-[#93a0ad] mb-1">氏名</label>
                  <input
                    value={form.endorser_name}
                    onChange={(e) => handleManualChange('endorser_name', e.target.value)}
                    placeholder="ウォレット未保有の接点相手"
                    disabled={!!form.endorser_id}
                    className="w-full h-9 rounded-lg border border-black/10 px-3 text-xs disabled:bg-white/60 disabled:text-[#93a0ad]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#93a0ad] mb-1">所属</label>
                  <input
                    value={form.endorser_org}
                    onChange={(e) => handleManualChange('endorser_org', e.target.value)}
                    placeholder="例：B大学 工学部"
                    disabled={!!form.endorser_id}
                    className="w-full h-9 rounded-lg border border-black/10 px-3 text-xs disabled:bg-white/60 disabled:text-[#93a0ad]"
                  />
                </div>
              </div>
              <p className="mt-2 text-[10px] text-[#93a0ad] leading-relaxed">
                ウォレット保有者は上の一覧から選択してください。非保有者のみ手入力できます（接点のある方に限ります）。
              </p>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#566270] mb-1">
                評価対象の活動 *
              </label>
              <input
                required
                value={form.activity_name}
                onChange={(e) => setForm({ ...form, activity_name: e.target.value })}
                className="w-full h-9 rounded-lg border border-black/10 px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#566270] mb-1">
                活動期間 *
              </label>
              <input
                required
                value={form.activity_period}
                onChange={(e) => setForm({ ...form, activity_period: e.target.value })}
                placeholder="例：2024年8月〜10月"
                className="w-full h-9 rounded-lg border border-black/10 px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#566270] mb-1">
                メッセージ
              </label>
              <textarea
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                rows={3}
                className="w-full rounded-lg border border-black/10 px-3 py-2 text-xs resize-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#566270] mb-1">
                期限（任意）
              </label>
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="h-9 rounded-lg border border-black/10 px-3 text-xs"
              />
            </div>
          </div>

          {formError && (
            <p className="mt-3 text-xs text-[#e63950]">{formError}</p>
          )}

          <div className="flex gap-2 mt-4">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-4 py-2 text-xs font-medium text-white disabled:opacity-60"
            >
              {submitting ? '送信中...' : '依頼を送信する'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false)
                resetForm()
              }}
              className="rounded-[10px] border border-black/10 px-4 py-2 text-xs text-[#566270]"
            >
              キャンセル
            </button>
          </div>
        </form>
      )}

      {tab === 'received' && (
        <p className="mb-4 rounded-lg bg-[#f4f6f9] px-3 py-2 text-[11px] text-[#566270] leading-relaxed">
          あなたへのエンドース記入依頼が届いています。内容を確認し、フィードバックを記入してください。
        </p>
      )}

      {tab === 'done' && (
        <p className="mb-4 rounded-lg bg-[#f4f6f9] px-3 py-2 text-[11px] text-[#566270] leading-relaxed">
          記入が完了した依頼の一覧です。発行された VC ID を確認できます。
        </p>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[#93a0ad]">読み込み中...</div>
      ) : currentList.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#93a0ad]">
          {tab === 'sent'
            ? '送った依頼はありません'
            : tab === 'received'
              ? '記入待ちの依頼はありません'
              : '完了した依頼はありません'}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {currentList.map((request) => {
            if (tab === 'received') {
              return (
                <ReceivedRequestCard
                  key={request.id}
                  request={request}
                  skillTags={skillTags}
                  isWriting={writingRequestId === request.id}
                  writeForm={writeForm}
                  writeError={writeError}
                  completing={completing}
                  onOpenWrite={() => openWriteForm(request.id)}
                  onCloseWrite={closeWriteForm}
                  onToggleTag={toggleWriteTag}
                  onAddCustomTag={addCustomTag}
                  onRemoveFreeTag={(label) =>
                    setWriteForm((f) => ({
                      ...f,
                      free_tags: f.free_tags.filter((t) => t !== label),
                    }))
                  }
                  onChangeWriteForm={changeWriteFormField}
                  onComplete={(e) => handleComplete(e, request.id)}
                  ratatoskrStatus={ratatoskrStatus}
                  ratatoskrResult={ratatoskrResult}
                  complianceConfirmed={complianceConfirmed}
                  onRunRatatoskrCheck={runRatatoskrCheck}
                  onComplianceChange={setComplianceConfirmed}
                />
              )
            }

            if (tab === 'done') {
              return (
                <ReceivedRequestCard
                  key={request.id}
                  request={request}
                  skillTags={[]}
                  isWriting={false}
                  writeForm={EMPTY_WRITE_FORM}
                  writeError=""
                  completing={false}
                  onOpenWrite={() => {}}
                  onCloseWrite={() => {}}
                  onToggleTag={() => {}}
                  onAddCustomTag={() => {}}
                  onRemoveFreeTag={() => {}}
                  onChangeWriteForm={() => {}}
                  onComplete={(e) => e.preventDefault()}
                  ratatoskrStatus="idle"
                  ratatoskrResult={null}
                  complianceConfirmed={false}
                  onRunRatatoskrCheck={() => {}}
                  onComplianceChange={() => {}}
                />
              )
            }

            const person = request.endorser!
            return (
              <RequestCard
                key={request.id}
                person={person}
                personLabel="依頼先"
                request={request}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
