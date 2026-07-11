import {
  getRequestMeta,
  runShareVcVerification,
} from '@/lib/share/queries'
import { err, ok } from '@/lib/utils/response'

export async function POST(
  request: Request,
  { params }: { params: { token: string } }
) {
  try {
    const meta = getRequestMeta(request)
    const data = await runShareVcVerification(params.token, meta)
    return ok(data)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : 'VC検証に失敗しました'
    return err(message, message.includes('見つからない') ? 404 : 400)
  }
}
