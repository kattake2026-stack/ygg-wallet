import { getSkillTags } from '@/lib/endorse/queries'
import { getAuthContext } from '@/lib/auth/get-auth-context'
import { err, ok } from '@/lib/utils/response'

export async function GET() {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  try {
    const tags = await getSkillTags()
    return ok({ tags })
  } catch (e) {
    const message =
      e instanceof Error ? e.message : 'スキルタグの取得に失敗しました'
    return err(message)
  }
}
