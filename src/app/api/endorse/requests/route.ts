import { z } from 'zod'
import { getAuthContext } from '@/lib/auth/get-auth-context'
import {
  createEndorseRequest,
  getEndorseRequests,
} from '@/lib/endorse/queries'
import { validateEndorserContact } from '@/lib/people/queries'
import { err, ok } from '@/lib/utils/response'

const createSchema = z
  .object({
    endorser_id: z.string().nullable().optional(),
    endorser_name: z.string().nullable().optional(),
    endorser_org: z.string().nullable().optional(),
    activity_name: z.string().min(1, '活動名を入力してください'),
    activity_period: z.string().min(1, '活動期間を入力してください'),
    message: z.string().optional(),
    deadline: z.string().nullable().optional(),
  })
  .refine((data) => data.endorser_id || data.endorser_name, {
    message: '依頼先を指定してください',
  })

export async function GET(request: Request) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')
  const status = searchParams.get('status')

  if (type !== 'sent' && type !== 'received') {
    return err('type は sent または received を指定してください')
  }

  try {
    const data = await getEndorseRequests(auth.holderId, type, status)
    return ok(data)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : 'エンドース依頼の取得に失敗しました'
    return err(message)
  }
}

export async function POST(request: Request) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return err('リクエスト形式が不正です')
  }

  const parsed = createSchema.safeParse(body)
  if (!parsed.success) {
    return err(parsed.error.issues[0]?.message ?? '入力内容を確認してください')
  }

  try {
    await validateEndorserContact(auth.holderId, parsed.data)
    const data = await createEndorseRequest(auth.holderId, parsed.data)
    return ok(data, 201)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : 'エンドース依頼の作成に失敗しました'
    return err(message)
  }
}
