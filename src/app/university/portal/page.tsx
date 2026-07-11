import UniversityDashboardClient from '@/components/university/UniversityDashboardClient'
import { getUniversityContext } from '@/lib/university/get-university-context'
import { getUniversityDashboard } from '@/lib/university/dashboard-queries'
import { redirect } from 'next/navigation'

export default async function UniversityPortalPage() {
  const ctx = await getUniversityContext()
  if (!ctx) redirect('/')

  const data = await getUniversityDashboard(ctx.orgId)
  return <UniversityDashboardClient initialData={data} />
}
