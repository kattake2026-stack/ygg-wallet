'use client'

import { formatDistanceToNow } from 'date-fns'
import { ja } from 'date-fns/locale'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import DisclosureRequestsPanel, {
  usePendingDisclosureCount,
} from '@/components/student/DisclosureRequestsPanel'
import { disclosureItemLabel } from '@/lib/share/disclosure-items'

type ShareConfig = {
  id: string
  audience_preset: string | null
  share_token: string
  share_url: string | null
  allowed_items: string[]
  view_count: number
}

type AccessLog = {
  id: string
  share_token: string
  accessed_at: string
  verifier_org: string | null
  items_viewed: string[] | null
}

type TabId = 'own' | 'req' | 'log'

const AUDIENCE_OPTIONS = [
  { id: 'public', label: '🌐 すべて（汎用）' },
  { id: 'company', label: '🏢 企業採用担当' },
  { id: 'academia', label: '🎓 アカデミア・研究者' },
  { id: 'alumni', label: '🌳 アルムナイ・先輩' },
  { id: 'custom', label: '✏️ カスタム' },
] as const

const AUDIENCE_PRESETS: Record<string, string[]> = {
  public: ['vc_list', 'skill_tags', 'phd_score', 'career_record', 'endorsements'],
  company: ['vc_list', 'skill_tags', 'phd_score', 'career_record'],
  academia: ['vc_list', 'skill_tags', 'phd_score', 'endorsements'],
  alumni: ['vc_list', 'endorsements'],
}

const AUDIENCE_NOTES: Record<string, string> = {
  public: '汎用向け：学歴・スキル・PhDスコア・キャリア実績を標準開示します。',
  company: '企業採用向け：エンドース詳細は非公開、実績・スコア中心の構成です。',
  academia: '研究者向け：論文・研究実績・エンドースを中心に開示します。',
  alumni: '先輩・メンター向け：学歴とエンドースを中心に開示します。',
}

const SHARE_TOGGLES = [
  { key: 'vc_list', label: '学歴・在籍証明', desc: '博士後期課程在籍・修士学位' },
  { key: 'skill_tags', label: '研究プロフィール', desc: '論文・業績・博士論文テーマ' },
  { key: 'endorsements', label: 'エンドースメント詳細', desc: '' },
  { key: 'career_record', label: 'インターン・PBL評価', desc: '' },
  { key: 'phd_score', label: 'PhDスコア・DP達成度', desc: '' },
] as const

function ToggleSwitch({
  on,
  disabled,
  onChange,
}: {
  on: boolean
  disabled?: boolean
  onChange?: () => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
        disabled ? 'cursor-not-allowed opacity-35' : 'cursor-pointer'
      } ${on ? 'bg-[#2a9d6f]' : 'bg-[#c5cdd6]'}`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          on ? 'translate-x-[22px]' : 'translate-x-0.5'
        }`}
      />
    </button>
  )
}

function itemViewedLabel(key: string): string {
  if (key === 'vc_list') return '学歴・VC一覧'
  if (key === 'endorsements') return 'エンドース'
  if (key === 'skill_tags') return 'スキルタグ'
  if (key === 'phd_score') return 'PhDスコア'
  if (key === 'career_record') return 'キャリア記録'
  return disclosureItemLabel(key)
}

