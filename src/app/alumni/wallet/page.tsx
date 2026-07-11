import { redirect } from 'next/navigation'
import AlumniHomeClient from '@/components/alumni/AlumniHomeClient'
import { getAlumniHomeData } from '@/lib/alumni/home-queries'
import { getAuthContext } from '@/lib/auth/get-auth-context'

export default async function AlumniWalletHomePage() {
  const auth = await getAuthContext()
  if (!auth) redirect('/')

  const data = await getAlumniHomeData(auth.holderId)

  return <AlumniHomeClient data={data} />
}
