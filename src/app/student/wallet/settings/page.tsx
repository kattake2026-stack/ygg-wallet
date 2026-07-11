import { redirect } from 'next/navigation'
import StudentSettingsPreview from '@/components/student/StudentSettingsPreview'
import { getAuthContext } from '@/lib/auth/get-auth-context'

export default async function StudentSettingsPage() {
  const auth = await getAuthContext()
  if (!auth) redirect('/')

  return <StudentSettingsPreview />
}
