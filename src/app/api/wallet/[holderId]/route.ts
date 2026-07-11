import { getAuthContext } from '@/lib/auth/get-auth-context'
import { getWalletSummary } from '@/lib/wallet/queries'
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
    const data = await getWalletSummary(params.holderId)
    return ok(data)
  } catch (e) {
    const message = e instanceof Error ? e.message : '取得に失敗しました'
    return err(message, 404)
  }
}
