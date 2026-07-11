'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import NotificationBell from '@/components/student/NotificationBell'
import type { WalletNavData } from '@/components/student/StudentShell'

type Props = {
  wallet: WalletNavData & { alumni_badge?: number }
  children: React.ReactNode
}

type NavItem = {
  href: string
  label: string
  icon: string
  badgeKey?: 'pending_endorse_requests' | 'alumni_badge'
  exact?: boolean
  disabled?: boolean
}

const NAV_MAIN: NavItem[] = [
  { href: '/alumni/wallet', label: 'ホーム', icon: 'ti-home', exact: true },
  { href: '/alumni/wallet/portfolio', label: 'ポートフォリオ', icon: 'ti-briefcase' },
  { href: '/alumni/wallet/vcs', label: 'VC / 証明一覧', icon: 'ti-certificate' },
]

const NAV_ACTIONS: NavItem[] = [
  {
    href: '/alumni/wallet/endorse',
    label: 'エンドース',
    icon: 'ti-mail',
    badgeKey: 'pending_endorse_requests',
    disabled: true,
  },
  {
    href: '/alumni/wallet/share',
    label: '共有 / 開示制御',
    icon: 'ti-share',
    disabled: true,
  },
]

const NAV_OTHER: NavItem[] = [
  {
    href: '/alumni/wallet/alumni',
    label: 'アルムナイ',
    icon: 'ti-users-group',
    badgeKey: 'alumni_badge',
  },
  {
    href: '/alumni/wallet/external',
    label: '外部連携',
    icon: 'ti-link',
    disabled: true,
  },
]

const PAGE_TITLES: Record<string, string> = {
  '/alumni/wallet': 'ホーム',
  '/alumni/wallet/portfolio': 'ポートフォリオ',
  '/alumni/wallet/vcs': 'VC / 証明一覧',
  '/alumni/wallet/endorse': 'エンドース',
  '/alumni/wallet/share': '共有 / 開示制御',
  '/alumni/wallet/alumni': 'アルムナイ',
  '/alumni/wallet/external': '外部連携',
  '/alumni/wallet/settings': '設定',
}

function isActive(pathname: string, item: NavItem) {
  if (item.exact) return pathname === item.href
  return pathname === item.href || pathname.startsWith(`${item.href}/`)
}

function resolveTitle(pathname: string) {
  if (pathname.includes('/alumni/wallet/alumni/events/')) return '講座詳細'
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname]
  const match = Object.entries(PAGE_TITLES)
    .filter(([path]) => path !== '/alumni/wallet')
    .sort((a, b) => b[0].length - a[0].length)
    .find(([path]) => pathname.startsWith(path))
  return match?.[1] ?? 'Ygg Wallet'
}

function NavLink({
  item,
  wallet,
}: {
  item: NavItem
  wallet: WalletNavData & { alumni_badge?: number }
}) {
  const pathname = usePathname()
  const active = isActive(pathname, item)
  const badge =
    item.badgeKey === 'alumni_badge'
      ? wallet.alumni_badge ?? 0
      : item.badgeKey
        ? wallet.stats[item.badgeKey]
        : 0

  const className = `flex items-center gap-2.5 border-l-[3px] px-[18px] py-2.5 text-[12.5px] transition-all ${
    item.disabled
      ? 'cursor-not-allowed border-transparent font-medium text-white/35'
      : active
        ? 'border-white bg-white/15 font-bold text-white'
        : 'border-transparent font-medium text-white/70 hover:bg-white/10 hover:text-white'
  }`

  const inner = (
    <>
      <i className={`ti ${item.icon} text-base`} aria-hidden="true" />
      {item.label}
      {item.disabled && (
        <span className="ml-1 rounded bg-white/10 px-1.5 py-px text-[9px] text-white/50">
          準備中
        </span>
      )}
      {!item.disabled && badge > 0 && (
        <span className="ml-auto rounded-full bg-gradient-to-r from-[#ff7a9c] to-[#e63950] px-1.5 py-px text-[9px] font-bold text-white">
          {badge}
        </span>
      )}
    </>
  )

  if (item.disabled) {
    return (
      <Link href={item.href} className={className} aria-disabled="true">
        {inner}
      </Link>
    )
  }

  return (
    <Link href={item.href} className={className}>
      {inner}
    </Link>
  )
}

export default function AlumniShell({ wallet, children }: Props) {
  const pathname = usePathname()
  const roleLabel = wallet.current_affiliation
    ? `${wallet.current_affiliation.org_name} ${wallet.current_affiliation.position ?? ''}`.trim()
    : `${wallet.department ?? ''} ${wallet.position ?? ''}`.trim()

  const title = resolveTitle(pathname)

  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f6f9] font-[family-name:var(--font-noto)]">
      <aside className="relative flex w-[228px] shrink-0 flex-col bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_60%_at_50%_0%,rgba(255,255,255,0.10),transparent_60%)]" />

        <div className="relative z-10 flex items-center gap-2.5 border-b border-white/10 px-[18px] py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-[11px] bg-white shadow-md">
            <i className="ti ti-wallet text-xl text-[#1f6fb2]" aria-hidden="true" />
          </div>
          <div>
            <div className="text-base font-bold text-white tracking-wide">Ygg Wallet</div>
            <div className="text-[10px] text-white/60 mt-0.5 tracking-wider">Career Trust OS</div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2.5 border-b border-white/10 px-[18px] py-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 text-sm font-medium text-white"
            style={{ backgroundColor: wallet.avatar_color ?? 'rgba(255,255,255,0.16)' }}
          >
            {wallet.avatar_initial ?? wallet.name.slice(0, 1)}
          </div>
          <div>
            <div className="text-[12.5px] font-bold text-white">{wallet.name}</div>
            <div className="text-[10px] text-white/60 mt-px line-clamp-2">{roleLabel}</div>
          </div>
        </div>

        <nav className="relative z-10 flex-1 overflow-y-auto py-2.5">
          <div className="px-[18px] py-3.5 pb-1 text-[9px] font-bold uppercase tracking-widest text-white/40">
            メイン
          </div>
          {NAV_MAIN.map((item) => (
            <NavLink key={item.href} item={item} wallet={wallet} />
          ))}

          <div className="px-[18px] py-3.5 pb-1 text-[9px] font-bold uppercase tracking-widest text-white/40">
            アクション
          </div>
          {NAV_ACTIONS.map((item) => (
            <NavLink key={item.href} item={item} wallet={wallet} />
          ))}

          <div className="px-[18px] py-3.5 pb-1 text-[9px] font-bold uppercase tracking-widest text-white/40">
            その他
          </div>
          {NAV_OTHER.map((item) => (
            <NavLink key={item.href} item={item} wallet={wallet} />
          ))}
        </nav>
      </aside>

      <div className="flex min-h-0 flex-1 flex-col">
        <header className="relative z-30 flex h-14 shrink-0 items-center gap-2.5 overflow-visible border-b border-black/5 bg-white/85 px-6 backdrop-blur-sm">
          <h1 className="flex-1 text-base font-bold text-[#15202e] tracking-wide">{title}</h1>
          <NotificationBell initialUnread={wallet.stats.unread_notifications} />
          <Link
            href="/alumni/wallet/settings"
            className="inline-flex h-[34px] items-center gap-1.5 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-3 text-xs text-white shadow-md"
          >
            <i className="ti ti-settings" aria-hidden="true" />
            設定
          </Link>
        </header>
        <main className="relative z-0 flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  )
}
