import { redirect } from 'next/navigation'
import StudentExternalPreview from '@/components/student/StudentExternalPreview'
import { getAuthContext } from '@/lib/auth/get-auth-context'

export default async function StudentExternalPage() {
  const auth = await getAuthContext()
  if (!auth) redirect('/')

  return <StudentExternalPreview />
}
