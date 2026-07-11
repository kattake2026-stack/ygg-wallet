import { getUniversityContext } from '@/lib/university/get-university-context'
import { sendWalletInvite } from '@/lib/university/students-queries'
import { err, ok } from '@/lib/utils/response'

export async function POST(
  _request: Request,
  { params }: { params: { holderId: string } }
) {
  const ctx = await getUniversityContext()
  if (!ctx) return err('認証が必要です', 401)

  try {
    const result = await sendWalletInvite(params.holderId, ctx.orgId)
    return ok(result)
  } catch {
    return err('案内送信に失敗しました')
  }
}
