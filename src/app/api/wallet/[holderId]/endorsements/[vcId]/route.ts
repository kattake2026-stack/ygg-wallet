import { getAuthContext } from '@/lib/auth/get-auth-context'
import {
  deleteReceivedEndorsement,
  updateEndorsementVisibility,
} from '@/lib/wallet/endorsement-queries'
import { err, ok } from '@/lib/utils/response'
import { z } from 'zod'

const patchSchema = z.object({
  is_public: z.boolean(),
})

export async function PATCH(
  request: Request,
  { params }: { params: { holderId: string; vcId: string } }
) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)
  if (auth.holderId !== params.holderId) {
    return err('アクセス権限がありません', 403)
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return err('リクエスト形式が不正です', 400)
  }

  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    return err('入力内容が不正です', 400)
  }

  try {
    const endorsement = await updateEndorsementVisibility(
      params.holderId,
      params.vcId,
      parsed.data.is_public
    )
    return ok({ endorsement })
  } catch (e) {
    const message =
      e instanceof Error ? e.message : '公開設定の更新に失敗しました'
    return err(message)
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { holderId: string; vcId: string } }
) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)
  if (auth.holderId !== params.holderId) {
    return err('アクセス権限がありません', 403)
  }

  try {
    const result = await deleteReceivedEndorsement(params.holderId, params.vcId)
    return ok(result)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : 'エンドースの削除に失敗しました'
    return err(message)
  }
}
