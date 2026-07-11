import { getAuthContext } from '@/lib/auth/get-auth-context'
import { getAlumniEventDetail } from '@/lib/alumni/event-queries'
import { err, ok } from '@/lib/utils/response'

export async function GET(
  _request: Request,
  { params }: { params: { eventId: string } }
) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  try {
    const event = await getAlumniEventDetail(params.eventId, auth.holderId)
    if (!event) return err('イベントが見つかりません', 404)
    return ok(event)
  } catch {
    return err('イベント詳細の取得に失敗しました')
  }
}
