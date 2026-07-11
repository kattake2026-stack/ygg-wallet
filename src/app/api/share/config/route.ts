import { getAuthContext } from '@/lib/auth/get-auth-context'
import {
  getHolderShareConfigs,
  updateShareConfigAllowedItems,
} from '@/lib/share/config-queries'
import { err, ok } from '@/lib/utils/response'
import { z } from 'zod'

const patchSchema = z.object({
  config_id: z.string().uuid(),
  allowed_items: z.array(z.string()).min(1),
  audience_preset: z.string().optional(),
})

export async function GET() {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  try {
    const configs = await getHolderShareConfigs(auth.holderId)
    return ok({ configs })
  } catch (e) {
    const message =
      e instanceof Error ? e.message : '共有設定の取得に失敗しました'
    return err(message)
  }
}

export async function PATCH(request: Request) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return err('リクエスト形式が不正です', 400)
  }

  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    return err('入力内容が不正です', 400)
  }

  try {
    const config = await updateShareConfigAllowedItems(
      auth.holderId,
      parsed.data.config_id,
      parsed.data.allowed_items,
      parsed.data.audience_preset
    )
    return ok({ config })
  } catch (e) {
    const message =
      e instanceof Error ? e.message : '共有設定の更新に失敗しました'
    return err(message)
  }
}
