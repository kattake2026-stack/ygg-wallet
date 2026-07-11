import { createServiceClient } from '@/lib/supabase/service'
import { getMynumberStatus } from '@/lib/alumni/mynumber-queries'
import { UNIVERSITY_ORG_ID } from '@/lib/university/types'
import type { DeclaredEnrollment } from '@/lib/university/types'

export type GraduationApplicationInput = {
  student_id: string
  graduated_year: string
  graduated_month: string
  faculty: string
  degree_name?: string
}

export type GraduationRequestResult = {
  request_id: string
  status: string
  status_label: string
}

const STATUS_LABELS: Record<string, string> = {
  pending_match: '大学審査中',
  matched: '突合済み — 発行待ち',
  issued: '発行完了',
  rejected: '差し戻し',
}

function padMonth(month: string) {
  const n = Number(month)
  if (!Number.isFinite(n) || n < 1 || n > 12) throw new Error('卒業月を正しく入力してください')
  return String(n).padStart(2, '0')
}

export async function createGraduationCertificateRequest(
  holderId: string,
  input: GraduationApplicationInput
): Promise<GraduationRequestResult> {
  const db = createServiceClient()

  const mynumber = await getMynumberStatus(holderId)
  if (!mynumber.linked) {
    throw new Error('マイナンバー連携が必要です。設定画面から連携してください。')
  }

  const studentId = input.student_id.trim()
  const faculty = input.faculty.trim()
  const year = input.graduated_year.trim()
  const month = padMonth(input.graduated_month.trim())

  if (!studentId) throw new Error('学籍番号を入力してください')
  if (!faculty) throw new Error('学部・学科を入力してください')
  if (!/^\d{4}$/.test(year)) throw new Error('卒業年を4桁で入力してください')

  const { data: pending } = await db
    .from('university_vc_requests')
    .select('id')
    .eq('requester_id', holderId)
    .in('status', ['pending_match', 'pending', 'matched', 'partial_match'])
    .maybeSingle()

  if (pending) {
    throw new Error('処理中の申請が既に存在します')
  }

  const { data: existingDegree } = await db
    .from('verifiable_credentials')
    .select('id')
    .eq('holder_id', holderId)
    .in('vc_type', ['degree', 'graduation', 'enrollment'])
    .eq('status', 'valid')
    .maybeSingle()

  if (existingDegree) {
    throw new Error('既に大学発行の学歴VCをお持ちです')
  }

  const declared: DeclaredEnrollment = {
    student_id: studentId,
    graduated_at: `${year}-${month}`,
    faculty,
    degree_name: input.degree_name?.trim() || '修士（情報理工学）',
  }

  const now = new Date().toISOString()

  const { data: request, error: reqError } = await db
    .from('university_vc_requests')
    .insert({
      requester_id: holderId,
      university_id: UNIVERSITY_ORG_ID,
      vc_type: 'degree',
      mynumber_verified: true,
      status: 'pending_match',
      requested_at: now,
      match_details: { declared },
    })
    .select('id, status')
    .single()

  if (reqError || !request) {
    throw new Error('申請の作成に失敗しました')
  }

  await db.from('audit_logs').insert({
    action: 'graduation_certificate_requested',
    actor_type: 'alumni',
    target_holder_id: holderId,
    metadata: { request_id: request.id, declared },
  })

  return {
    request_id: request.id,
    status: request.status,
    status_label: STATUS_LABELS[request.status] ?? '大学審査中',
  }
}

export async function getGraduationRequestStatus(holderId: string) {
  const db = createServiceClient()
  const { data } = await db
    .from('university_vc_requests')
    .select('id, status, requested_at, result_vc_id, match_details')
    .eq('requester_id', holderId)
    .order('requested_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!data) return null

  const declared =
    data.match_details &&
    typeof data.match_details === 'object' &&
    'declared' in (data.match_details as object)
      ? ((data.match_details as { declared: DeclaredEnrollment }).declared ?? null)
      : null

  return {
    ...data,
    declared,
    status_label: STATUS_LABELS[data.status] ?? data.status,
  }
}
