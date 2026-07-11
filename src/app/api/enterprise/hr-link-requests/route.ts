import { getEnterpriseContext } from '@/lib/enterprise/get-enterprise-context'
import { listHrLinkRequestsForOrg } from '@/lib/career/hr-link-queries'
import { err, ok } from '@/lib/utils/response'

export async function GET(request: Request) {
  const ctx = await getEnterpriseContext()
  if (!ctx) return err('認証が必要です', 401)
  if (!ctx.isHr) return err('人事部門の権限が必要です', 403)

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') as
    | 'pending'
    | 'masked'
    | 'completed'
    | 'rejected'
    | null

  try {
    const requests = await listHrLinkRequestsForOrg(ctx.orgId, status)
    return ok({ requests })
  } catch (e) {
    const message = e instanceof Error ? e.message : '依頼一覧の取得に失敗しました'
    return err(message)
  }
}
