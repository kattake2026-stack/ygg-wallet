import { getAuthContext } from '@/lib/auth/get-auth-context'
import { getWalletVcs } from '@/lib/wallet/queries'
import { err, ok } from '@/lib/utils/response'

export async function GET(
  request: Request,
  { params }: { params: { holderId: string } }
) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)
  if (auth.holderId !== params.holderId) {
    return err('アクセス権限がありません', 403)
  }

  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')
  const status = searchParams.get('status')

  try {
    const data = await getWalletVcs(params.holderId, {
      category: category || null,
      status: status || 'valid',
    })
    return ok(data)
  } catch {
    return err('VCの取得に失敗しました')
  }
}
