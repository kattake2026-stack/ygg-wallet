import { z } from 'zod'
import { getAuthContext } from '@/lib/auth/get-auth-context'
import { approveDisclosureRequest } from '@/lib/share/disclosure'
import { err, ok } from '@/lib/utils/response'

const approveSchema = z.object({
  approved_items: z.array(z.string()).min(1, '承認する項目を1つ以上選択してください'),
  expires_at: z.string().nullable().optional(),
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

  const parsed = approveSchema.safeParse(body)
  if (!parsed.success) {
    return err(parsed.error.issues[0]?.message ?? '入力内容を確認してください')
  }

  try {
    const data = await approveDisclosureRequest(
      auth.holderId,
      params.requestId,
      parsed.data
    )
    return ok(data)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : '開示依頼の承認に失敗しました'
    return err(message)
  }
}
