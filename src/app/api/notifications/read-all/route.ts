import { getAuthContext } from '@/lib/auth/get-auth-context'
import { markAllNotificationsRead } from '@/lib/notifications/queries'
import { err, ok } from '@/lib/utils/response'

export async function PUT() {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  try {
    const data = await markAllNotificationsRead(auth.holderId)
    return ok(data)
  } catch (e) {
    const message = e instanceof Error ? e.message : '一括既読の更新に失敗しました'
    return err(message)
  }
}
