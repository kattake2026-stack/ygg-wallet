import { getUniversityContext } from '@/lib/university/get-university-context'
import { getPendingApprovals } from '@/lib/university/vc-queries'
import { err, ok } from '@/lib/utils/response'

export async function GET() {
  const ctx = await getUniversityContext()
  if (!ctx) return err('認証が必要です', 401)

  try {
    const data = await getPendingApprovals(ctx.orgId)
    return ok(data)
  } catch {
    return err('承認待ち一覧の取得に失敗しました')
  }
}
