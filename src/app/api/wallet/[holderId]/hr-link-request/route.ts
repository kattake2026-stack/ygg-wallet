import { getAuthContext } from '@/lib/auth/get-auth-context'
import { createHrLinkRequest, getActiveHrLinkRequest } from '@/lib/career/hr-link-queries'
import { err, ok } from '@/lib/utils/response'

const ORG_GHI = 'ORG-GHI'

export async function GET(
  _request: Request,
  { params }: { params: { holderId: string } }
) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)
  if (auth.holderId !== params.holderId) {
    return err('アクセス権限がありません', 403)
  }

  try {
    const request = await getActiveHrLinkRequest(params.holderId)
    return ok({ request })
  } catch (e) {
    const message = e instanceof Error ? e.message : '依頼状況の取得に失敗しました'
    return err(message)
  }
}

export async function POST(
  _request: Request,
  { params }: { params: { holderId: string } }
) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)
  if (auth.holderId !== params.holderId) {
    return err('アクセス権限がありません', 403)
  }

  try {
    const data = await createHrLinkRequest(params.holderId, auth.holderId, ORG_GHI)
    return ok(data, 201)
  } catch (e) {
    const message = e instanceof Error ? e.message : 'HR連携依頼の作成に失敗しました'
    return err(message)
  }
}
