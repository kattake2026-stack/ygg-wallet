import { redirect } from 'next/navigation'
import StudentResearchPreview from '@/components/student/StudentResearchPreview'
import { getAuthContext } from '@/lib/auth/get-auth-context'

export default async function StudentResearchPage() {
  const auth = await getAuthContext()
  if (!auth) redirect('/')

  return <StudentResearchPreview />
}
