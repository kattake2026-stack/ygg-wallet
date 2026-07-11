import { z } from 'zod'
import { getAuthContext } from '@/lib/auth/get-auth-context'
import { rejectDisclosureRequest } from '@/lib/share/disclosure'
import { err, ok } from '@/lib/utils/response'

const rejectSchema = z.object({
  response_note: z.string().optional(),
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
    body = {}
  }

  const parsed = rejectSchema.safeParse(body)
  if (!parsed.success) {
    return err(parsed.error.issues[0]?.message ?? '入力内容を確認してください')
  }

  try {
    const data = await rejectDisclosureRequest(
      auth.holderId,
      params.requestId,
      parsed.data
    )
    return ok(data)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : '開示依頼の拒否に失敗しました'
    return err(message)
  }
}
