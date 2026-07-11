import { getUniversityContext } from '@/lib/university/get-university-context'
import { getUniversityAlumniRequests } from '@/lib/university/alumni-request-queries'
import { err, ok } from '@/lib/utils/response'

export async function GET() {
  const ctx = await getUniversityContext()
  if (!ctx) return err('認証が必要です', 401)

  try {
    const requests = await getUniversityAlumniRequests(ctx.orgId)
    return ok({ requests, pending_count: requests.filter((r) => ['pending_match', 'pending', 'partial_match'].includes(r.status)).length })
  } catch {
    return err('申請一覧の取得に失敗しました')
  }
}
