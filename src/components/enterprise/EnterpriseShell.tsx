'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export type EnterpriseNavData = {
  name: string
  department: string | null
  position: string | null
  avatar_color: string | null
  avatar_initial: string | null
  org_name: string
  isHr?: boolean
  isEmployee?: boolean
}

type Props = {
  user: EnterpriseNavData
  children: React.ReactNode
}

const NAV_RECRUIT = [
  { href: '/enterprise/portal', label: 'ダッシュボード', icon: 'ti-layout-dashboard', exact: true },
  { href: '/enterprise/portal/candidates', label: '候補者検索・閲覧', icon: 'ti-search' },
]

const NAV_HR = [
  { href: '/enterprise/portal/hr-requests', label: 'HRデータ還元', icon: 'ti-database-export' },
]

const NAV_EMPLOYEE = [
  { href: '/enterprise/portal', label: '社員ウォレット', icon: 'ti-layout-dashboard', exact: true },
]

const NAV_RELATIONS = [
  { href: '/enterprise/portal/alumni', label: 'アルムナイ', icon: 'ti-users', disabled: true, badge: 2 },
]

const NAV_ISSUE = [
  { href: '/enterprise/portal/badges', label: 'プレミアムバッジ発行', icon: 'ti-award', disabled: true },
]

export default function EnterpriseShell({ user, children }: Props) {
  const pathname = usePathname()
  const roleLabel = [user.org_name, user.department, user.position]
    .filter(Boolean)
    .join(' ')

  const title =
    pathname === '/enterprise/portal' && user.isEmployee && !user.isHr
      ? '社員ウォレット'
      : pathname === '/enterprise/portal'
      ? 'ダッシュボード'
      : pathname.startsWith('/enterprise/portal/candidates/')
        ? '候補者詳細'
        : pathname.startsWith('/enterprise/portal/candidates')
          ? '候補者検索・閲覧'
          : pathname.startsWith('/enterprise/portal/hr-requests')
            ? 'HRデータ還元'
            : pathname.startsWith('/enterprise/portal/my-career')
              ? 'マイキャリア'
              : '企業ポータル'

  const showRecruitNav = !user.isEmployee || user.isHr

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#f4f6f9] font-[family-name:var(--font-noto)]">
      <div className="relative z-[2] flex shrink-0 items-center gap-3 bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-[22px] py-[11px] shadow-sm">
        <span className="text-[11px] text-white/50">ロール切替：</span>
        <span className="rounded-full border border-white bg-white px-4 py-1.5 text-xs font-bold text-[#1d4e87]">
          {user.isEmployee && !user.isHr ? '従業員' : user.isHr ? '人事部門' : '採用担当（HR）'}
        </span>
        <button
          type="button"
          disabled
          className="cursor-not-allowed rounded-full border border-white/40 bg-white/10 px-4 py-1.5 text-xs font-medium text-white/50"
        >
          インターン受け入れ部門
        </button>
        <button
          type="button"
          disabled
          className="cursor-not-allowed rounded-full border border-white/40 bg-white/10 px-4 py-1.5 text-xs font-medium text-white/50"
        >
          人事部門
        </button>
        <button
          type="button"
          disabled
          className="cursor-not-allowed rounded-full border border-white/40 bg-white/10 px-4 py-1.5 text-xs font-medium text-white/50"
        >
          従業員
        </button>
        <span className="ml-auto text-[11px] text-white/40">株式会社GHI</span>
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
              <div className="mt-0.5 text-[10px] text-white/65">企業ポータル — 株式会社GHI</div>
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
            {showRecruitNav && (
              <>
                <div className="px-[18px] pb-1 pt-3.5 text-[9px] font-bold uppercase tracking-widest text-white/45">
                  採用
                </div>
                {NAV_RECRUIT.map((item) => {
                  const active = item.exact
                    ? pathname === item.href
                    : pathname.startsWith(item.href)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-2.5 border-l-[3px] px-[18px] py-2.5 text-[12.5px] transition-all ${
                        active
                          ? 'border-white bg-white/15 font-bold text-white'
                          : 'border-transparent font-medium text-white/75 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <i className={`ti ${item.icon} text-[17px]`} aria-hidden="true" />
                      {item.label}
                    </Link>
                  )
                })}
              </>
            )}

            {user.isHr && (
              <>
                <div className="px-[18px] pb-1 pt-3.5 text-[9px] font-bold uppercase tracking-widest text-white/45">
                  人事
                </div>
                {NAV_HR.map((item) => {
                  const active = pathname.startsWith(item.href)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-2.5 border-l-[3px] px-[18px] py-2.5 text-[12.5px] transition-all ${
                        active
                          ? 'border-white bg-white/15 font-bold text-white'
                          : 'border-transparent font-medium text-white/75 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <i className={`ti ${item.icon} text-[17px]`} aria-hidden="true" />
                      {item.label}
                    </Link>
                  )
                })}
              </>
            )}

            {user.isEmployee && (
              <>
                <div className="px-[18px] pb-1 pt-3.5 text-[9px] font-bold uppercase tracking-widest text-white/45">
                  従業員
                </div>
                {NAV_EMPLOYEE.map((item) => {
                  const active = item.exact
                    ? pathname === item.href
                    : pathname.startsWith(item.href)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-2.5 border-l-[3px] px-[18px] py-2.5 text-[12.5px] transition-all ${
                        active
                          ? 'border-white bg-white/15 font-bold text-white'
                          : 'border-transparent font-medium text-white/75 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <i className={`ti ${item.icon} text-[17px]`} aria-hidden="true" />
                      {item.label}
                    </Link>
                  )
                })}
              </>
            )}

            <div className="px-[18px] pb-1 pt-3.5 text-[9px] font-bold uppercase tracking-widest text-white/45">
              関係管理
            </div>
            {NAV_RELATIONS.map((item) => (
              <div
                key={item.href}
                className="flex cursor-not-allowed items-center gap-2.5 border-l-[3px] border-transparent px-[18px] py-2.5 text-[12.5px] font-medium text-white/40"
              >
                <i className={`ti ${item.icon} text-[17px]`} aria-hidden="true" />
                {item.label}
                {item.badge ? (
                  <span className="ml-auto rounded-full bg-gradient-to-br from-[#ff7a9c] to-[#e63950] px-1.5 py-px text-[9px] font-bold text-white shadow-sm">
                    {item.badge}
                  </span>
                ) : null}
              </div>
            ))}

            <div className="px-[18px] pb-1 pt-3.5 text-[9px] font-bold uppercase tracking-widest text-white/45">
              発行
            </div>
            {NAV_ISSUE.map((item) => (
              <div
                key={item.href}
                className="flex cursor-not-allowed items-center gap-2.5 border-l-[3px] border-transparent px-[18px] py-2.5 text-[12.5px] font-medium text-white/40"
              >
                <i className={`ti ${item.icon} text-[17px]`} aria-hidden="true" />
                {item.label}
              </div>
            ))}
          </nav>
        </aside>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <header className="flex h-14 shrink-0 items-center gap-2.5 border-b border-black/5 bg-white/85 px-[22px] backdrop-blur-sm">
            <h1 className="flex-1 text-base font-bold tracking-wide text-[#15202e]">{title}</h1>
            <Link
              href={user.isEmployee && !user.isHr ? '/enterprise/portal#career-wallet' : '/enterprise/portal/candidates'}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-3 text-xs font-medium text-white shadow-sm hover:brightness-105"
            >
              <i className={`ti ${user.isEmployee && !user.isHr ? 'ti-briefcase' : 'ti-search'} text-base`} aria-hidden="true" />
              {user.isEmployee && !user.isHr ? 'キャリアを見る' : '候補者を探す'}
            </Link>
          </header>
          <main className="flex-1 overflow-y-auto p-[22px]">{children}</main>
        </div>
      </div>
    </div>
  )
}
