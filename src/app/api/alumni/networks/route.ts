import { getAuthContext } from '@/lib/auth/get-auth-context'
import { getAlumniNetworks } from '@/lib/alumni/queries'
import { err, ok } from '@/lib/utils/response'

export async function GET() {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  try {
    const data = await getAlumniNetworks(auth.holderId)
    return ok(data)
  } catch {
    return err('アルムナイネットワークの取得に失敗しました')
  }
}
