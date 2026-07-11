'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

type RoleTab = 'student' | 'company' | 'university'

type DemoUser = {
  name: string
  role: string
  email: string
  color: string
  init: string
}

const DEMO_USERS: Record<RoleTab, DemoUser[]> = {
  student: [
    {
      name: '田中 葵',
      role: '学生 / A大学 情報理工学系研究科 D1',
      email: 'aoi.tanaka@ygg.example',
      color: '#2a7a9b',
      init: '田',
    },
    {
      name: '鈴木 翔太',
      role: 'アルムナイ / フィンテックスタートアップ VP',
      email: 'shota.suzuki@ygg.example',
      color: '#2a3a6b',
      init: '鈴',
    },
    {
      name: '田村 美咲',
      role: 'アルムナイ / IT企業 プロダクトマネージャー',
      email: 'misaki.tamura@ygg.example',
      color: '#c0392b',
      init: '田',
    },
  ],
  company: [
    {
      name: '佐藤 雄介',
      role: '採用担当HR / 株式会社GHI HR部',
      email: 'yusuke.sato@ygg.example',
      color: '#BA7517',
      init: '佐',
    },
    {
      name: '佐々木 恵',
      role: '人事部門 タレントマネジメント / 株式会社GHI',
      email: 'megumi.sasaki@ygg.example',
      color: '#185FA5',
      init: '佐',
    },
    {
      name: '田中 陸',
      role: '従業員 営業DX部 / 株式会社GHI',
      email: 'riku.tanaka@ygg.example',
      color: '#534AB7',
      init: '陸',
    },
  ],
  university: [
    {
      name: '山田 一郎',
      role: '教務担当 / A大学 教務部',
      email: 'ichiro.yamada@ygg.example',
      color: '#633806',
      init: '山',
    },
  ],
}

const EMAIL_REDIRECTS: Record<string, string> = {
  'aoi.tanaka@ygg.example': '/student/wallet',
  'shota.suzuki@ygg.example': '/alumni/wallet',
  'misaki.tamura@ygg.example': '/alumni/wallet',
  'yusuke.sato@ygg.example': '/enterprise/portal',
  'megumi.sasaki@ygg.example': '/enterprise/portal',
  'riku.tanaka@ygg.example': '/enterprise/portal',
  'ichiro.yamada@ygg.example': '/university/portal',
}

function getRedirectPath(roles: string[], email: string): string {
  if (EMAIL_REDIRECTS[email]) return EMAIL_REDIRECTS[email]
  if (roles.includes('student') || roles.includes('学生')) return '/student/wallet'
  if (roles.includes('alumni') || roles.includes('アルムナイ')) return '/alumni/wallet'
  if (roles.includes('university_staff') || roles.includes('教務担当')) {
    return '/university/portal'
  }
  if (
    roles.some((r) =>
      [
        'company_recruiter',
        'company_hr',
        'company_employee',
        'company_admin',
        '採用担当HR',
        '人事部門',
        '従業員',
      ].includes(r)
    )
  ) {
    if (roles.includes('company_employee') || email === 'riku.tanaka@ygg.example') {
      return '/enterprise/portal'
    }
    if (roles.includes('company_hr') || email === 'megumi.sasaki@ygg.example') {
      return '/enterprise/portal/hr-requests'
    }
    return '/enterprise/portal'
  }
  return '/'
}

type ToastState = {
  message: string
  sub: string
  type: 'success' | 'warn'
} | null

