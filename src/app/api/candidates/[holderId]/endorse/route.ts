import { z } from 'zod'
import { getEnterpriseContext } from '@/lib/enterprise/get-enterprise-context'
import { issueRecruiterEndorse } from '@/lib/candidates/queries'
import { err, ok } from '@/lib/utils/response'

const schema = z.object({
  skill_tag_ids: z.array(z.string()).default([]),
  free_tags: z.array(z.string()).default([]),
  public_feedback: z.string().min(1, '公開フィードバックを入力してください'),
  activity_name: z
    .string()
    .min(1, '活動名を入力してください')
    .default('採用選考過程での評価'),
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
    const data = await issueRecruiterEndorse(ctx, params.holderId, parsed.data)
    return ok(data)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : 'エンドースの発行に失敗しました'
    return err(message)
  }
}
