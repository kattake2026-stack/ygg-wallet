import { getAuthContext } from '@/lib/auth/get-auth-context'
import { linkMynumberMock } from '@/lib/alumni/mynumber-queries'
import { err, ok } from '@/lib/utils/response'

export async function POST() {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  try {
    const data = await linkMynumberMock(auth.holderId)
    return ok({
      ...data,
      disclaimer:
        'デモ環境ではマイナンバー連携を模擬しています。生のマイナンバーは保存・表示されません。',
      is_mock: true as const,
    })
  } catch (e) {
    const message = e instanceof Error ? e.message : '連携に失敗しました'
    return err(message)
  }
}

export async function GET() {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  const { getMynumberStatus } = await import('@/lib/alumni/mynumber-queries')
  const data = await getMynumberStatus(auth.holderId)
  return ok(data)
}
