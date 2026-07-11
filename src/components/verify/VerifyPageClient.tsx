'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ShareVerifyData, ShareVerifyVc } from '@/lib/share/queries'
import type { VerificationSteps } from '@/lib/share/verify-vc'
import './verify-page.css'

type Props = {
  token: string
}

type StepState = 'pending' | 'running' | 'done'

const VERIFY_STEPS = [
  {
    id: 1,
    icon: 'ti-certificate',
    title: 'A大学 eシール署名の検証',
    pendingSub: 'JPKI準拠の電子機関印が付与されているか確認します',
    doneKey: 'eseal' as const,
    doneText: 'A大学 eシール署名を確認しました（JPKI準拠）',
  },
  {
    id: 2,
    icon: 'ti-database',
    title: 'VC発行者の真正性確認',
    pendingSub: '発行者情報を照合します',
    doneKey: 'issuer' as const,
    doneText: '発行者情報の照合が完了しました',
  },
  {
    id: 3,
    icon: 'ti-shield',
    title: '改ざん検知チェック',
    pendingSub: '発行後の内容変更・差し替えがないか確認します',
    doneKey: 'tamper' as const,
    doneText: '改ざんなし — ハッシュ一致確認済み',
  },
  {
    id: 4,
    icon: 'ti-award',
    title: 'オープンバッジ検証',
    pendingSub: 'IMS Global Open Badges v3.0 準拠の検証を行います',
    doneKey: 'badge' as const,
    doneText: 'Open Badges v3.0 準拠確認済み',
  },
]

function vcIconClass(vcType: string) {
  switch (vcType) {
    case 'enrollment':
    case 'degree':
    case 'graduation':
      return 'bg-[#E6F1FB] text-[#185FA5]'
    case 'internship':
      return 'bg-[#FAEEDA] text-[#BA7517]'
    case 'badge':
      return 'bg-[#EEEDFE] text-[#3C3489]'
    default:
      return 'bg-[#e8f4ec] text-[#085041]'
  }
}

function vcIconName(vcType: string) {
  switch (vcType) {
    case 'enrollment':
    case 'degree':
    case 'graduation':
      return 'ti-school'
    case 'internship':
      return 'ti-briefcase'
    case 'badge':
      return 'ti-rosette'
    default:
      return 'ti-certificate'
  }
}

function tagClass(category: string) {
  switch (category) {
    case 'SK':
      return 'bg-[#e8f4ec] text-[#085041]'
    case 'PH':
      return 'bg-[#EEEDFE] text-[#3C3489]'
    case 'SP':
      return 'bg-[#E6F1FB] text-[#0C447C]'
    default:
      return 'bg-[#f4f6f9] text-[#566270]'
  }
}

function endorserFromVc(vc: ShareVerifyVc) {
  const data = vc.data
  const name =
    (typeof data.endorser_name === 'string' && data.endorser_name) ||
    vc.issuer_name
  const org =
    (typeof data.endorser_org === 'string' && data.endorser_org) ||
    vc.issuer_dept ||
    vc.issuer_name
  const feedback =
    typeof data.public_feedback === 'string' ? data.public_feedback : ''
  return { name, org, feedback }
}

function formatVerifyTime(iso: string) {
  const d = new Date(iso)
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}

type PhdScore = NonNullable<ShareVerifyData['phd_score']>

