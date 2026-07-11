import { getAuthContext } from '@/lib/auth/get-auth-context'
import { getDisclosureRequests } from '@/lib/share/disclosure'
import { err, ok } from '@/lib/utils/response'

export async function GET() {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  try {
    const data = await getDisclosureRequests(auth.holderId)
    return ok(data)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : '開示依頼の取得に失敗しました'
    return err(message)
  }
}
