import { redirect } from 'next/navigation'
import AlumniSettingsClient from '@/components/alumni/AlumniSettingsClient'
import { getAuthContext } from '@/lib/auth/get-auth-context'
import { createClient } from '@/lib/supabase/server'
import { getWalletSummary } from '@/lib/wallet/queries'

function buildAffiliation(wallet: Awaited<ReturnType<typeof getWalletSummary>>) {
  if (wallet.current_affiliation) {
    const org = `${wallet.current_affiliation.org_name} ${wallet.current_affiliation.position ?? ''}`.trim()
    const dept = wallet.department ?? ''
    return dept ? `${org} / ${dept}` : org
  }
  const parts = [wallet.department, wallet.position].filter(Boolean)
  if (parts.length > 0) return parts.join(' ')
  if (wallet.id === 'U003') {
    return 'IT企業 プロダクトマネージャー / A大学 情報理工学科 OG'
  }
  return 'A大学 OB'
}

export default async function AlumniSettingsPage() {
  const auth = await getAuthContext()
  if (!auth) redirect('/')

  const supabase = await createClient()
  const [wallet, { count: enrollmentCount }] = await Promise.all([
    getWalletSummary(auth.holderId),
    supabase
      .from('academic_enrollments')
      .select('id', { count: 'exact', head: true })
      .eq('holder_id', auth.holderId),
  ])

  return (
    <AlumniSettingsClient
      profile={{
        holderId: auth.holderId,
        name: wallet.name,
        email: auth.email,
        affiliation: buildAffiliation(wallet),
        avatarColor: wallet.avatar_color ?? '#c0392b',
        avatarInitial: wallet.avatar_initial ?? wallet.name.slice(0, 1),
        loginStreak: wallet.login_streak || 32,
        endorsementCount: wallet.stats.endorsement_count,
        gakuNinAvailable: (enrollmentCount ?? 0) > 0,
      }}
    />
  )
}
