import { getAuthContext } from '@/lib/auth/get-auth-context'
import {
  createGraduationCertificateRequest,
  getGraduationRequestStatus,
} from '@/lib/alumni/graduation-request-queries'
import { err, ok } from '@/lib/utils/response'

export async function GET() {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  const status = await getGraduationRequestStatus(auth.holderId)
  return ok(status)
}

export async function POST(request: Request) {
  const auth = await getAuthContext()
  if (!auth) return err('認証が必要です', 401)

  try {
    const body = await request.json()
    const result = await createGraduationCertificateRequest(auth.holderId, {
      student_id: String(body.student_id ?? ''),
      graduated_year: String(body.graduated_year ?? ''),
      graduated_month: String(body.graduated_month ?? ''),
      faculty: String(body.faculty ?? ''),
      degree_name: body.degree_name ? String(body.degree_name) : undefined,
    })
    return ok(result)
  } catch (e) {
    const message = e instanceof Error ? e.message : '申請に失敗しました'
    return err(message)
  }
}
