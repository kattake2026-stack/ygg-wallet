import { getUniversityContext } from '@/lib/university/get-university-context'
import { getUniversityStudents } from '@/lib/university/students-queries'
import { err, ok } from '@/lib/utils/response'

export async function GET(request: Request) {
  const ctx = await getUniversityContext()
  if (!ctx) return err('認証が必要です', 401)

  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q') ?? undefined
  const grade = searchParams.get('grade') ?? undefined
  const wallet = searchParams.get('wallet') ?? undefined

  try {
    const data = await getUniversityStudents(ctx.orgId, { q, grade, wallet })
    return ok(data)
  } catch {
    return err('学生一覧の取得に失敗しました')
  }
}
