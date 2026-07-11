import { z } from 'zod'
import { createDisclosureRequest } from '@/lib/share/queries'
import { err, ok } from '@/lib/utils/response'

const disclosureSchema = z.object({
  requester_name: z.string().min(1, '依頼者名を入力してください'),
  requester_org: z.string().min(1, '所属組織を入力してください'),
  requester_email: z.string().email('メールアドレスの形式が正しくありません'),
  requested_items: z
    .array(z.string())
    .min(1, '開示を希望する項目を1つ以上選択してください'),
  message: z.string().min(1, 'メッセージを入力してください'),
})

export async function POST(
  request: Request,
  { params }: { params: { token: string } }
) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return err('リクエスト形式が不正です')
  }

  const parsed = disclosureSchema.safeParse(body)
  if (!parsed.success) {
    return err(parsed.error.issues[0]?.message ?? '入力内容を確認してください')
  }

  try {
    const data = await createDisclosureRequest(params.token, parsed.data)
    return ok(data)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : '追加開示依頼の送信に失敗しました'
    return err(message, message.includes('見つからない') ? 404 : 400)
  }
}
