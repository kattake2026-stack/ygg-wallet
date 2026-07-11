import { redirect } from 'next/navigation'
import EnterpriseDashboardClient from '@/components/enterprise/EnterpriseDashboardClient'
import EnterpriseEmployeeDashboardClient from '@/components/enterprise/EnterpriseEmployeeDashboardClient'
import { getEnterpriseContext } from '@/lib/enterprise/get-enterprise-context'

export default async function EnterprisePortalPage() {
  const ctx = await getEnterpriseContext()
  if (!ctx) redirect('/')

  if (ctx.isEmployee && !ctx.isHr) {
    return (
      <EnterpriseEmployeeDashboardClient
        holderId={ctx.holderId}
        employeeName={ctx.name}
      />
    )
  }

  return <EnterpriseDashboardClient />
}
