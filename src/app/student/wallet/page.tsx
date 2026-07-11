import { redirect } from 'next/navigation'
import StudentHomeClient from '@/components/student/StudentHomeClient'
import { getAuthContext } from '@/lib/auth/get-auth-context'
import { getWalletHomeData } from '@/lib/wallet/home-queries'

export default async function StudentWalletHomePage() {
  const auth = await getAuthContext()
  if (!auth) redirect('/')

  const data = await getWalletHomeData(auth.holderId)

  return <StudentHomeClient data={data} />
}
