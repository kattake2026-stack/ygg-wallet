import { getEnterpriseContext } from '@/lib/enterprise/get-enterprise-context'
import {
  getCandidateDetail,
  getRequestMeta,
} from '@/lib/candidates/queries'
import { err, ok } from '@/lib/utils/response'

export async function GET(
  request: Request,
  { params }: { params: { holderId: string } }
) {
  const ctx = await getEnterpriseContext()
  if (!ctx) return err('認証が必要です', 401)

  try {
    const data = await getCandidateDetail(
      ctx,
      params.holderId,
      getRequestMeta(request)
    )
    return ok(data)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : '候補者詳細の取得に失敗しました'
    return err(message, message.includes('見つかりません') ? 404 : 400)
  }
}
