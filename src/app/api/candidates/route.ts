import { getEnterpriseContext } from '@/lib/enterprise/get-enterprise-context'
import {
  listCandidates,
  type CandidateFilter,
} from '@/lib/candidates/queries'
import { err, ok } from '@/lib/utils/response'

const VALID_FILTERS: CandidateFilter[] = [
  'all',
  'phd',
  'ai_ds',
  'internship',
  'vc_verified',
]

export async function GET(request: Request) {
  const ctx = await getEnterpriseContext()
  if (!ctx) return err('認証が必要です', 401)

  const { searchParams } = new URL(request.url)
  const filterParam = searchParams.get('filter') ?? 'all'
  const filter = VALID_FILTERS.includes(filterParam as CandidateFilter)
    ? (filterParam as CandidateFilter)
    : 'all'

  try {
    const data = await listCandidates(ctx, { filter })
    return ok(data)
  } catch (e) {
    const message =
      e instanceof Error ? e.message : '候補者一覧の取得に失敗しました'
    return err(message)
  }
}
