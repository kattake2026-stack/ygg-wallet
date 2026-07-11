'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export type UniversityNavData = {
  name: string
  department: string | null
  position: string | null
  avatar_color: string | null
  avatar_initial: string | null
}

type Props = {
  user: UniversityNavData
  children: React.ReactNode
}

const NAV_ITEMS = [
  { href: '/university/portal', label: 'ダッシュボード', icon: 'ti-layout-dashboard', exact: true },
  { href: '/university/portal/students', label: '学生ウォレット状況', icon: 'ti-users' },
  { href: '/university/portal/vc', label: 'VC・証明書・バッジ発行', icon: 'ti-certificate' },
  { href: '/university/portal/dp', label: 'DP・ルーブリック管理', icon: 'ti-target', future: true },
  { href: '/university/portal/log', label: 'VC・バッジ流通ログ', icon: 'ti-activity', future: true },
]

const TITLES: Record<string, string> = {
  '/university/portal': 'ダッシュボード',
  '/university/portal/students': '学生ウォレット状況',
  '/university/portal/vc': 'VC・証明書・バッジ発行',
  '/university/portal/dp': 'DP・ルーブリック管理',
  '/university/portal/log': 'VC・バッジ流通ログ',
}

export default function UniversityShell({ user, children }: Props) {
  const pathname = usePathname()
  const roleLabel = [user.department, user.position].filter(Boolean).join(' ')
  const title =
    Object.entries(TITLES).find(([path]) =>
      path === '/university/portal' ? pathname === path : pathname.startsWith(path)
    )?.[1] ?? '大学ポータル'

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#f4f6f9] font-[family-name:var(--font-noto)]">
      <div className="relative z-[2] flex shrink-0 items-center gap-3 bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-[22px] py-[11px] shadow-sm">
        <span className="text-[11px] text-white/50">ロール切替：</span>
        <span className="rounded-full border border-white bg-white px-4 py-1.5 text-xs font-bold text-[#1d4e87]">
          教務担当
        </span>
        <button
          type="button"
          disabled
          className="cursor-not-allowed rounded-full border border-white/40 bg-white/10 px-4 py-1.5 text-xs font-medium text-white/50"
        >
          キャリアセンター {/* [FUTURE] */}
        </button>
        <button
          type="button"
          disabled
          className="cursor-not-allowed rounded-full border border-white/40 bg-white/10 px-4 py-1.5 text-xs font-medium text-white/50"
        >
          教授 {/* [FUTURE] */}
        </button>
        <span className="ml-auto text-[11px] text-white/40">A大学</span>
      </div>

      <div className="relative flex min-h-0 flex-1 overflow-hidden bg-[#f4f6f9]">
        <aside className="relative flex w-[222px] shrink-0 flex-col bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_60%_at_50%_0%,rgba(255,255,255,0.10),transparent_60%)]" />

          <div className="relative z-10 flex items-center gap-[11px] border-b border-white/10 px-[18px] py-4">
            <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] bg-white shadow-md">
              <i className="ti ti-wallet text-xl text-[#1f6fb2]" aria-hidden="true" />
            </div>
            <div>
              <div className="text-[15px] font-bold tracking-wide text-white">Ygg Wallet</div>
              <div className="mt-0.5 text-[10px] text-white/65">大学ポータル — A大学</div>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2.5 border-b border-white/10 px-[18px] py-3">
            <div
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border border-white/30 text-xs font-bold text-white"
              style={{ backgroundColor: user.avatar_color ?? '#2a7a9b' }}
            >
              {user.avatar_initial ?? user.name.slice(0, 1)}
            </div>
            <div>
              <div className="text-[12.5px] font-bold text-white">{user.name}</div>
              <div className="mt-px text-[10px] text-white/60">{roleLabel}</div>
            </div>
          </div>

          <nav className="relative z-10 flex-1 overflow-y-auto py-2">
            <div className="px-[18px] pb-1 pt-3.5 text-[9px] font-bold uppercase tracking-widest text-white/45">
              管理
            </div>
            {NAV_ITEMS.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href)
              const cls = `flex items-center gap-2.5 border-l-[3px] px-[18px] py-2.5 text-[12.5px] transition-all ${
                active
                  ? 'border-white bg-white/15 font-bold text-white'
                  : item.future
                    ? 'cursor-not-allowed border-transparent font-medium text-white/40'
                    : 'border-transparent font-medium text-white/75 hover:bg-white/10 hover:text-white'
              }`
              const inner = (
                <>
                  <i className={`ti ${item.icon} text-[17px]`} aria-hidden="true" />
                  {item.label}
                </>
              )
              return item.future ? (
                <div key={item.href} className={cls}>
                  {inner}
                </div>
              ) : (
                <Link key={item.href} href={item.href} className={cls}>
                  {inner}
                </Link>
              )
            })}
          </nav>
        </aside>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <header className="flex h-14 shrink-0 items-center gap-2.5 border-b border-black/5 bg-white/85 px-[22px] backdrop-blur-sm">
            <h1 className="flex-1 text-base font-bold tracking-wide text-[#15202e]">{title}</h1>
            <Link
              href="/university/portal/vc?tab=alumni"
              className="inline-flex h-[34px] items-center gap-1.5 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-3 text-xs font-medium text-white shadow-sm hover:brightness-105"
            >
              <i className="ti ti-certificate text-base" aria-hidden="true" />
              VC発行
            </Link>
          </header>
          <main className="flex-1 overflow-y-auto p-[22px]">{children}</main>
        </div>
      </div>
    </div>
  )
}
