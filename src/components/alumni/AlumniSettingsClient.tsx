'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'

type SettingsProfile = {
  holderId: string
  name: string
  email: string
  affiliation: string
  avatarColor: string
  avatarInitial: string
  loginStreak: number
  endorsementCount: number
  gakuNinAvailable: boolean
}

type MynumberStatus = {
  linked: boolean
  level: number | null
  submitted_name: string | null
  submitted_former_name: string | null
  submitted_birth_date: string | null
}

type PanelId = 'profile' | 'identity' | 'account' | 'notify' | 'data'

const NAV: { id: PanelId; label: string; icon: string; iconColor?: string }[] = [
  { id: 'profile', label: 'プロフィール', icon: 'ti-id' },
  { id: 'identity', label: '本人確認', icon: 'ti-shield', iconColor: '#2a7a9b' },
  { id: 'account', label: 'アカウント', icon: 'ti-lock' },
  { id: 'notify', label: '通知', icon: 'ti-bell' },
  { id: 'data', label: 'データ管理', icon: 'ti-database' },
]

const AVATARS = ['🌱', '🌿', '🌳', '⚡', '🦋', '🔮', '🌙', '✨']
const LOCKED_FROM = 4

function SecLabel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`mb-2.5 mt-[18px] text-[10px] font-medium uppercase tracking-[0.6px] text-[#93a0ad] first:mt-0 ${className}`}
    >
      {children}
    </div>
  )
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`mb-3 rounded-2xl border border-black/5 bg-white px-[18px] py-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] ${className}`}
    >
      {children}
    </div>
  )
}

function CardRow({
  label,
  sub,
  action,
  trailing,
}: {
  label: string
  sub?: string
  action?: React.ReactNode
  trailing?: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between border-b border-black/5 py-2.5 first:pt-0 last:border-b-0 last:pb-0">
      <div>
        <div className="text-xs font-medium text-[#15202e]">{label}</div>
        {sub ? <div className="mt-0.5 text-[10px] text-[#566270]">{sub}</div> : null}
      </div>
      {trailing ?? action}
    </div>
  )
}

