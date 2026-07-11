import { z } from 'zod'
import { getAuthContext } from '@/lib/auth/get-auth-context'
import { completeEndorseRequest } from '@/lib/endorse/queries'
import { err, ok } from '@/lib/utils/response'

const completeSchema = z.object({
  skill_tag_ids: z.array(z.string()).default([]),
  free_tags: z.array(z.string()).default([]),
  public_feedback: z.string().min(1, '公開フィードバックを入力してください'),
  private_message: z.string().optional(),
  is_public: z.boolean().optional(),
})

export async function POST(
  request: Request,
  { params }: { params: { requestId: string } }
) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return err('リクエスト形式が不正です')
  }

  const parsed = completeSchema.safeParse(body)
  if (!parsed.success) {
    return err(parsed.error.issues[0]?.message ?? '入力内容を確認してください')
  }

  try {
    const data = await completeEndorseRequest(
      auth.holderId,
      params.requestId,
      parsed.data
    )
    return ok(data)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : 'エンドース記入の完了に失敗しました'
    return err(message)
  }
}
