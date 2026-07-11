import { z } from 'zod'
import { getEnterpriseContext } from '@/lib/enterprise/get-enterprise-context'
import { toggleCandidateBookmark } from '@/lib/candidates/queries'
import { err, ok } from '@/lib/utils/response'

const schema = z.object({
  action: z.enum(['add', 'remove']),
  note: z.string().optional(),
  tags: z.array(z.string()).optional(),
})

export async function POST(
  request: Request,
  { params }: { params: { holderId: string } }
) {
  const ctx = await getEnterpriseContext()
  if (!ctx) return err('認証が必要です', 401)

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return err('リクエスト形式が不正です')
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return err(parsed.error.issues[0]?.message ?? '入力内容を確認してください')
  }

  try {
    const data = await toggleCandidateBookmark(ctx, params.holderId, parsed.data)
    return ok(data)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : 'ブックマークの更新に失敗しました'
    return err(message)
  }
}