function ActionBtn({
  children,
  primary,
  className = '',
  onClick,
}: {
  children: React.ReactNode
  primary?: boolean
  className?: string
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-[10px] border px-[11px] py-[5px] text-[11px] transition-all ${
        primary
          ? 'border-transparent bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] text-white shadow-[0_2px_8px_rgba(31,111,178,0.28)]'
          : 'border-black/10 bg-white text-[#566270] hover:bg-[#f4f6f9]'
      } ${className}`}
    >
      {children}
    </button>
  )
}

function BadgeOk({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-[#e8f4ec] px-2 py-0.5 text-[10px] font-semibold text-[#085041]">
      {children}
    </span>
  )
}

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? 'bg-[#2a9d6f]' : 'bg-[#d0d7de]'}`}
    >
      <span
        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${on ? 'left-[18px]' : 'left-0.5'}`}
      />
    </button>
  )
}

function formatBirth(iso: string | null) {
  if (!iso) return '—'
  const [y, m, d] = iso.split('-')
  return `${y}年${Number(m)}月${Number(d)}日`
}

export default function AlumniSettingsClient({ profile }: { profile: SettingsProfile }) {
  const [panel, setPanel] = useState<PanelId>('profile')
  const [selectedAvatar, setSelectedAvatar] = useState(0)
  const [giftClaimed, setGiftClaimed] = useState(false)
  const [mynumber, setMynumber] = useState<MynumberStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [linking, setLinking] = useState(false)
  const [showMynumberModal, setShowMynumberModal] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const [toggles, setToggles] = useState({
    gakuNinSync: true,
    endorseNotify: true,
    verifyNotify: true,
    vcNotify: true,
    weeklySummary: true,
    loginBonus: true,
  })

  const toggle = (key: keyof typeof toggles) =>
    setToggles((prev) => ({ ...prev, [key]: !prev[key] }))

  const load = useCallback(() => {
    fetch('/api/alumni/mynumber/link')
      .then((r) => r.json())
      .then((json) => {
        if (json.data) setMynumber(json.data)
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const completeMynumberLink = async () => {
    setShowMynumberModal(false)
    setLinking(true)
    const res = await fetch('/api/alumni/mynumber/link', { method: 'POST' })
    const json = await res.json()
    setLinking(false)
    if (json.error) {
      setToast(json.error)
    } else {
      setMynumber(json.data)
      setToast('本人確認が完了しました — Lv.3 公的身分証の確認済みになりました')
    }
    setTimeout(() => setToast(null), 5000)
  }

  const lv3Done = mynumber?.linked ?? false

  return (
    <div className="-m-6 flex min-h-[calc(100%+3rem)] overflow-hidden bg-[#f4f6f9]">
      {toast ? (
        <div className="fixed right-4 top-4 z-[200] rounded-[10px] border border-black/10 bg-white px-4 py-3 text-xs shadow-lg">
          {toast}
        </div>
      ) : null}

      {/* 左ナビ */}
      <div className="w-[168px] shrink-0 overflow-y-auto border-r border-black/5 bg-[#f4f6f9] py-3.5">
        {NAV.slice(0, 4).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setPanel(item.id)}
            className={`flex w-full items-center gap-1.5 border-l-2 px-4 py-2 text-xs transition-all ${
              panel === item.id
                ? 'border-[#1f6fb2] bg-[#E6F1FB] font-medium text-[#1f6fb2]'
                : 'border-transparent text-[#566270] hover:bg-white/60 hover:text-[#15202e]'
            }`}
          >
            <i
              className={`ti ${item.icon} text-[13px]`}
              style={item.iconColor ? { color: item.iconColor } : undefined}
              aria-hidden="true"
            />
            {item.label}
          </button>
        ))}
        <div className="mx-4 my-2 h-px bg-black/5" />
        <button
          type="button"
          onClick={() => setPanel('data')}
          className={`flex w-full items-center gap-1.5 border-l-2 px-4 py-2 text-xs transition-all ${
            panel === 'data'
              ? 'border-[#1f6fb2] bg-[#E6F1FB] font-medium text-[#1f6fb2]'
              : 'border-transparent text-[#566270] hover:bg-white/60 hover:text-[#15202e]'
          }`}
        >
          <i className="ti ti-database text-[13px]" aria-hidden="true" />
          データ管理
        </button>
      </div>

      {/* 右パネル */}
      <div className="flex-1 overflow-y-auto p-5">
        {/* ── プロフィール ── */}
        {panel === 'profile' && (
          <>
            <div className="mb-3.5 flex items-center gap-2.5 rounded-[10px] border border-[#FAC775] bg-[#FAEEDA] px-3 py-2.5">
              <i className="ti ti-gift text-[22px] text-[#633806]" aria-hidden="true" />
              <div className="flex-1">
                <div className="text-xs font-medium text-[#633806]">
                  ログイン{profile.loginStreak}日目 — 新しいアイテムが解放されました
                </div>
                <div className="mt-0.5 text-[10px] text-[#854F0B]">「木漏れ日フレーム」をゲット</div>
              </div>
              <ActionBtn
                primary
                className={giftClaimed ? '!bg-[#085041]' : '!bg-[#633806]'}
                onClick={() => setGiftClaimed(true)}
              >
                {giftClaimed ? '受け取り済み' : '受け取る'}
              </ActionBtn>
            </div>

            <SecLabel>プロフィール画像</SecLabel>
            <Card>
              <div className="flex items-start gap-4">
                <div>
                  <div
                    className="flex h-[76px] w-[76px] cursor-pointer items-center justify-center overflow-hidden rounded-full border-[1.5px] border-black/10 bg-[#f4f6f9] text-[28px]"
                    style={{ backgroundColor: `${profile.avatarColor}22` }}
                  >
                    <span
                      className="flex h-full w-full items-center justify-center text-lg font-medium text-white"
                      style={{ backgroundColor: profile.avatarColor }}
                    >
                      {profile.avatarInitial}
                    </span>
                  </div>
                  <div className="mt-1.5 text-center text-[10px] text-[#93a0ad]">顔写真など</div>
                </div>
                <div className="flex-1">
                  <div className="text-[15px] font-medium text-[#15202e]">{profile.name}</div>
                  <div className="mt-0.5 text-[11px] text-[#566270]">{profile.affiliation}</div>
                  <div className="mt-2.5 flex gap-1.5">
                    <ActionBtn primary>
                      <i className="ti ti-upload text-[13px]" aria-hidden="true" />
                      アップロード
                    </ActionBtn>
                    <ActionBtn>
                      <i className="ti ti-trash text-[13px]" aria-hidden="true" />
                      削除
                    </ActionBtn>
                  </div>
                </div>
              </div>
            </Card>

            <SecLabel>アバター設定</SecLabel>
            <Card>
              <div className="mb-2 grid grid-cols-5 gap-1.5">
                {AVATARS.map((emoji, i) => {
                  const locked = i >= LOCKED_FROM
                  const selected = selectedAvatar === i
                  return (
                    <button
                      key={emoji}
                      type="button"
                      disabled={locked}
                      onClick={() => !locked && setSelectedAvatar(i)}
                      className={`flex aspect-square items-center justify-center rounded-[10px] border-[1.5px] text-xl transition-all ${
                        locked
                          ? 'cursor-not-allowed border-black/5 bg-[#f4f6f9] opacity-40'
                          : selected
                            ? 'border-[#2a9d6f] bg-[#e8f4ec]'
                            : 'border-black/5 bg-[#f4f6f9] hover:border-[#2a7a9b]'
                      }`}
                    >
                      {emoji}
                    </button>
                  )
                })}
              </div>
              <div className="text-[10px] text-[#93a0ad]">
                ログイン日数・エンドース数に応じて解放されます
              </div>
            </Card>

            <SecLabel>表示名・所属</SecLabel>
            <Card>
              <CardRow
                label="表示名"
                sub={profile.name}
                action={
                  <ActionBtn>
                    <i className="ti ti-pencil text-xs" aria-hidden="true" />
                    編集
                  </ActionBtn>
                }
              />
              <CardRow
                label="所属"
                sub={profile.affiliation}
                action={
                  <ActionBtn>
                    <i className="ti ti-pencil text-xs" aria-hidden="true" />
                    編集
                  </ActionBtn>
                }
              />
            </Card>
          </>
        )}

        {/* ── 本人確認 ── */}
        {panel === 'identity' && (
          <>
            <div className="mb-2 flex items-center gap-2 rounded-[10px] bg-[#f4f6f9] px-3 py-2.5">
              <i className="ti ti-shield text-xl text-[#2a7a9b]" aria-hidden="true" />
              <div className="text-[10px] leading-relaxed text-[#566270]">
                本人確認はウォレットの信頼性を支える基盤です。鷲が高所からアカウントを守護しています。
              </div>
            </div>

            <SecLabel>本人確認レベル</SecLabel>
            <div className="mb-3 flex gap-1.5">
              <div className="relative flex-1 rounded-[10px] border border-[#9FE1CB] bg-[#e8f4ec] p-2.5 pt-2">
                <div className="absolute right-1.5 top-1.5 flex h-[15px] w-[15px] items-center justify-center rounded-full bg-[#2a9d6f] text-[9px] text-white">
                  ✓
                </div>
                <div className="mb-0.5 text-[10px] font-medium text-[#085041]">Lv.1</div>
                <div className="text-[11px] font-medium text-[#15202e]">メール確認</div>
                <div className="mt-0.5 text-[10px] text-[#566270]">基本登録完了</div>
              </div>
              <div
                className={`relative flex-1 rounded-[10px] border p-2.5 pt-2 ${
                  profile.gakuNinAvailable
                    ? 'border-[#9FE1CB] bg-[#e8f4ec]'
                    : 'border-black/5 bg-[#f4f6f9] opacity-55'
                }`}
              >
                {profile.gakuNinAvailable ? (
                  <div className="absolute right-1.5 top-1.5 flex h-[15px] w-[15px] items-center justify-center rounded-full bg-[#2a9d6f] text-[9px] text-white">
                    ✓
                  </div>
                ) : null}
                <div
                  className={`mb-0.5 text-[10px] font-medium ${profile.gakuNinAvailable ? 'text-[#085041]' : 'text-[#93a0ad]'}`}
                >
                  Lv.2
                </div>
                <div className="text-[11px] font-medium text-[#15202e]">学認連携</div>
                <div className="mt-0.5 text-[10px] text-[#566270]">
                  {profile.gakuNinAvailable ? '学籍・卒業確認済み' : '在学生のみ（未連携）'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => !lv3Done && setShowMynumberModal(true)}
                className={`relative flex-1 rounded-[10px] border p-2.5 pt-2 text-left transition-all ${
                  lv3Done
                    ? 'border-[#9FE1CB] bg-[#e8f4ec]'
                    : 'cursor-pointer border-[#2a7a9b] bg-[#E6F1FB] hover:brightness-[1.02]'
                }`}
              >
                {lv3Done ? (
                  <div className="absolute right-1.5 top-1.5 flex h-[15px] w-[15px] items-center justify-center rounded-full bg-[#2a9d6f] text-[9px] text-white">
                    ✓
                  </div>
                ) : null}
                <div className={`mb-0.5 text-[10px] font-medium ${lv3Done ? 'text-[#085041]' : 'text-[#0C447C]'}`}>
                  Lv.3
                </div>
                <div className="text-[11px] font-medium text-[#15202e]">マイナンバー</div>
                <div className="mt-0.5 text-[10px] text-[#566270]">
                  {lv3Done ? '公的身分証確認済み' : 'タップして連携'}
                </div>
              </button>
            </div>

            <p className="mb-3.5 text-[11px] leading-relaxed text-[#566270]">
              Lv.3に到達すると、企業・大学からの検証依頼への対応力が高まります。
            </p>

            <SecLabel>学認（GakuNin）連携</SecLabel>
            <Card className={profile.gakuNinAvailable ? '' : 'opacity-55'}>
              <CardRow
                label="A大学 学認アカウント"
                sub={
                  profile.gakuNinAvailable
                    ? '大学在籍中にウォレット連携済み'
                    : '学生時代にこのウォレットを利用していないため、学認連携はありません'
                }
                trailing={
                  profile.gakuNinAvailable ? (
                    <BadgeOk>✓ 連携済み</BadgeOk>
                  ) : (
                    <span className="rounded-full bg-[#f4f6f9] px-2 py-0.5 text-[10px] font-semibold text-[#93a0ad]">
                      対象外
                    </span>
                  )
                }
              />
              <CardRow
                label="学籍情報の自動同期"
                trailing={
                  profile.gakuNinAvailable ? (
                    <Toggle on={toggles.gakuNinSync} onToggle={() => toggle('gakuNinSync')} />
                  ) : (
                    <span className="text-[10px] text-[#93a0ad]">—</span>
                  )
                }
              />
            </Card>

            <SecLabel>マイナンバーカード / JPKI 連携</SecLabel>
            <div className="mb-3 rounded-[10px] border border-[#B5D4F4] bg-[#E6F1FB] px-3.5 py-3">
              <div className="mb-1.5 text-xs font-medium text-[#0C447C]">
                <i className="ti ti-id mr-1 text-[15px] align-[-2px]" aria-hidden="true" />
                マイナンバーカード連携について
              </div>
              <div className="mb-2 text-[11px] leading-relaxed text-[#185FA5]">
                マイナンバーの番号そのものは取得・保管しません。JPKIを通じて「本人確認済み」の電子証明のみを行います。
              </div>
              <div className="mb-1 flex items-start gap-1.5 text-[11px] text-[#185FA5]">
                <span className="mt-px flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full bg-[#185FA5] text-[9px] text-white">
                  1
                </span>
                <span>スマートフォンのNFCでカードを読み取ります</span>
              </div>
              <div className="mb-1 flex items-start gap-1.5 text-[11px] text-[#185FA5]">
                <span className="mt-px flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full bg-[#185FA5] text-[9px] text-white">
                  2
                </span>
                <span>JPKIポータルで電子証明書を発行（4桁の暗証番号）</span>
              </div>
              <div className="mb-2 flex items-start gap-1.5 text-[11px] text-[#185FA5]">
                <span className="mt-px flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full bg-[#185FA5] text-[9px] text-white">
                  3
                </span>
                <span>Ygg Walletが検証し、本人確認Lv.3を付与します</span>
              </div>

              {loading ? (
                <div className="py-4 text-center text-xs text-[#93a0ad]">読み込み中...</div>
              ) : lv3Done ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 rounded-[10px] bg-[#e8f4ec] px-3 py-2 text-xs font-medium text-[#085041]">
                    <i className="ti ti-check" aria-hidden="true" />
                    マイナンバー連携済み（Lv.{mynumber?.level ?? 3}）
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-[10px] border border-[#B5D4F4] bg-white/70 p-2.5">
                      <span className="text-[#93a0ad]">氏名</span>
                      <br />
                      <strong>{mynumber?.submitted_name}</strong>
                    </div>
                    {mynumber?.submitted_former_name ? (
                      <div className="rounded-[10px] border border-[#B5D4F4] bg-white/70 p-2.5">
                        <span className="text-[#93a0ad]">旧姓</span>
                        <br />
                        <strong>{mynumber.submitted_former_name}</strong>
                      </div>
                    ) : null}
                    <div className="rounded-[10px] border border-[#B5D4F4] bg-white/70 p-2.5">
                      <span className="text-[#93a0ad]">生年月日</span>
                      <br />
                      <strong>{formatBirth(mynumber?.submitted_birth_date ?? null)}</strong>
                    </div>
                  </div>
                  <p className="text-[10px] text-[#185FA5]">
                    デモ環境の模擬連携です。マイナンバー（12桁）は保存・表示されません。
                  </p>
                  <Link href="/alumni/wallet/vcs" className="inline-block text-[11px] text-[#185FA5] hover:underline">
                    VC一覧で卒業証を申請 →
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={linking}
                  onClick={() => setShowMynumberModal(true)}
                  className="mt-2.5 w-full rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] py-2.5 text-[13px] font-bold text-white shadow-[0_2px_10px_rgba(31,111,178,0.28)] disabled:opacity-50"
                >
                  {linking ? '連携中...' : 'マイナンバーカードで本人確認を行う'}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 rounded-[10px] bg-[#f4f6f9] px-3 py-2.5">
              <i className="ti ti-shield text-lg text-[#2a7a9b]" aria-hidden="true" />
              <div className="text-[10px] leading-relaxed text-[#566270]">
                取得するのは「確認済み」という事実のみ。番号・氏名の生データはウォレットに残りません。
              </div>
            </div>
          </>
        )}

        {/* ── アカウント ── */}
        {panel === 'account' && (
          <>
            <SecLabel>メールアドレス</SecLabel>
            <Card>
              <CardRow
                label="メインアドレス"
                sub={`${profile.email}（ウォレット登録）`}
                action={
                  <ActionBtn>
                    <i className="ti ti-pencil text-xs" aria-hidden="true" />
                    変更
                  </ActionBtn>
                }
              />
              <CardRow
                label="サブアドレス（任意・最大2件）"
                sub="卒業後・転職後のメールを登録できます"
                action={<ActionBtn primary>＋ 追加</ActionBtn>}
              />
              <div className="pt-1.5 text-[10px] leading-relaxed text-[#93a0ad]">
                卒業後も継続してウォレットを使えるよう、連絡先を事前登録できます。
              </div>
            </Card>

            <SecLabel>パスワード</SecLabel>
            <Card>
              <CardRow
                label="パスワード"
                sub="最終更新：2025年12月"
                action={
                  <ActionBtn>
                    <i className="ti ti-pencil text-xs" aria-hidden="true" />
                    変更
                  </ActionBtn>
                }
              />
            </Card>

            <SecLabel>二要素認証（2FA）</SecLabel>
            <Card>
              <CardRow label="認証アプリ（TOTP）" trailing={<BadgeOk>✓ 設定済み</BadgeOk>} />
              <CardRow label="SMS認証（バックアップ）" trailing={<BadgeOk>✓ 設定済み</BadgeOk>} />
            </Card>
          </>
        )}

        {/* ── 通知 ── */}
        {panel === 'notify' && (
          <>
            <SecLabel>通知のオン / オフ</SecLabel>
            <Card>
              <CardRow
                label="エンドース依頼の受信"
                trailing={
                  <Toggle on={toggles.endorseNotify} onToggle={() => toggle('endorseNotify')} />
                }
              />
              <CardRow
                label="検証依頼の受信"
                trailing={
                  <Toggle on={toggles.verifyNotify} onToggle={() => toggle('verifyNotify')} />
                }
              />
              <CardRow
                label="VC 発行通知"
                trailing={<Toggle on={toggles.vcNotify} onToggle={() => toggle('vcNotify')} />}
              />
              <CardRow
                label="週次参照サマリー"
                trailing={
                  <Toggle on={toggles.weeklySummary} onToggle={() => toggle('weeklySummary')} />
                }
              />
              <CardRow
                label="ログインボーナス通知"
                trailing={
                  <Toggle on={toggles.loginBonus} onToggle={() => toggle('loginBonus')} />
                }
              />
            </Card>
          </>
        )}

        {/* ── データ管理 ── */}
        {panel === 'data' && (
          <>
            <SecLabel>受け取ったエンドースの管理</SecLabel>
            <div className="mb-3 flex gap-2.5 rounded-[10px] border border-black/5 bg-white p-3">
              <div
                className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full text-[11px] font-medium text-white"
                style={{ backgroundColor: profile.avatarColor }}
              >
                {profile.avatarInitial}
              </div>
              <div className="flex-1">
                <div className="text-xs font-medium text-[#15202e]">A大学 教務部</div>
                <div className="mt-0.5 text-[10px] text-[#566270]">
                  卒業証明 VC — {profile.endorsementCount > 0 ? 'VC化済み' : '管理対象'}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  <BadgeOk>公開中</BadgeOk>
                  <ActionBtn>非公開にする</ActionBtn>
                </div>
              </div>
            </div>

            <SecLabel className="!mt-[18px]">データのエクスポート</SecLabel>
            <Card>
              <CardRow
                label="ウォレットデータをエクスポート"
                action={
                  <ActionBtn>
                    <i className="ti ti-download text-[13px]" aria-hidden="true" />
                    JSON
                  </ActionBtn>
                }
              />
              <CardRow
                label="PDF形式でエクスポート"
                action={
                  <ActionBtn>
                    <i className="ti ti-file text-[13px]" aria-hidden="true" />
                    PDF
                  </ActionBtn>
                }
              />
            </Card>

            <SecLabel>アカウント削除</SecLabel>
            <div className="rounded-2xl border border-[rgba(220,50,50,0.25)] p-4">
              <div className="mb-1 text-xs font-medium text-[#A32D2D]">
                <i className="ti ti-trash mr-1 text-[13px]" aria-hidden="true" />
                アカウントを削除する
              </div>
              <div className="mb-2.5 text-[11px] leading-relaxed text-[#566270]">
                すべてのデータが完全に削除されます。この操作は取り消せません。
              </div>
              <ActionBtn className="!border-[rgba(220,50,50,0.35)] !text-[#A32D2D]">
                アカウントを削除する
              </ActionBtn>
            </div>
          </>
        )}
      </div>

      {/* マイナンバー連携モーダル */}
      {showMynumberModal ? (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/45 p-4"
          onClick={() => setShowMynumberModal(false)}
        >
          <div
            className="w-full max-w-[340px] rounded-2xl border border-black/5 bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-1.5 text-sm font-medium text-[#15202e]">
              <i className="ti ti-id mr-1 text-[15px] align-[-2px]" aria-hidden="true" />
              マイナンバーカードで本人確認
            </div>
            <div className="mb-3 text-xs leading-relaxed text-[#566270]">
              以下の手順で本人確認を行います。番号は取得・保管しません。
            </div>
            {[
              { n: '1', t: 'NFCをオンにする', d: '設定 → NFC → オン' },
              { n: '2', t: 'カードをかざす', d: '背面にかざし、4桁の暗証番号を入力' },
              { n: '3', t: 'JPKI で電子証明を取得', d: '「本人確認済み」の証明をウォレットに連携' },
            ].map((step) => (
              <div
                key={step.n}
                className="mb-1.5 flex items-start gap-2 rounded-[10px] bg-[#f4f6f9] px-2.5 py-2"
              >
                <div className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#185FA5] text-[11px] font-medium text-white">
                  {step.n}
                </div>
                <div>
                  <div className="text-xs font-medium text-[#15202e]">{step.t}</div>
                  <div className="text-[10px] text-[#566270]">{step.d}</div>
                </div>
              </div>
            ))}
            <div className="mb-3 rounded-[10px] bg-[#f4f6f9] px-2.5 py-2 text-[10px] leading-relaxed text-[#93a0ad]">
              マイナンバーの番号・氏名・住所などはYgg Walletに送信されません。
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={linking}
                onClick={completeMynumberLink}
                className="flex-1 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                {linking ? '連携中...' : '続ける'}
              </button>
              <button
                type="button"
                onClick={() => setShowMynumberModal(false)}
                className="flex-1 rounded-[10px] border border-black/10 py-2.5 text-xs text-[#566270]"
              >
                キャンセル
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
