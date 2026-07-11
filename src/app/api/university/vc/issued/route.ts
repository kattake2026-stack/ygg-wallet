import { getUniversityContext } from '@/lib/university/get-university-context'
import { getIssuedVcList } from '@/lib/university/vc-queries'
import { err, ok } from '@/lib/utils/response'

export async function GET() {
  const ctx = await getUniversityContext()
  if (!ctx) return err('認証が必要です', 401)

  try {
    const data = await getIssuedVcList(ctx.orgId)
    return ok(data)
  } catch {
    return err('発行履歴の取得に失敗しました')
  }
}
