import { redirect } from 'next/navigation'
import StudentVcsClient from '@/components/student/StudentVcsClient'
import { getAuthContext } from '@/lib/auth/get-auth-context'

export default async function StudentVcsPage() {
  const auth = await getAuthContext()
  if (!auth) redirect('/')

  return <StudentVcsClient holderId={auth.holderId} />
}
