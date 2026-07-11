import { getAuthContext } from '@/lib/auth/get-auth-context'
import { getNotifications } from '@/lib/notifications/queries'
import { err, ok } from '@/lib/utils/response'

export async function GET(request: Request) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  const { searchParams } = new URL(request.url)
  const unreadOnly = searchParams.get('unread_only') === 'true'

  try {
    const data = await getNotifications(auth.holderId, { unreadOnly })
    return ok(data)
  } catch (e) {
    const message = e instanceof Error ? e.message : '通知の取得に失敗しました'
    return err(message)
  }
}
