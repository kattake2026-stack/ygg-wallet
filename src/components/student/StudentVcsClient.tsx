'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import CountUp from '@/components/student/delight/CountUp'
import { shouldShowAlumniVc } from '@/lib/vc/utils'
import { useStudentDelight } from '@/components/student/delight/StudentDelightProvider'

type VcItem = {
  id: string
  vc_type: string
  category: string
  title: string
  issuer_name: string
  issuer_dept: string | null
  issued_at_label: string
  status: string
  e_sealed: boolean
  verified: boolean
  self_claimed: boolean
  skill_tags: { id: string; label: string; category: string }[]
  free_tags: { label: string; input_by: string }[]
  data?: Record<string, unknown>
}

const CATEGORIES = [
  { id: 'all', label: 'すべて' },
  { id: '学歴', label: '学歴' },
  { id: '研究・論文', label: '研究・論文' },
  { id: 'インターン・実績', label: 'インターン・実績' },
  { id: 'エンドースメント', label: 'エンドースメント' },
  { id: 'オープンバッジ', label: 'オープンバッジ' },
] as const

const BADGE_SERVICES = [
  { id: 'badgr', name: 'Badgr', sub: '連携済み', connected: true, icon: 'ti-award' },
  { id: 'credly', name: 'Credly', sub: '連携する', connected: false, icon: 'ti-award' },
  { id: 'gakunin', name: '学認バッジ', sub: '連携する', connected: false, icon: 'ti-school' },
] as const

const BADGE_ICONS = ['ti-brain', 'ti-code', 'ti-users', 'ti-crown'] as const

const ICON_BY_TYPE: Record<string, { bg: string; color: string; icon: string }> = {
  enrollment: { bg: '#E6F1FB', color: '#185FA5', icon: 'ti-school' },
  degree: { bg: '#E6F1FB', color: '#185FA5', icon: 'ti-school' },
  graduation: { bg: '#e8f4ec', color: '#2a9d6f', icon: 'ti-school' },
  internship: { bg: '#EEEDFE', color: '#534AB7', icon: 'ti-briefcase' },
  endorsement: { bg: '#FAEEDA', color: '#BA7517', icon: 'ti-star' },
  badge: { bg: '#EEEDFE', color: '#534AB7', icon: 'ti-award' },
}

function vcIcon(vcType: string) {
  return ICON_BY_TYPE[vcType] ?? { bg: '#f4f6f9', color: '#566270', icon: 'ti-certificate' }
}

function StatusBadge({ status, selfClaimed }: { status: string; selfClaimed: boolean }) {
  if (selfClaimed) {
    return (
      <span className="rounded-full bg-[#FAEEDA] px-2 py-0.5 text-[10px] font-semibold text-[#633806]">
        申告
      </span>
    )
  }
  if (status === 'valid') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f4ec] px-2 py-0.5 text-[10px] font-semibold text-[#085041]">
        <i className="ti ti-check text-[11px]" aria-hidden="true" />
        有効
      </span>
    )
  }
  if (status === 'pending') {
    return (
      <span className="rounded-full bg-[#EEEDFE] px-2 py-0.5 text-[10px] font-semibold text-[#3C3489]">
        発行待ち
      </span>
    )
  }
  if (status === 'expired' || status === 'revoked') {
    return (
      <span className="rounded-full bg-[#f4f6f9] px-2 py-0.5 text-[10px] font-semibold text-[#566270]">
        {status === 'revoked' ? '失効済み' : '期限切れ'}
      </span>
    )
  }
  return (
    <span className="rounded-full bg-[#f4f6f9] px-2 py-0.5 text-[10px] font-semibold text-[#566270]">
      {status}
    </span>
  )
}

function VcCard({ vc }: { vc: VcItem }) {
  const icon = vcIcon(vc.vc_type)
  return (
    <div className="flex gap-3 rounded-2xl border border-black/5 bg-white p-3.5 shadow-sm cursor-default">
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: icon.bg, color: icon.color }}
      >
        <i className={`ti ${icon.icon} text-xl`} aria-hidden="true" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-medium text-[#15202e]">{vc.title}</div>
        <div className="text-[11px] text-[#566270] mt-0.5">
          発行：{vc.issuer_name}
          {vc.issued_at_label ? ` — ${vc.issued_at_label}発行` : ''}
        </div>
        {(vc.skill_tags.length > 0 || vc.free_tags.length > 0) && (
          <div className="flex flex-wrap gap-1 mt-2">
            {vc.skill_tags.map((tag) => (
              <span
                key={tag.id}
                className="rounded-full border border-black/10 bg-[#f4f6f9] px-1.5 py-0.5 text-[10px] text-[#566270]"
              >
                {tag.label}
              </span>
            ))}
            {vc.free_tags.map((tag) => (
              <span
                key={tag.label}
                className="rounded-full border border-black/10 bg-[#f4f6f9] px-1.5 py-0.5 text-[10px] text-[#566270]"
              >
                {tag.label}
              </span>
            ))}
          </div>
        )}
        <div className="flex items-center justify-between mt-2.5">
          <StatusBadge status={vc.status} selfClaimed={vc.self_claimed} />
          {vc.e_sealed && (
            <span className="text-[10px] text-[#566270]">e-Seal 付き</span>
          )}
        </div>
      </div>
    </div>
  )
}

