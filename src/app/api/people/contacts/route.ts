import { getAuthContext } from '@/lib/auth/get-auth-context'
import { getContacts } from '@/lib/people/queries'
import { err, ok } from '@/lib/utils/response'

export async function GET() {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  try {
    const data = await getContacts(auth.holderId)
    return ok(data)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : '接点一覧の取得に失敗しました'
    return err(message)
  }
}