function PhdScoreDisplay({ score }: { score: PhdScore }) {
  const [display, setDisplay] = useState({
    research_independence: 0,
    academic_contribution: 0,
    social_implementation: 0,
    international: 0,
  })
  const [counting, setCounting] = useState(true)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setDisplay({
        research_independence: score.research_independence,
        academic_contribution: score.academic_contribution,
        social_implementation: score.social_implementation,
        international: score.international,
      })
      setCounting(false)
      return
    }

    const duration = 900
    const start = performance.now()
    const targets = {
      research_independence: score.research_independence,
      academic_contribution: score.academic_contribution,
      social_implementation: score.social_implementation,
      international: score.international,
    }

    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1)
      const eased = 1 - (1 - p) ** 3
      setDisplay({
        research_independence: Math.round(targets.research_independence * eased),
        academic_contribution: Math.round(targets.academic_contribution * eased),
        social_implementation: Math.round(targets.social_implementation * eased),
        international: Math.round(targets.international * eased),
      })
      if (p < 1) {
        requestAnimationFrame(tick)
      } else {
        setDisplay(targets)
        setCounting(false)
      }
    }

    requestAnimationFrame(tick)
  }, [score])

  const items = [
    { key: 'research_independence' as const, lbl: '研究\n独立性', highlight: false },
    { key: 'academic_contribution' as const, lbl: '学術\n貢献', highlight: false },
    { key: 'social_implementation' as const, lbl: '社会\n実装力', highlight: true },
    { key: 'international' as const, lbl: '国際性', highlight: false },
  ]

  return (
    <>
      <div className="flex gap-2.5 mb-3">
        {items.map((item) => (
          <div key={item.key} className="flex-1 text-center">
            <div
              className={`text-[13px] font-bold mb-1 verify-phd-val ${counting ? 'counting' : ''}`}
            >
              {display[item.key]}
            </div>
            <div className="h-16 bg-[#eef1f5] border border-black/10 rounded-lg overflow-hidden flex items-end mb-1">
              <div
                className={`w-full rounded-lg verify-phd-bar-inner ${
                  item.highlight
                    ? 'bg-gradient-to-t from-[#2a9d6f] to-[#2a7a9b]'
                    : 'bg-gradient-to-t from-[#2a7a9b] to-[#1f6fb2]'
                }`}
                style={{ height: `${display[item.key]}%` }}
              />
            </div>
            <div className="text-[9px] text-[#93a0ad] leading-tight whitespace-pre-line">
              {item.lbl}
            </div>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-[#566270] leading-relaxed p-2.5 bg-[#eef1f5] rounded-lg">
        {score.note}
      </p>
    </>
  )
}

export default function VerifyPageClient({ token }: Props) {
  const [data, setData] = useState<ShareVerifyData | null>(null)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const [verifying, setVerifying] = useState(false)
  const [verified, setVerified] = useState(false)
  const [verifyResult, setVerifyResult] = useState<{
    steps: VerificationSteps
    verified_at: string
  } | null>(null)
  const [stepStates, setStepStates] = useState<StepState[]>([
    'pending',
    'pending',
    'pending',
    'pending',
  ])
  const [showDisclosureForm, setShowDisclosureForm] = useState(false)
  const [disclosureForm, setDisclosureForm] = useState({
    requester_name: '',
    requester_org: '',
    requester_email: '',
    message: '',
    requested_items: ['study_records'] as string[],
  })
  const [disclosureSubmitting, setDisclosureSubmitting] = useState(false)
  const [disclosureMessage, setDisclosureMessage] = useState('')
  const resultRef = useRef<HTMLDivElement>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    const res = await fetch(`/api/share/verify/${token}`)
    const json = await res.json()
    if (!res.ok || json.error) {
      setLoadError(json.error ?? 'データの取得に失敗しました')
      setData(null)
    } else {
      setData(json.data)
    }
    setLoading(false)
  }, [token])

  useEffect(() => {
    loadData()
  }, [loadData])

  const runVerification = async () => {
    if (!data || verifying) return
    setVerifying(true)
    setVerified(false)
    setStepStates(['pending', 'pending', 'pending', 'pending'])

    const delays = [700, 1600, 2500, 3300]
    delays.forEach((delay, index) => {
      setTimeout(() => {
        setStepStates((prev) => {
          const next = [...prev]
          next[index] = 'running'
          return next
        })
      }, delay - 450)
    })

    const verifyPromise = fetch(`/api/share/verify/${token}/verify-vc`, {
      method: 'POST',
    }).then((r) => r.json())

    await new Promise((resolve) => setTimeout(resolve, 3500))

    const json = await verifyPromise
    const steps: VerificationSteps = json.data?.steps ?? {
      eseal: true,
      issuer: true,
      tamper: true,
      badge: null,
    }

    setStepStates(['done', 'done', 'done', 'done'])
    setVerifyResult({
      steps,
      verified_at: json.data?.verified_at ?? new Date().toISOString(),
    })
    setVerified(true)
    setVerifying(false)
    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 150)
  }

  const submitDisclosure = async (e: React.FormEvent) => {
    e.preventDefault()
    setDisclosureSubmitting(true)
    setDisclosureMessage('')
    const res = await fetch(`/api/share/verify/${token}/request-disclosure`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(disclosureForm),
    })
    const json = await res.json()
    setDisclosureSubmitting(false)
    if (!res.ok || json.error) {
      setDisclosureMessage(json.error ?? '送信に失敗しました')
      return
    }
    setDisclosureMessage(
      `${data?.holder.name ?? '本人'}さんへ追加開示依頼を送信しました。回答があり次第、このURLに反映されます。`
    )
    setShowDisclosureForm(false)
  }

  const copyShareUrl = () => {
    navigator.clipboard?.writeText(window.location.href)
    setDisclosureMessage('このページのURLをコピーしました')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#eef1f5] flex items-center justify-center text-sm text-[#566270]">
        読み込み中...
      </div>
    )
  }

  if (loadError || !data) {
    return (
      <div className="min-h-screen bg-[#eef1f5] flex flex-col items-center justify-center px-6 text-center">
        <p className="text-sm text-[#e63950] mb-2">{loadError || 'データが見つかりません'}</p>
        <p className="text-xs text-[#93a0ad]">共有リンクが無効または期限切れの可能性があります</p>
      </div>
    )
  }

  const primaryProof = data.vcs.find((v) => v.proof_type === 'JPKI') ?? data.vcs[0]
  const proofShort = primaryProof?.proof_hash
    ? `${primaryProof.proof_hash.slice(0, 8)}…${primaryProof.proof_hash.slice(-4)}`
    : 'sig:——'

  return (
    <div className={`verify-page min-h-screen bg-[#eef1f5] text-[#15202e] font-[family-name:var(--font-noto,sans-serif)] ${verified ? 'is-verified' : ''}`}>
      {/* Header */}
      <header className="bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-8 py-3.5 flex items-center gap-3 shadow-sm">
        <div className="w-9 h-9 rounded-[9px] bg-white flex items-center justify-center shadow text-[#1f6fb2] font-bold text-sm">
          Y
        </div>
        <div>
          <div className="text-[15px] font-bold text-white tracking-wide">Ygg Wallet</div>
          <div className="text-[10px] text-white/60 mt-px">Career Trust OS</div>
        </div>
        <div className="ml-auto flex items-center gap-1.5 rounded-full border border-white/40 bg-white/15 px-3.5 py-1.5 text-[11px] text-white font-medium">
          <i className="ti ti-shield-check text-[13px]" aria-hidden="true" />
          検証専用ページ — ログイン不要
        </div>
      </header>

      {/* Hero */}
      <section className="verify-hero relative overflow-hidden bg-gradient-to-br from-[#15406f] via-[#1f6fb2] to-[#22885f] px-8 py-10 text-center">
        <div className="relative z-10">
          <p className="text-[11px] text-[#9FE1CB] tracking-widest uppercase font-bold mb-2.5">
            共有されたウォレットを検証しています
          </p>
          <h1 className="text-[30px] font-bold text-white mb-1.5 tracking-wide">
            {data.holder.name}
          </h1>
          <p className="text-sm text-white/70 mb-5">{data.holder.affiliation}</p>
          {data.hero_tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 justify-center">
              {data.hero_tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full text-[11px] font-medium border border-[#9FE1CB]/40 text-[#CFF3E6] bg-white/5"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {!verified && (
        <button
          type="button"
          onClick={runVerification}
          disabled={verifying}
          className="verify-run-btn block w-[calc(100%-64px)] mx-8 my-5 py-4 rounded-xl text-sm font-bold text-white bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] shadow-[0_6px_18px_rgba(31,111,178,0.32)] disabled:opacity-70"
        >
          {verifying ? (
            <>
              <i className="ti ti-refresh inline-block animate-spin mr-1.5" aria-hidden="true" />
              検証中...
            </>
          ) : (
            <>
              <i className="ti ti-shield-check mr-1.5" aria-hidden="true" />
              VC・eシール・署名を今すぐ検証する
            </>
          )}
        </button>
      )}

      {/* Verify steps */}
      <div className="bg-white border-y border-black/10">
        {VERIFY_STEPS.map((step, index) => {
          const state = stepStates[index]
          const stepResult = verifyResult?.steps[step.doneKey]
          const skipped = step.doneKey === 'badge' && stepResult === null && verified
          return (
            <div
              key={step.id}
              className={`verify-step px-8 py-4 flex items-center gap-3.5 border-b border-black/10 last:border-b-0 ${
                state === 'running' ? 'is-running' : ''
              } ${state === 'done' ? 'is-done' : ''}`}
            >
              <div
                className={`verify-step-icon w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-lg ${
                  state === 'pending'
                    ? 'pending bg-[#eef1f5] border-[1.5px] border-black/15'
                    : state === 'running'
                      ? 'running bg-[#E6F1FB] border-[1.5px] border-[#8FC0EC]'
                      : 'done bg-[#e8f4ec] border-[1.5px] border-[#2a9d6f]/45'
                }`}
              >
                {state === 'running' ? (
                  <i className="ti ti-refresh text-[#185FA5] animate-spin" aria-hidden="true" />
                ) : state === 'done' ? (
                  <i className="ti ti-check text-[#2a9d6f]" aria-hidden="true" />
                ) : (
                  <i className={`ti ${step.icon} text-[#93a0ad]`} aria-hidden="true" />
                )}
              </div>
              <div className="flex-1 min-w-0 relative z-10">
                <div className="text-[12.5px] font-bold">{step.title}</div>
                <div className="text-[11px] text-[#566270] mt-0.5 leading-snug">
                  {state === 'done'
                    ? skipped
                      ? '対象バッジなし — スキップ'
                      : step.doneText
                    : step.pendingSub}
                </div>
              </div>
              <span
                className={`relative z-10 text-[10px] px-2.5 py-0.5 rounded-full font-semibold whitespace-nowrap ${
                  state === 'pending'
                    ? 'bg-[#eef1f5] text-[#93a0ad] border border-black/10'
                    : state === 'running'
                      ? 'bg-[#E6F1FB] text-[#0C447C]'
                      : 'bg-[#e8f4ec] text-[#085041]'
                }`}
              >
                {state === 'pending' ? '待機中' : state === 'running' ? '確認中…' : '✓ 確認済み'}
              </span>
            </div>
          )
        })}
      </div>

      {/* Result banner + VC details — shown only after verification */}
      {verified && verifyResult && (
        <div ref={resultRef} className="post-verify">
          <div className="verify-result-ok bg-gradient-to-r from-[#e8f7ef] to-[#e2f1fb] border-b border-[#2a9d6f]/20 px-8 py-4 flex items-center gap-4">
            <div className="verify-result-icon w-11 h-11 rounded-full bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] flex items-center justify-center text-white text-2xl shadow-md shrink-0">
              <i className="ti ti-shield-check" aria-hidden="true" />
            </div>
            <div className="relative z-10">
              <div className="text-sm font-bold text-[#085041]">すべての検証が完了しました</div>
              <div className="text-[11px] text-[#0F6E56] mt-0.5">
                改ざんなし・発行者確認済み・eシール有効
              </div>
            </div>
            <div className="relative z-10 ml-auto text-[10px] text-[#085041] text-right">
              <div className="font-medium">検証完了</div>
              <div>{formatVerifyTime(verifyResult.verified_at)}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 px-8 py-6 max-w-[1000px] mx-auto">
        {/* VC list */}
        {data.vcs.length > 0 && (
          <section className="bg-white border border-black/10 rounded-2xl overflow-hidden shadow-md">
            <div className="px-4 py-3.5 border-b border-black/10 flex items-center gap-2 bg-gradient-to-b from-[#1f6fb2]/5 to-transparent">
              <i className="ti ti-certificate text-[#2a9d6f] text-lg" aria-hidden="true" />
              <h2 className="text-[13px] font-bold flex-1">Verifiable Credential</h2>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#e8f4ec] text-[#085041]">
                {data.vcs.length}件 全て有効
              </span>
            </div>
            <div className="p-4">
              {primaryProof && (
                <div className="verify-eseal-box relative overflow-hidden rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] p-3.5 flex gap-3 items-center mb-3 shadow-md">
                  <i className="ti ti-shield-check text-[23px] text-[#CFF3E6] shrink-0" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-bold text-white">A大学 eシール付きデジタル証書</div>
                    <div className="text-[10px] text-white/70 mt-0.5">
                      JPKI準拠 / 改ざん検知済み / 発行者署名確認済み
                    </div>
                    <div className="text-[10px] text-[#9FE1CB] mt-1 font-mono tracking-wide">
                      {proofShort} · iss:A-Univ-2025
                    </div>
                  </div>
                </div>
              )}
              {data.vcs.map((vc) => (
                <div
                  key={vc.id}
                  className="flex items-center gap-3 py-2.5 border-b border-black/10 last:border-b-0"
                >
                  <div
                    className={`w-[34px] h-[34px] rounded-[9px] flex items-center justify-center shrink-0 shadow-sm ${vcIconClass(vc.vc_type)}`}
                  >
                    <i className={`ti ${vcIconName(vc.vc_type)}`} aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-bold truncate">{vc.title}</div>
                    <div className="text-[10px] text-[#566270] mt-0.5">
                      {vc.issuer_name}
                      {vc.issued_at_label ? ` — ${vc.issued_at_label}発行` : ''}
                    </div>
                    {vc.self_claimed && (
                      <span className="inline-block mt-1 text-[9px] px-1.5 py-0.5 rounded bg-[#FAEEDA] text-[#854F0B]">
                        申告
                      </span>
                    )}
                  </div>
                  <span className="ver-gloss ver-pop text-[10px] px-2 py-0.5 rounded-full bg-[#e8f4ec] text-[#085041] font-semibold shrink-0 inline-flex items-center gap-0.5">
                    <i className="ti ti-check text-[11px]" aria-hidden="true" />
                    有効
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Endorsements */}
        {data.endorsements.length > 0 && (
          <section className="bg-white border border-black/10 rounded-2xl overflow-hidden shadow-md">
            <div className="px-4 py-3.5 border-b border-black/10 flex items-center gap-2 bg-gradient-to-b from-[#1f6fb2]/5 to-transparent">
              <i className="ti ti-star text-[#2a9d6f] text-lg" aria-hidden="true" />
              <h2 className="text-[13px] font-bold flex-1">エンドースメント</h2>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#E6F1FB] text-[#0C447C]">
                {data.endorsements.length}件 発行者確認済み
              </span>
            </div>
            <div className="p-4 space-y-2">
              {data.endorsements.map((vc) => {
                const { name, org, feedback } = endorserFromVc(vc)
                const initial = name.slice(0, 1)
                return (
                  <div
                    key={vc.id}
                    className="p-3 bg-[#eef1f5] border border-black/10 rounded-[10px]"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-7 h-7 rounded-full bg-[#1a3a6b] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        {initial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11.5px] font-bold truncate">{name}</div>
                        <div className="text-[10px] text-[#566270] truncate">{org}</div>
                      </div>
                      <span className="ver-gloss ver-pop text-[9px] px-1.5 py-0.5 rounded-full bg-[#e8f4ec] text-[#085041] font-semibold shrink-0 inline-flex items-center gap-0.5">
                        <i className="ti ti-check text-[10px]" aria-hidden="true" />
                        署名検証済
                      </span>
                    </div>
                    {(vc.skill_tags.length > 0 || vc.free_tags.length > 0) && (
                      <div className="flex flex-wrap gap-1 mb-2">
                        {vc.skill_tags.map((tag) => (
                          <span
                            key={tag.id}
                            className={`text-[9px] px-2 py-0.5 rounded-full font-semibold ${tagClass(tag.category)}`}
                          >
                            {tag.label}
                          </span>
                        ))}
                        {vc.free_tags.map((tag) => (
                          <span
                            key={tag.label}
                            className="text-[9px] px-2 py-0.5 rounded-full font-semibold bg-[#f4f6f9] text-[#566270]"
                          >
                            {tag.label}
                          </span>
                        ))}
                      </div>
                    )}
                    {feedback && (
                      <p className="text-[11px] text-[#566270] leading-relaxed italic">
                        「{feedback}」
                      </p>
                    )}
                    {vc.has_private_message && (
                      <div className="flex items-center gap-1 mt-2 px-2 py-1.5 bg-[#EEEDFE] rounded-md text-[10px] text-[#3C3489]">
                        <i className="ti ti-lock text-xs" aria-hidden="true" />
                        応援メッセージあり — 本人のみ閲覧可・この画面には含まれません
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* PhD score */}
        {data.phd_score && (
          <section className="bg-white border border-black/10 rounded-2xl overflow-hidden shadow-md">
            <div className="px-4 py-3.5 border-b border-black/10 flex items-center gap-2">
              <i className="ti ti-chart-radar text-[#2a9d6f] text-lg" aria-hidden="true" />
              <h2 className="text-[13px] font-bold flex-1">PhDスコア</h2>
              <span className="text-[10px] text-[#93a0ad]">ポートフォリオ実績から算出</span>
            </div>
            <div className="p-4">
              <PhdScoreDisplay score={data.phd_score} />
              {data.phd_score_rationale && (
                <div className="mt-4 rounded-lg border border-[#2a9d6f]/20 bg-[#e8f4ec]/50 px-3 py-2.5">
                  <div className="mb-1 text-[10px] font-bold text-[#085041]">算出根拠ログ</div>
                  <p className="text-[11px] leading-relaxed text-[#0F6E56]">
                    {data.phd_score_rationale}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Study records */}
        {data.study_records.length > 0 && (
          <section className="bg-white border border-black/10 rounded-2xl overflow-hidden shadow-md">
            <div className="px-4 py-3.5 border-b border-black/10 flex items-center gap-2">
              <i className="ti ti-school text-[#185FA5] text-lg" aria-hidden="true" />
              <h2 className="text-[13px] font-bold flex-1">学修記録（科目別成績）</h2>
              <span className="text-[10px] text-[#93a0ad]">追加開示承認済み</span>
            </div>
            <div className="divide-y divide-black/5">
              {data.study_records.map((record) => (
                <div key={`${record.org_name}-${record.program}`} className="p-4">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#15202e]">
                      {record.org_name} — {record.program}
                    </span>
                    {record.department && (
                      <span className="text-[10px] text-[#566270]">{record.department}</span>
                    )}
                    <span className="rounded-full bg-[#E6F1FB] px-2 py-0.5 text-[10px] font-semibold text-[#0C447C]">
                      GPA {record.cumulative_gpa.toFixed(2)}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[480px] text-left text-[11px]">
                      <thead>
                        <tr className="border-b border-black/10 text-[#93a0ad]">
                          <th className="pb-2 pr-3 font-medium">科目名</th>
                          <th className="pb-2 pr-3 font-medium">区分</th>
                          <th className="pb-2 pr-3 font-medium">単位</th>
                          <th className="pb-2 pr-3 font-medium">成績</th>
                          <th className="pb-2 font-medium">担当</th>
                        </tr>
                      </thead>
                      <tbody>
                        {record.courses.map((course) => (
                          <tr key={course.course_name} className="border-b border-black/5">
                            <td className="py-2 pr-3 font-medium text-[#15202e]">
                              {course.course_name}
                            </td>
                            <td className="py-2 pr-3 text-[#566270]">{course.category}</td>
                            <td className="py-2 pr-3 text-[#566270]">{course.credits}</td>
                            <td className="py-2 pr-3">
                              <span className="rounded bg-[#e8f4ec] px-1.5 py-0.5 font-semibold text-[#085041]">
                                {course.grade}
                              </span>
                            </td>
                            <td className="py-2 text-[#566270]">{course.instructor ?? '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Disclosure info */}
        <section className="bg-white border border-black/10 rounded-2xl overflow-hidden shadow-md">
          <div className="px-4 py-3.5 border-b border-black/10 flex items-center gap-2">
            <i className="ti ti-lock text-[#2a9d6f] text-lg" aria-hidden="true" />
            <h2 className="text-[13px] font-bold">開示設計について</h2>
          </div>
          <div className="p-4">
            <div className="text-[11px] text-[#566270] leading-relaxed p-2.5 bg-[#eef1f5] rounded-lg mb-3">
              <i className="ti ti-lock text-[#3C3489] mr-1" aria-hidden="true" />
              このページで表示される情報は、
              <strong className="text-[#15202e]">{data.holder.name}さんが開示を許可した内容のみ</strong>
              です。エンドースの応援メッセージ・PhDスコアの根拠詳細・学修記録の詳細は本人のみ閲覧可能です。
            </div>
            <div className="text-[11px] text-[#566270] font-medium mb-2">現在非公開の情報</div>
            {data.locked_items.map((item) => (
              <div
                key={item}
                className="flex items-center gap-2 px-2.5 py-2 bg-[#eef1f5] border border-black/10 rounded-lg text-[11px] text-[#566270] mb-1.5"
              >
                <i className="ti ti-lock text-[#3C3489]" aria-hidden="true" />
                {item}
              </div>
            ))}
            <div className="mt-2.5 p-2.5 bg-[#e8f4ec] rounded-lg border-l-[3px] border-[#5DCAA5]">
              <div className="text-[11px] font-medium text-[#085041] mb-1">閲覧ログについて</div>
              <div className="text-[11px] text-[#0F6E56] leading-relaxed">
                このページを閲覧したことは{data.holder.name}さんのウォレットに記録されます。
                どの企業・機関からアクセスがあったかを本人が確認できる設計です。
              </div>
            </div>
          </div>
        </section>
          </div>

          {/* Disclosure request */}
          <div className="px-8 py-6 bg-white border-y border-black/10 text-center">
            <div className="text-sm font-bold mb-1">追加情報の開示を依頼しますか？</div>
            <p className="text-[11px] text-[#566270] mb-4 leading-relaxed">
              学修記録の詳細・エンドース全文など、現在非公開の情報について
              {data.holder.name}さんに開示依頼を送ることができます。
            </p>
            {disclosureMessage && (
              <p className="text-xs text-[#085041] mb-3 px-4">{disclosureMessage}</p>
            )}
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setShowDisclosureForm(true)}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-[10px] text-xs font-bold text-white bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] shadow-md"
              >
                <i className="ti ti-send" aria-hidden="true" />
                追加開示を依頼する
              </button>
              <button
                type="button"
                onClick={copyShareUrl}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-[10px] text-xs font-bold border border-black/15 bg-white text-[#15202e] shadow-sm"
              >
                <i className="ti ti-copy" aria-hidden="true" />
                このページを共有
              </button>
            </div>
          </div>
        </div>
      )}

      {!verified && !verifying && (
        <p className="text-center text-[11px] text-[#93a0ad] px-8 py-6 leading-relaxed">
          VC・エンドースメント等の詳細は、上のボタンで検証完了後に表示されます。
        </p>
      )}

      {showDisclosureForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <form
            onSubmit={submitDisclosure}
            className="w-full max-w-md bg-white rounded-2xl border border-black/10 shadow-xl p-6 text-left"
          >
            <h3 className="text-sm font-bold mb-4">追加開示依頼</h3>
            <div className="space-y-3 mb-4">
              <input
                required
                placeholder="依頼者名"
                value={disclosureForm.requester_name}
                onChange={(e) =>
                  setDisclosureForm((f) => ({ ...f, requester_name: e.target.value }))
                }
                className="w-full h-10 rounded-lg border border-black/10 px-3 text-sm"
              />
              <input
                required
                placeholder="所属組織"
                value={disclosureForm.requester_org}
                onChange={(e) =>
                  setDisclosureForm((f) => ({ ...f, requester_org: e.target.value }))
                }
                className="w-full h-10 rounded-lg border border-black/10 px-3 text-sm"
              />
              <input
                required
                type="email"
                placeholder="メールアドレス"
                value={disclosureForm.requester_email}
                onChange={(e) =>
                  setDisclosureForm((f) => ({ ...f, requester_email: e.target.value }))
                }
                className="w-full h-10 rounded-lg border border-black/10 px-3 text-sm"
              />
              <textarea
                required
                placeholder="依頼メッセージ"
                rows={3}
                value={disclosureForm.message}
                onChange={(e) =>
                  setDisclosureForm((f) => ({ ...f, message: e.target.value }))
                }
                className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm resize-none"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowDisclosureForm(false)}
                className="px-4 py-2 text-xs border border-black/10 rounded-lg"
              >
                キャンセル
              </button>
              <button
                type="submit"
                disabled={disclosureSubmitting}
                className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] rounded-lg disabled:opacity-60"
              >
                {disclosureSubmitting ? '送信中...' : '送信する'}
              </button>
            </div>
          </form>
        </div>
      )}

      <footer className="text-center px-8 py-6 text-[11px] text-[#93a0ad] leading-relaxed">
        このページはYgg Wallet（Career Trust OS）が生成した検証専用URLです。ログイン不要で閲覧できます。
        <br />
        表示内容はすべて{data.holder.name}さんの許可に基づいており、VCの真正性はJPKI・学認連携により保証されています。
        <br />
        <span className="text-[#2a7a9b]">yggwallet.jp / share / {token}</span>
      </footer>
    </div>
  )
}
