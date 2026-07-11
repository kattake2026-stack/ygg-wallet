import { redirect } from 'next/navigation'
import StudentAiPreview from '@/components/student/StudentAiPreview'
import { getAuthContext } from '@/lib/auth/get-auth-context'

export default async function StudentAiPage() {
  const auth = await getAuthContext()
  if (!auth) redirect('/')

  return <StudentAiPreview />
}
