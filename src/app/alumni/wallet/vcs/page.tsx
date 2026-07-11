import { redirect } from 'next/navigation'
import AlumniVcsClient from '@/components/alumni/AlumniVcsClient'
import { getAuthContext } from '@/lib/auth/get-auth-context'

export default async function AlumniVcsPage() {
  const auth = await getAuthContext()
  if (!auth) redirect('/')

  return <AlumniVcsClient holderId={auth.holderId} />
}
