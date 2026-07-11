import { getAuthContext } from '@/lib/auth/get-auth-context'
import { getUniversityPortfolioData } from '@/lib/university/queries'
import { err, ok } from '@/lib/utils/response'

export async function GET(
  _request: Request,
  { params }: { params: { holderId: string } }
) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)
  if (auth.holderId !== params.holderId) {
    return err('アクセス権限がありません', 403)
  }

  try {
    const data = await getUniversityPortfolioData(params.holderId)
    return ok(data)
  } catch {
    return err('大学時代の学びの取得に失敗しました')
  }
}
