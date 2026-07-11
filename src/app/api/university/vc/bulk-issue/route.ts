import { getUniversityContext } from '@/lib/university/get-university-context'
import { bulkIssueVcs } from '@/lib/university/vc-queries'
import { err, ok } from '@/lib/utils/response'

export async function POST(request: Request) {
  const ctx = await getUniversityContext()
  if (!ctx) return err('認証が必要です', 401)

  const body = await request.json()
  const holderIds: string[] = body.holder_ids ?? []
  const vcTypes: string[] = body.vc_types ?? ['enrollment']

  if (holderIds.length === 0) {
    return err('発行対象を選択してください')
  }

  try {
    const result = await bulkIssueVcs(holderIds, vcTypes, ctx.orgId)
    return ok(result)
  } catch {
    return err('一括発行に失敗しました')
  }
}
