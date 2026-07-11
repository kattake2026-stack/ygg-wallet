import { getAuthContext } from '@/lib/auth/get-auth-context'
import { markNotificationRead } from '@/lib/notifications/queries'
import { err, ok } from '@/lib/utils/response'

export async function PUT(
  _request: Request,
  { params }: { params: { notificationId: string } }
) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  try {
    const notification = await markNotificationRead(
      auth.holderId,
      params.notificationId
    )
    return ok({ notification })
  } catch (e) {
    const message = e instanceof Error ? e.message : '既読の更新に失敗しました'
    if (message.includes('見つかりません')) return err(message, 404)
    if (message.includes('権限')) return err(message, 403)
    return err(message)
  }
}