export default function LoginPage() {
  const router = useRouter()
  const [currentRole, setCurrentRole] = useState<RoleTab>('student')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<ToastState>(null)

  const showToast = useCallback(
    (message: string, sub = '', type: 'success' | 'warn' = 'success') => {
      setToast({ message, sub, type })
    },
    []
  )

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(timer)
  }, [toast])

  const fillUser = (user: DemoUser) => {
    setEmail(user.email)
    setPassword('demo1234')
    showToast(`${user.name}でログイン`, 'ログインボタンを押して続けてください')
  }

  const handleLogin = async () => {
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      showToast('メールアドレスを入力してください', '', 'warn')
      return
    }
    if (!password) {
      showToast('パスワードを入力してください', '', 'warn')
      return
    }

    setLoading(true)
    showToast('ログイン処理中...', 'しばらくお待ちください')

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password }),
      })
      const json = await res.json()

      if (!res.ok || json.error) {
        showToast(
          json.error ?? 'メールアドレスまたはパスワードが違います',
          'デモアカウントを選んでください',
          'warn'
        )
        return
      }

      const dest = getRedirectPath(json.data?.roles ?? [], trimmedEmail)
      showToast('ログインしました', '画面を移動します')
      router.push(dest)
    } catch {
      showToast(
        'ログインに失敗しました',
        'ネットワーク接続を確認してください',
        'warn'
      )
    } finally {
      setLoading(false)
    }
  }

  const demoUsers = DEMO_USERS[currentRole]

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F1EFE8] px-4 py-6">
      <div className="w-full max-w-[400px] bg-white border border-black/10 rounded-2xl overflow-hidden shadow-[0_8px_40px_rgba(0,0,0,0.1)]">
        {/* Hero */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#0f6f86] to-[#1f9f7a] px-7 pt-7 pb-6">
          <div className="absolute -right-5 -top-5 h-[140px] w-[140px] rounded-full bg-white/[0.06]" />
          <div className="absolute right-[30px] -bottom-10 h-[90px] w-[90px] rounded-full bg-white/[0.04]" />

          <div className="relative flex items-center gap-2.5 mb-[18px]">
            <div className="flex h-[38px] w-[38px] items-center justify-center rounded-[10px] bg-white/15 text-xl text-white">
              <i className="ti ti-wallet" aria-hidden="true" />
            </div>
            <div>
              <div className="text-base font-medium text-white">Ygg Wallet</div>
              <div className="text-[10px] text-white/60 mt-px">
                Career Trust OS
              </div>
            </div>
          </div>

          <h1 className="relative text-[21px] font-medium text-white leading-snug mb-2">
            信頼されたキャリアデータへ
            <br />
            ようこそ
          </h1>
          <p className="relative text-[11px] text-white/65 leading-relaxed">
            大学・企業・学会が証明した
            <br />
            あなたのキャリアが、ここにあります
          </p>
        </div>

        {/* Body */}
        <div className="px-7 pt-6 pb-7">
          {/* Role tabs */}
          <div className="grid grid-cols-3 gap-1.5 mb-[22px]">
            {(
              [
                {
                  id: 'student' as const,
                  icon: 'ti-school',
                  label: (
                    <>
                      学生・
                      <br />
                      アルムナイ
                    </>
                  ),
                },
                {
                  id: 'company' as const,
                  icon: 'ti-building',
                  label: (
                    <>
                      企業・
                      <br />
                      HR担当
                    </>
                  ),
                },
                {
                  id: 'university' as const,
                  icon: 'ti-certificate',
                  label: (
                    <>
                      大学・
                      <br />
                      教務担当
                    </>
                  ),
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCurrentRole(tab.id)}
                className={`rounded-lg border px-1 py-2.5 text-center transition-all ${
                  currentRole === tab.id
                    ? 'border-[#1D9E75] bg-[#E1F5EE]'
                    : 'border-black/10 bg-[#f7f6f3] hover:border-black/15 hover:bg-[#F1EFE8]'
                }`}
              >
                <i
                  className={`ti ${tab.icon} block text-[19px] mb-0.5 ${
                    currentRole === tab.id
                      ? 'text-[#085041]'
                      : 'text-[#9a9a94]'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`block text-[10px] leading-tight ${
                    currentRole === tab.id
                      ? 'text-[#085041]'
                      : 'text-[#9a9a94]'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            ))}
          </div>

          {/* Form */}
          <div className="mb-3.5">
            <label
              htmlFor="email"
              className="block text-[11px] font-medium text-[#5c5c58] mb-1.5"
            >
              メールアドレス
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aoi.tanaka@ygg.example"
              autoComplete="email"
              className="w-full h-10 rounded-lg border border-black/10 bg-[#f7f6f3] px-3 text-[13px] text-[#1a1a18] outline-none transition-colors placeholder:text-[#9a9a94] focus:border-[#1D9E75] focus:shadow-[0_0_0_3px_rgba(29,158,117,0.1)]"
            />
          </div>

          <div className="mb-3.5">
            <label
              htmlFor="password"
              className="block text-[11px] font-medium text-[#5c5c58] mb-1.5"
            >
              パスワード
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="demo1234"
              autoComplete="current-password"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleLogin()
              }}
              className="w-full h-10 rounded-lg border border-black/10 bg-[#f7f6f3] px-3 text-[13px] text-[#1a1a18] outline-none transition-colors placeholder:text-[#9a9a94] focus:border-[#1D9E75] focus:shadow-[0_0_0_3px_rgba(29,158,117,0.1)]"
            />
            <p className="text-[10px] text-[#9a9a94] mt-1">
              デモ環境：パスワードはすべて demo1234 です
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogin}
            disabled={loading}
            className="w-full h-11 rounded-[10px] flex items-center justify-center gap-2 text-[13px] font-medium text-white bg-gradient-to-br from-[#0f6f86] to-[#1f9f7a] transition-opacity hover:opacity-90 active:opacity-80 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <i className="ti ti-login text-[17px]" aria-hidden="true" />
            {loading ? 'ログイン中...' : 'ログイン'}
          </button>

          {/* Divider */}
          <div className="relative text-center text-[10px] text-[#9a9a94] my-[18px]">
            <span className="relative z-10 bg-white px-2">
              またはデモアカウントで試す
            </span>
            <div className="absolute inset-x-0 top-1/2 h-px bg-black/10" />
          </div>

          {/* Demo buttons */}
          <div className="flex flex-col gap-1.5">
            {demoUsers.map((user) => (
              <button
                key={user.email}
                type="button"
                onClick={() => fillUser(user)}
                className="w-full flex items-center gap-2.5 rounded-lg border border-black/10 bg-[#f7f6f3] px-3 py-2 transition-all hover:border-black/15 hover:bg-[#F1EFE8]"
              >
                <div
                  className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-[11px] font-medium text-white"
                  style={{ backgroundColor: user.color }}
                >
                  {user.init}
                </div>
                <div className="flex-1 text-left">
                  <div className="text-xs font-medium text-[#1a1a18]">
                    {user.name}
                  </div>
                  <div className="text-[10px] text-[#9a9a94]">{user.role}</div>
                </div>
                <i
                  className="ti ti-chevron-right text-sm text-[#9a9a94]"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-4 text-[10px] text-[#9a9a94]">
        © 2026 Career Trust OS / Ygg Wallet
      </p>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-[999] flex max-w-[300px] items-center gap-2.5 rounded-[10px] border border-black/10 bg-white px-4 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
        >
          <i
            className={`ti text-lg shrink-0 ${
              toast.type === 'warn' ? 'ti-alert-triangle' : 'ti-check'
            }`}
            style={{
              color: toast.type === 'warn' ? '#BA7517' : '#1D9E75',
            }}
            aria-hidden="true"
          />
          <div>
            <div className="text-xs text-[#1a1a18]">{toast.message}</div>
            {toast.sub && (
              <div className="text-[10px] text-[#9a9a94] mt-px">{toast.sub}</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
