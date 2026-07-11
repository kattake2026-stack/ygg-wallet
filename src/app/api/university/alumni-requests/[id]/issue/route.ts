import { getUniversityContext } from '@/lib/university/get-university-context'
import { issueUniversityAlumniVc } from '@/lib/university/alumni-request-queries'
import { err, ok } from '@/lib/utils/response'

export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const ctx = await getUniversityContext()
  if (!ctx) return err('認証が必要です', 401)

  try {
    const result = await issueUniversityAlumniVc(params.id, ctx.holderId, ctx.orgId)
    return ok(result)
  } catch (e) {
    const message = e instanceof Error ? e.message : 'VC発行に失敗しました'
    return err(message)
  }
}
