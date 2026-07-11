import { z } from 'zod'
import { getEnterpriseContext } from '@/lib/enterprise/get-enterprise-context'
import {
  applyAiMaskToHrLinkRequest,
  completeHrLinkRequest,
  issueHrAwardBadge,
} from '@/lib/career/hr-link-queries'
import { err, ok } from '@/lib/utils/response'

const actionSchema = z.object({
  action: z.enum(['mask', 'complete', 'issue_badge']),
})

export async function POST(
  request: Request,
  { params }: { params: { requestId: string } }
) {
  const ctx = await getEnterpriseContext()
  if (!ctx) return err('認証が必要です', 401)
  if (!ctx.isHr) return err('人事部門の権限が必要です', 403)

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return err('リクエスト形式が不正です')
  }

  const parsed = actionSchema.safeParse(body)
  if (!parsed.success) {
    return err('action を指定してください（mask / complete / issue_badge）')
  }

  try {
    if (parsed.data.action === 'mask') {
      const data = await applyAiMaskToHrLinkRequest(ctx, params.requestId)
      return ok(data)
    }
    if (parsed.data.action === 'complete') {
      const data = await completeHrLinkRequest(ctx, params.requestId)
      return ok(data)
    }
    const data = await issueHrAwardBadge(ctx, params.requestId)
    return ok(data)
  } catch (e) {
    const message = e instanceof Error ? e.message : '処理に失敗しました'
    return err(message)
  }
}
