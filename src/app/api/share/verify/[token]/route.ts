import {
  getRequestMeta,
  getShareVerifyData,
} from '@/lib/share/queries'
import { err, ok } from '@/lib/utils/response'

export async function GET(
  request: Request,
  { params }: { params: { token: string } }
) {
  try {
    const meta = getRequestMeta(request)
    const data = await getShareVerifyData(params.token, meta)
    return ok(data)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : '共有データの取得に失敗しました'
    return err(message, message.includes('見つからない') ? 404 : 400)
  }
}
