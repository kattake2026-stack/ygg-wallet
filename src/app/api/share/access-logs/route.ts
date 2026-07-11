import { getAuthContext } from '@/lib/auth/get-auth-context'
import { getHolderAccessLogs } from '@/lib/share/config-queries'
import { err, ok } from '@/lib/utils/response'

export async function GET() {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  try {
    const logs = await getHolderAccessLogs(auth.holderId)
    return ok({ logs })
  } catch (e) {
    const message =
      e instanceof Error ? e.message : '閲覧ログの取得に失敗しました'
    return err(message)
  }
}
