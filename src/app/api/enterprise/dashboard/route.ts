import { getEnterpriseContext } from '@/lib/enterprise/get-enterprise-context'
import { getEnterpriseDashboard } from '@/lib/candidates/queries'
import { err, ok } from '@/lib/utils/response'

export async function GET() {
  const ctx = await getEnterpriseContext()
  if (!ctx) return err('認証が必要です', 401)

  try {
    const data = await getEnterpriseDashboard(ctx)
    return ok(data)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : 'ダッシュボードの取得に失敗しました'
    return err(message)
  }
}
