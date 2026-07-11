import { Noto_Sans_JP } from 'next/font/google'
import { redirect } from 'next/navigation'
import { StudentDelightProvider } from '@/components/student/delight/StudentDelightProvider'
import StudentShell from '@/components/student/StudentShell'
import { getAuthContext } from '@/lib/auth/get-auth-context'
import { getWalletSummary } from '@/lib/wallet/queries'

const noto = Noto_Sans_JP({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-noto',
})

export default async function StudentWalletLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const auth = await getAuthContext()
  if (!auth) redirect('/')

  const wallet = await getWalletSummary(auth.holderId)

  return (
    <div className={noto.variable}>
      <StudentDelightProvider>
        <StudentShell wallet={wallet}>{children}</StudentShell>
      </StudentDelightProvider>
    </div>
  )
}
