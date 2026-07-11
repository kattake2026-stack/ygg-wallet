import { Noto_Sans_JP } from 'next/font/google'
import { redirect } from 'next/navigation'
import AlumniShell from '@/components/alumni/AlumniShell'
import { StudentDelightProvider } from '@/components/student/delight/StudentDelightProvider'
import { getAlumniNetworks } from '@/lib/alumni/queries'
import { getAuthContext } from '@/lib/auth/get-auth-context'
import { getWalletSummary } from '@/lib/wallet/queries'

const noto = Noto_Sans_JP({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-noto',
})

export default async function AlumniWalletLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const auth = await getAuthContext()
  if (!auth) redirect('/')

  const [wallet, networks] = await Promise.all([
    getWalletSummary(auth.holderId),
    getAlumniNetworks(auth.holderId),
  ])

  return (
    <div className={noto.variable}>
      <StudentDelightProvider>
        <AlumniShell wallet={{ ...wallet, alumni_badge: networks.pending_alumni_count }}>
          {children}
        </AlumniShell>
      </StudentDelightProvider>
    </div>
  )
}
