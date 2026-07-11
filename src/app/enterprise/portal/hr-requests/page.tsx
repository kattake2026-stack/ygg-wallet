import { redirect } from 'next/navigation'
import EnterpriseHrRequestsClient from '@/components/enterprise/EnterpriseHrRequestsClient'
import { getEnterpriseContext } from '@/lib/enterprise/get-enterprise-context'

export default async function EnterpriseHrRequestsPage() {
  const ctx = await getEnterpriseContext()
  if (!ctx) redirect('/')
  if (!ctx.isHr) redirect('/enterprise/portal')

  return <EnterpriseHrRequestsClient />
}
