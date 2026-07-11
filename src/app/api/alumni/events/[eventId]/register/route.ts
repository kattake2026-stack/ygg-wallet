import { getAuthContext } from '@/lib/auth/get-auth-context'
import { registerForAlumniEvent } from '@/lib/alumni/event-queries'
import { err, ok } from '@/lib/utils/response'

export async function POST(
  request: Request,
  { params }: { params: { eventId: string } }
) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  let body: { motivation?: string; preferred_start?: string } = {}
  try {
    body = await request.json()
  } catch {
    body = {}
  }

  try {
    const result = await registerForAlumniEvent(
      params.eventId,
      auth.holderId,
      body
    )
    return ok(result)
  } catch (e) {
    const message = e instanceof Error ? e.message : '受講申請に失敗しました'
    return err(message)
  }
}
