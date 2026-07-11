import { getAuthContext } from '@/lib/auth/get-auth-context'
import { createDigitalDiplomaReissueRequest } from '@/lib/alumni/reissue-queries'
import { err, ok } from '@/lib/utils/response'

export async function POST(
  _request: Request,
  { params }: { params: { vcId: string } }
) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  try {
    const result = await createDigitalDiplomaReissueRequest(auth.holderId, params.vcId)
    return ok(result)
  } catch (e) {
    const message = e instanceof Error ? e.message : '再申請に失敗しました'
    return err(message)
  }
}