function BadgeCard({ vc, index }: { vc: VcItem; index: number }) {
  const iconClass = BADGE_ICONS[index % BADGE_ICONS.length]
  const data = vc.data ?? {}
  const issuer =
    typeof data.issuer_name === 'string'
      ? data.issuer_name
      : typeof data.partner_org === 'string'
        ? `${vc.issuer_name} / ${data.partner_org}`
        : vc.issuer_name

  return (
    <div className="rounded-xl border border-black/5 bg-white p-3 shadow-sm">
      <div
        className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg"
        style={{ backgroundColor: '#EEEDFE', color: '#534AB7' }}
      >
        <i className={`ti ${iconClass} text-xl`} aria-hidden="true" />
      </div>
      <div className="text-[11px] font-medium text-[#15202e]">{vc.title}</div>
      <div className="mt-0.5 text-[10px] text-[#566270]">{issuer}</div>
      <div className="mt-2">
        <StatusBadge status={vc.status} selfClaimed={vc.self_claimed} />
      </div>
    </div>
  )
}

export default function StudentVcsPage({
  holderId,
  variant = 'student',
  gakuNinDisabled = false,
}: {
  holderId: string
  variant?: 'student' | 'alumni'
  gakuNinDisabled?: boolean
}) {
  const { showToast } = useStudentDelight()
  const [category, setCategory] = useState('all')
  const [vcs, setVcs] = useState<VcItem[]>([])
  const [allValidVcs, setAllValidVcs] = useState<VcItem[]>([])
  const [expiredVcs, setExpiredVcs] = useState<VcItem[]>([])
  const [loading, setLoading] = useState(true)
  const [shareLinkCount, setShareLinkCount] = useState(0)
  const [importUrl, setImportUrl] = useState('')
  const [expiredOpen, setExpiredOpen] = useState(false)

  const loadVcs = useCallback(async (cat: string) => {
    setLoading(true)
    try {
      const allRes = await fetch(
        `/api/wallet/${holderId}/vcs?${new URLSearchParams({
          status: 'valid',
        })}`
      )
      const allJson = await allRes.json()
      const allFetched: VcItem[] = allJson.data?.vcs ?? []
      const allValid =
        variant === 'alumni'
          ? allFetched.filter((v) => shouldShowAlumniVc(v))
          : allFetched.filter((v) => v.status === 'valid')
      setAllValidVcs(allValid)

      let filtered = allValid
      if (cat !== 'all' && cat !== 'オープンバッジ') {
        filtered = allValid.filter((v) => v.category === cat)
      } else if (cat === 'オープンバッジ') {
        filtered = allValid.filter((v) => v.vc_type === 'badge')
      }
      setVcs(filtered)

      const expiredRes = await fetch(
        `/api/wallet/${holderId}/vcs?${new URLSearchParams({ status: 'expired' })}`
      )
      if (expiredRes.ok) {
        const expiredJson = await expiredRes.json()
        if (expiredJson.data?.vcs) setExpiredVcs(expiredJson.data.vcs)
      }
    } finally {
      setLoading(false)
    }
  }, [holderId, variant])

  useEffect(() => {
    loadVcs(category)
  }, [category, loadVcs])

  useEffect(() => {
    fetch('/api/share/config')
      .then((r) => r.json())
      .then((json) => {
        setShareLinkCount(json.data?.configs?.length ?? 0)
      })
      .catch(() => {})
  }, [])

  const badgeCount = useMemo(
    () => allValidVcs.filter((v) => v.vc_type === 'badge').length,
    [allValidVcs]
  )
  const validVcCount = allValidVcs.length

  const badgeVcs = useMemo(
    () => vcs.filter((v) => v.vc_type === 'badge'),
    [vcs]
  )
  const nonBadgeVcs = useMemo(
    () => vcs.filter((v) => v.vc_type !== 'badge'),
    [vcs]
  )

  const showVcList = category !== 'オープンバッジ'
  const showBadgeSection = category === 'all' || category === 'オープンバッジ'

  const handleServiceConnect = (name: string, connected: boolean) => {
    if (connected) {
      showToast(`${name} と連携済み`, 'バッジの同期は準備中です', 'info')
    } else {
      showToast(`${name} 連携`, 'OAuth連携は準備中です', 'info')
    }
  }

  const handleImport = () => {
    if (!importUrl.trim()) {
      showToast('URLを入力してください', undefined, 'err')
      return
    }
    showToast('インポート', 'Open Badge の手動インポートは準備中です', 'info')
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-2.5 mb-3.5">
        <div className="rounded-[10px] border border-black/5 bg-white p-3.5 shadow-sm">
          <CountUp value={validVcCount} className="text-[22px] font-bold text-[#15202e]" />
          <div className="text-[10px] font-medium text-[#566270] mt-0.5">有効なVC</div>
        </div>
        <div className="rounded-[10px] border border-black/5 bg-white p-3.5 shadow-sm">
          <CountUp value={badgeCount} className="text-[22px] font-bold text-[#15202e]" />
          <div className="text-[10px] font-medium text-[#566270] mt-0.5">オープンバッジ</div>
        </div>
        <div className="rounded-[10px] border border-black/5 bg-white p-3.5 shadow-sm">
          <CountUp value={shareLinkCount} className="text-[22px] font-bold text-[#15202e]" />
          <div className="text-[10px] font-medium text-[#566270] mt-0.5">共有中リンク</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition-all ${
              category === cat.id
                ? 'bg-[#2a9d6f] text-white shadow-sm'
                : 'border border-black/10 bg-white text-[#566270] hover:border-black/15'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#93a0ad]">読み込み中...</div>
      ) : (
        <>
          {showVcList && (
            <>
              <div className="mb-2 text-[11px] font-medium text-[#566270] flex items-center gap-1">
                <i className="ti ti-certificate text-sm" aria-hidden="true" />
                VC（Verifiable Credential）
              </div>

              {nonBadgeVcs.length === 0 ? (
                category !== 'all' && (
                  <div className="py-8 text-center text-sm text-[#93a0ad]">
                    該当するVCがありません
                  </div>
                )
              ) : (
                <div className="mb-4 flex flex-col gap-2">
                  {nonBadgeVcs.map((vc) => (
                    <VcCard key={vc.id} vc={vc} />
                  ))}
                </div>
              )}
            </>
          )}

          {showBadgeSection && (
            <>
              <div className="mb-2 mt-1 text-[11px] font-medium text-[#566270] flex items-center gap-1">
                <i className="ti ti-award text-sm" aria-hidden="true" />
                オープンバッジ
              </div>

              <div className="mb-3 rounded-2xl border border-[#AFA9EC] bg-[#EEEDFE] p-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#3C3489]">
                  <i className="ti ti-share text-sm" aria-hidden="true" />
                  バッジサービスと連携してインポート
                </div>
                <div className="flex flex-wrap gap-2">
                  {BADGE_SERVICES.map((svc) => {
                    const disabled = gakuNinDisabled && svc.id === 'gakunin'
                    return (
                    <button
                      key={svc.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => !disabled && handleServiceConnect(svc.name, svc.connected)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                        disabled
                          ? 'cursor-not-allowed border-[#AFA9EC]/30 bg-white/40 opacity-45'
                          : 'border-[#AFA9EC]/60 bg-white/70 hover:bg-white'
                      }`}
                    >
                      <i
                        className={`ti ${svc.icon} text-lg ${disabled ? 'text-[#93a0ad]' : 'text-[#3C3489]'}`}
                        aria-hidden="true"
                      />
                      <div>
                        <div className="text-[11px] font-medium text-[#15202e]">
                          {svc.name}
                        </div>
                        <div className="text-[10px] text-[#566270]">
                          {disabled ? '在学生のみ' : svc.sub}
                        </div>
                      </div>
                    </button>
                    )
                  })}
                </div>
                <div className="mt-2 flex items-center gap-2 border-t border-[#AFA9EC] pt-2">
                  <input
                    type="text"
                    value={importUrl}
                    onChange={(e) => setImportUrl(e.target.value)}
                    placeholder="バッジURL（JSON-LD）を入力して手動インポート"
                    className="h-8 flex-1 rounded-lg border border-[#AFA9EC] bg-white px-3 text-[11px] text-[#15202e] outline-none focus:border-[#3C3489]"
                  />
                  <button
                    type="button"
                    onClick={handleImport}
                    className="shrink-0 rounded-lg bg-[#3C3489] px-3 py-1.5 text-[11px] font-bold text-white"
                  >
                    インポート
                  </button>
                </div>
              </div>

              {badgeVcs.length === 0 ? (
                <div className="py-8 text-center text-sm text-[#93a0ad]">
                  オープンバッジはまだありません
                </div>
              ) : (
                <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {badgeVcs.map((vc, i) => (
                    <BadgeCard key={vc.id} vc={vc} index={i} />
                  ))}
                </div>
              )}
            </>
          )}

          {category === 'all' && expiredVcs.length > 0 && (
            <div className="mt-2">
              <button
                type="button"
                onClick={() => setExpiredOpen((o) => !o)}
                className="flex w-full items-center gap-2 rounded-lg px-1 py-2 text-left text-[11px] font-medium text-[#566270] hover:bg-[#f4f6f9]"
              >
                <span className="text-[10px]">{expiredOpen ? '▼' : '▶'}</span>
                <span>期限切れ</span>
                <span className="text-[10px] text-[#93a0ad]">{expiredVcs.length}件</span>
              </button>
              {expiredOpen && (
                <div className="mt-1 flex flex-col gap-2 opacity-70">
                  {expiredVcs.map((vc) => (
                    <VcCard key={vc.id} vc={vc} />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
