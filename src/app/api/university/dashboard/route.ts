import { getUniversityContext } from '@/lib/university/get-university-context'
import { getUniversityDashboard } from '@/lib/university/dashboard-queries'
import { err, ok } from '@/lib/utils/response'

export async function GET() {
  const ctx = await getUniversityContext()
  if (!ctx) return err('認証が必要です', 401)

  try {
    const data = await getUniversityDashboard(ctx.orgId)
    return ok(data)
  } catch {
    return err('ダッシュボードの取得に失敗しました')
  }
}
