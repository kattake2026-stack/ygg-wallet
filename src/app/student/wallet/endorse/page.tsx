import { redirect } from 'next/navigation'
import StudentEndorseClient from '@/components/student/StudentEndorseClient'
import { getAuthContext } from '@/lib/auth/get-auth-context'

export default async function StudentEndorsePage() {
  const auth = await getAuthContext()
  if (!auth) redirect('/')

  return <StudentEndorseClient />
}