export default function StudentShareClient() {
  const searchParams = useSearchParams()
  const initialTab = (searchParams.get('tab') as TabId) || 'own'
  const [tab, setTab] = useState<TabId>(
    ['own', 'req', 'log'].includes(initialTab) ? initialTab : 'own'
  )
  const pendingCount = usePendingDisclosureCount()

  const [configs, setConfigs] = useState<ShareConfig[]>([])
  const [configLoading, setConfigLoading] = useState(true)
  const [audience, setAudience] = useState('public')
  const [allowedItems, setAllowedItems] = useState<string[]>([])
  const [shareTargets, setShareTargets] = useState<string[]>(['株式会社GHI 採用担当'])
  const [targetInput, setTargetInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)

  const [logs, setLogs] = useState<AccessLog[]>([])
  const [logsLoading, setLogsLoading] = useState(false)

  const primaryConfig = configs[0] ?? null
  const shareLink =
    primaryConfig?.share_url ??
    (primaryConfig?.share_token
      ? `yggwallet.jp/share/${primaryConfig.share_token}`
      : 'yggwallet.jp/share/…')

  const fetchConfig = useCallback(async () => {
    setConfigLoading(true)
    try {
      const res = await fetch('/api/share/config')
      const json = await res.json()
      if (json.data?.configs?.length) {
        setConfigs(json.data.configs)
        const primary = json.data.configs[0] as ShareConfig
        setAudience(primary.audience_preset ?? 'public')
        setAllowedItems(primary.allowed_items ?? [])
      }
    } finally {
      setConfigLoading(false)
    }
  }, [])

  const fetchLogs = useCallback(async () => {
    setLogsLoading(true)
    try {
      const res = await fetch('/api/share/access-logs')
      const json = await res.json()
      if (json.data?.logs) setLogs(json.data.logs)
    } finally {
      setLogsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchConfig()
  }, [fetchConfig])

  useEffect(() => {
    if (tab === 'log') fetchLogs()
  }, [tab, fetchLogs])

  const audienceNote = AUDIENCE_NOTES[audience]

  const applyAudience = (audId: string) => {
    setAudience(audId)
    if (audId !== 'custom' && AUDIENCE_PRESETS[audId]) {
      setAllowedItems(AUDIENCE_PRESETS[audId])
      persistConfig(AUDIENCE_PRESETS[audId], audId)
    }
  }

  const toggleAllowedItem = (key: string) => {
    setAudience('custom')
    const next = allowedItems.includes(key)
      ? allowedItems.filter((k) => k !== key)
      : [...allowedItems, key]
    setAllowedItems(next)
    persistConfig(next, 'custom')
  }

  const persistConfig = async (items: string[], aud: string) => {
    if (!primaryConfig || items.length === 0) return
    setSaving(true)
    try {
      await fetch('/api/share/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          config_id: primaryConfig.id,
          allowed_items: items,
          audience_preset: aud,
        }),
      })
    } finally {
      setSaving(false)
    }
  }

  const addShareTarget = () => {
    const value = targetInput.trim()
    if (!value || shareTargets.includes(value)) return
    setShareTargets((prev) => [...prev, value])
    setTargetInput('')
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* ignore */
    }
  }

  const tabs = useMemo(
    () =>
      [
        { id: 'own' as const, label: '自分から共有' },
        { id: 'req' as const, label: '検証依頼への対応', badge: pendingCount },
        { id: 'log' as const, label: '閲覧ログ' },
      ] as const,
    [pendingCount]
  )

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex gap-1 border-b border-black/10">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`relative px-4 py-2.5 text-xs font-medium transition-colors ${
              tab === t.id
                ? 'border-b-2 border-[#2a9d6f] text-[#15202e] font-bold'
                : 'text-[#566270] hover:text-[#15202e]'
            }`}
          >
            {t.label}
            {'badge' in t && t.badge > 0 && (
              <span className="ml-1.5 rounded-full bg-gradient-to-r from-[#ff7a9c] to-[#e63950] px-1.5 py-px text-[9px] font-bold text-white">
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === 'own' && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm">
            <div className="mb-1 text-[13px] font-bold text-[#15202e]">公開対象者を選ぶ</div>
            <p className="mb-3 text-[11px] text-[#566270]">
              対象者を選ぶと、その属性向けのデフォルト設定が適用されます
            </p>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {AUDIENCE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => applyAudience(opt.id)}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition-all ${
                    audience === opt.id
                      ? 'bg-[#2a9d6f] text-white shadow-sm'
                      : 'border border-black/10 bg-white text-[#566270] hover:border-black/15'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {audienceNote && audience !== 'custom' && (
              <div className="mb-4 rounded-lg bg-[#E6F1FB] px-3 py-2 text-[11px] text-[#0C447C]">
                {audienceNote}
              </div>
            )}

            <div className="mb-1 text-xs font-bold text-[#15202e]">開示する情報を選ぶ</div>
            <p className="mb-3 text-[11px] text-[#566270]">
              すべての共有はあなたの許可が必要です
              {saving && (
                <span className="ml-2 text-[#2a9d6f]">保存中...</span>
              )}
            </p>

            {configLoading ? (
              <div className="py-6 text-center text-xs text-[#93a0ad]">読み込み中...</div>
            ) : (
              <div className="divide-y divide-black/5">
                {SHARE_TOGGLES.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div>
                      <div className="text-xs font-medium text-[#15202e]">{item.label}</div>
                      {item.desc && (
                        <div className="text-[10px] text-[#566270]">{item.desc}</div>
                      )}
                    </div>
                    <ToggleSwitch
                      on={allowedItems.includes(item.key)}
                      onChange={() => toggleAllowedItem(item.key)}
                    />
                  </div>
                ))}
                <div className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <div className="text-xs font-medium text-[#15202e]">応援メッセージ</div>
                    <div className="text-[10px] text-[#e63950]">🔒 常に非公開 — 変更不可</div>
                  </div>
                  <ToggleSwitch on={false} disabled />
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm">
            <div className="mb-2.5 text-[13px] font-bold text-[#15202e]">
              特定の相手に共有する（個別指定）
            </div>
            <div className="mb-2.5 flex gap-2">
              <input
                type="text"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addShareTarget()}
                placeholder="相手の名前・企業名・メールアドレスを入力"
                className="h-9 flex-1 rounded-lg border border-black/10 px-3 text-xs text-[#15202e] outline-none focus:border-[#2a9d6f]"
              />
              <button
                type="button"
                onClick={addShareTarget}
                className="shrink-0 rounded-lg bg-gradient-to-r from-[#2a9d6f] to-[#1f6fb2] px-4 text-xs font-bold text-white"
              >
                追加
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {shareTargets.map((target) => (
                <span
                  key={target}
                  className="inline-flex items-center gap-1 rounded-full bg-[#f4f6f9] px-2.5 py-1 text-[10px] text-[#566270]"
                >
                  {target}
                  <button
                    type="button"
                    onClick={() =>
                      setShareTargets((prev) => prev.filter((t) => t !== target))
                    }
                    className="opacity-60 hover:opacity-100"
                    aria-label={`${target}を削除`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm">
            <div className="mb-2.5 text-[13px] font-bold text-[#15202e]">共有リンクを生成する</div>
            <div className="mb-2.5 grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] text-[#566270]">有効期限</label>
                <select className="h-9 w-full rounded-lg border border-black/10 px-2 text-xs text-[#15202e]">
                  <option>期限なし</option>
                  <option>7日間</option>
                  <option>30日間</option>
                  <option>1回限り</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#566270]">アクセス制限</label>
                <select className="h-9 w-full rounded-lg border border-black/10 px-2 text-xs text-[#15202e]">
                  <option>誰でも閲覧可（URLを知っている人）</option>
                  <option>指定した相手のみ</option>
                  <option>パスワード保護</option>
                </select>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-[#f4f6f9] px-3 py-2.5">
              <span className="flex-1 truncate font-mono text-[11px] text-[#566270]">
                {shareLink}
              </span>
              <button
                type="button"
                onClick={copyLink}
                className="shrink-0 rounded-lg border border-black/10 bg-white px-3 py-1.5 text-[11px] font-medium text-[#566270] hover:bg-[#f4f6f9]"
              >
                {copied ? 'コピー済' : 'コピー'}
              </button>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-[#93a0ad]">
              このリンクを開いた相手には、上記で選択した情報のみ表示されます。閲覧ログはあなたのウォレットに記録されます。
              {primaryConfig && (
                <span className="ml-1">（閲覧 {primaryConfig.view_count} 回）</span>
              )}
            </p>
          </div>
        </div>
      )}

      {tab === 'req' && <DisclosureRequestsPanel />}

      {tab === 'log' && (
        <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm">
          <div className="mb-3 text-xs font-bold text-[#15202e]">閲覧・検証ログ</div>
          {logsLoading ? (
            <div className="py-10 text-center text-xs text-[#93a0ad]">読み込み中...</div>
          ) : logs.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#93a0ad]">
              閲覧ログはまだありません
            </div>
          ) : (
            <div className="space-y-0 divide-y divide-black/5">
              {logs.map((log) => {
                const items = (log.items_viewed ?? []).map(itemViewedLabel).join('・')
                const org = log.verifier_org ?? '匿名の閲覧者'
                return (
                  <div key={log.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#2a9d6f]" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-[#15202e]">
                        {org} — 共有リンクから閲覧
                      </div>
                      {items && (
                        <div className="mt-0.5 text-[10px] text-[#566270]">
                          開示項目：{items}
                        </div>
                      )}
                    </div>
                    <time className="shrink-0 text-[10px] text-[#93a0ad]">
                      {formatDistanceToNow(new Date(log.accessed_at), {
                        addSuffix: true,
                        locale: ja,
                      })}
                    </time>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
