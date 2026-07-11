import { getAuthContext } from '@/lib/auth/get-auth-context'
import { generateReskillSuggestions } from '@/lib/ai/reskill-suggestion'
import { err, ok } from '@/lib/utils/response'

export async function GET() {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  try {
    const data = await generateReskillSuggestions(auth.holderId)
    return ok(data)
  } catch {
    return err('AI参考情報の取得に失敗しました')
  }
}
