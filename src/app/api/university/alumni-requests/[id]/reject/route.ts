import { getUniversityContext } from '@/lib/university/get-university-context'
import { rejectUniversityAlumniRequest } from '@/lib/university/alumni-request-queries'
import { err, ok } from '@/lib/utils/response'

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const ctx = await getUniversityContext()
  if (!ctx) return err('認証が必要です', 401)

  let body: { reason?: string } = {}
  try {
    body = await request.json()
  } catch {
    body = {}
  }

  try {
    const result = await rejectUniversityAlumniRequest(
      params.id,
      ctx.holderId,
      body.reason
    )
    return ok(result)
  } catch (e) {
    const message = e instanceof Error ? e.message : '差し戻しに失敗しました'
    return err(message)
  }
}
