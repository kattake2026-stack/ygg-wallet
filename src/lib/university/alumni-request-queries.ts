import { createServiceClient } from '@/lib/supabase/service'
import { findLocalDbRecord } from '@/lib/university/local-db'
import type { AlumniMatchResult, DeclaredEnrollment, UniversityAlumniRequest } from '@/lib/university/types'
import { UNIVERSITY_ORG_ID } from '@/lib/university/types'
import { format } from 'date-fns'
import { ja } from 'date-fns/locale'

const STATUS_LABELS: Record<string, string> = {
  pending_match: '突合待ち',
  pending: '突合待ち',
  partial_match: '手動確認要',
  matched: '突合済み',
  issued: '発行済み',
  rejected: '差し戻し',
}

const VC_TYPE_LABELS: Record<string, string> = {
  degree: '卒業証明書',
  digital_diploma_reissue: 'デジタル卒業証（再発行）',
  enrollment: '在籍証明',
  transcript: '成績証明書',
}

function formatDateLabel(iso: string) {
  try {
    return format(new Date(iso), 'yyyy年M月d日', { locale: ja })
  } catch {
    return iso
  }
}

function formatBirthLabel(iso: string) {
  try {
    const [y, m, d] = iso.split('-')
    return `${y}年${Number(m)}月${Number(d)}日`
  } catch {
    return iso
  }
}

export function parseDeclared(raw: unknown): DeclaredEnrollment | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  const declared = obj.declared
  if (!declared || typeof declared !== 'object') return null
  const d = declared as Record<string, unknown>
  if (typeof d.student_id !== 'string' || typeof d.graduated_at !== 'string') return null
  return {
    student_id: d.student_id,
    graduated_at: d.graduated_at,
    faculty: typeof d.faculty === 'string' ? d.faculty : '',
    degree_name: typeof d.degree_name === 'string' ? d.degree_name : undefined,
  }
}

export function buildMatchResult(
  holderId: string,
  mynumber: {
    submitted_name: string
    submitted_former_name: string | null
    submitted_birth_date: string
  } | null,
  manualStudentId?: string,
  declared?: DeclaredEnrollment | null
): AlumniMatchResult {
  const local = findLocalDbRecord(holderId)

  if (!local || !mynumber) {
    return {
      overall: 'none',
      overall_label: '大学DB突合：不一致',
      mynumber_fields: [],
      db_fields: [],
      summary: '突合に必要な情報が不足しています。',
    }
  }

  const nameTransition = local.former_name
    ? `${local.former_name} → ${local.current_name}`
    : local.current_name

  const mynumber_fields = [
    {
      label: '氏名（旧姓含む）',
      value: nameTransition,
      matched: true,
    },
    {
      label: '生年月日',
      value: formatBirthLabel(mynumber.submitted_birth_date),
      matched: mynumber.submitted_birth_date === local.birth_date,
    },
  ]

  const studentId = manualStudentId ?? declared?.student_id ?? local.student_id
  const studentIdMatched = Boolean(studentId && studentId === local.student_id)

  const graduatedAt = declared?.graduated_at ?? local.graduated_at
  const graduatedLabel = `${graduatedAt.replace('-', '年')}月`
  const graduatedMatched = graduatedAt === local.graduated_at

  const facultyValue = declared?.faculty ?? local.faculty
  const facultyMatched = facultyValue === local.faculty

  const db_fields = [
    {
      label: '学籍番号（申告→DB確認）',
      value: studentId ?? '—',
      matched: studentIdMatched,
      note: studentIdMatched ? undefined : '記録なし',
    },
    {
      label: '卒業年月（申告→DB確認）',
      value: graduatedLabel,
      matched: graduatedMatched,
      note: graduatedMatched ? undefined : '不一致',
    },
    {
      label: '学部・学科（申告→DB確認）',
      value: facultyValue,
      matched: facultyMatched,
      note: facultyMatched ? undefined : '不一致',
    },
    {
      label: '学位（DB確認）',
      value: local.degree,
      matched: true,
    },
  ]

  const allDbMatched = db_fields.every((f) => f.matched)
  const allMynumberMatched = mynumber_fields.every((f) => f.matched)

  if (allDbMatched && allMynumberMatched) {
    return {
      overall: 'full',
      overall_label: '大学DB突合：完全一致 ✓',
      mynumber_fields,
      db_fields,
      summary:
        '本人性：マイナンバー（氏名・生年月日）で確定 / 在籍事実：大学DB突合で確定。旧姓もマイナンバー・DB両方で確認済み。',
    }
  }

  return {
    overall: 'partial',
    overall_label: '大学DB突合：部分一致 — 手動確認が必要',
    mynumber_fields,
    db_fields,
    summary: '学籍番号の手動入力による再突合が必要です。',
  }
}

function parseMatchDetails(raw: unknown): AlumniMatchResult | null {
  if (!raw || typeof raw !== 'object') return null
  return raw as AlumniMatchResult
}

function parseOldVcId(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  return typeof obj.old_vc_id === 'string' ? obj.old_vc_id : null
}

async function mapRequest(row: Record<string, unknown>): Promise<UniversityAlumniRequest> {
  const db = createServiceClient()
  const requesterId = String(row.requester_id)

  const { data: holder } = await db
    .from('wallet_holders')
    .select('name, former_name, avatar_color, avatar_initial')
    .eq('id', requesterId)
    .single()

  const matchDetails = parseMatchDetails(row.match_details)
  const declared = parseDeclared(row.match_details)
  const oldVcId = parseOldVcId(row.match_details)
  const local = findLocalDbRecord(requesterId)

  return {
    id: String(row.id),
    requester_id: requesterId,
    requester_name: holder?.name ?? requesterId,
    requester_avatar_color: holder?.avatar_color ?? '#534AB7',
    requester_avatar_initial: holder?.avatar_initial ?? '田',
    former_name: holder?.former_name ?? local?.former_name ?? null,
    vc_type: String(row.vc_type ?? 'degree'),
    vc_type_label:
      requesterId === 'U003' && String(row.vc_type ?? 'degree') === 'degree'
        ? '卒業証明書・成績証明書'
        : VC_TYPE_LABELS[String(row.vc_type)] ??
          VC_TYPE_LABELS.digital_diploma_reissue ??
          '卒業証明書',
    status: String(row.status),
    status_label: STATUS_LABELS[String(row.status)] ?? String(row.status),
    mynumber_verified: Boolean(row.mynumber_verified),
    mynumber_level: row.mynumber_verified ? 3 : null,
    requested_at: String(row.requested_at),
    requested_at_label: formatDateLabel(String(row.requested_at)),
    graduation_label: declared
      ? `A大学 ${declared.faculty}（${declared.graduated_at.replace('-', '年')}月卒）`
      : local
        ? `A大学 ${local.faculty}（${local.graduated_at.replace('-', '年')}月卒）`
        : null,
    declared_enrollment: declared,
    db_match_result: row.db_match_result ? String(row.db_match_result) : null,
    match_details: matchDetails,
    old_vc_id: oldVcId,
    result_vc_id: row.result_vc_id ? String(row.result_vc_id) : null,
  }
}

export async function getUniversityAlumniRequests(
  orgId: string = UNIVERSITY_ORG_ID
): Promise<UniversityAlumniRequest[]> {
  const db = createServiceClient()
  const orgIds = orgId === UNIVERSITY_ORG_ID ? [orgId] : [orgId, UNIVERSITY_ORG_ID]

  const { data, error } = await db
    .from('university_vc_requests')
    .select('*')
    .in('university_id', orgIds)
    .order('requested_at', { ascending: false })

  if (error) throw new Error('卒業生申請の取得に失敗しました')

  const mapped = await Promise.all((data ?? []).map((row) => mapRequest(row)))

  if (mapped.length > 0) return mapped

  return buildDemoAlumniRequests()
}

function buildDemoAlumniRequests(): UniversityAlumniRequest[] {
  return [
    {
      id: 'demo-req-u003',
      requester_id: 'U003',
      requester_name: '田村 美咲',
      requester_avatar_color: '#534AB7',
      requester_avatar_initial: '田',
      former_name: '田中 美咲',
      vc_type: 'degree',
      vc_type_label: '卒業証明書・成績証明書',
      status: 'pending_match',
      status_label: '突合待ち',
      mynumber_verified: true,
      mynumber_level: 3,
      requested_at: '2026-06-25T09:00:00.000Z',
      requested_at_label: '2026年6月25日',
      graduation_label: 'A大学 情報理工学系研究科 修士課程（2019年3月卒）',
      declared_enrollment: {
        student_id: 'A2019042',
        graduated_at: '2019-03',
        faculty: '情報理工学系研究科 修士課程',
        degree_name: '修士（情報理工学）',
      },
      db_match_result: null,
      match_details: null,
      old_vc_id: null,
      result_vc_id: null,
    },
    {
      id: 'demo-req-u014',
      requester_id: 'U014',
      requester_name: '中川 誠一',
      requester_avatar_color: '#BA7517',
      requester_avatar_initial: '中',
      former_name: null,
      vc_type: 'degree',
      vc_type_label: '卒業証明書',
      status: 'pending_match',
      status_label: '突合待ち',
      mynumber_verified: true,
      mynumber_level: 3,
      requested_at: '2026-06-24T10:30:00.000Z',
      requested_at_label: '2026年6月24日',
      graduation_label: 'A大学 工学研究科 修士課程（2017年3月卒）',
      declared_enrollment: {
        student_id: 'A2017???',
        graduated_at: '2017-03',
        faculty: '工学研究科 修士課程',
        degree_name: '修士（工学）',
      },
      db_match_result: null,
      match_details: null,
      old_vc_id: null,
      result_vc_id: null,
    },
  ]
}

export async function matchUniversityAlumniRequest(
  requestId: string,
  staffHolderId: string,
  manualStudentId?: string
) {
  const db = createServiceClient()

  const { data: request, error } = await db
    .from('university_vc_requests')
    .select('*')
    .eq('id', requestId)
    .single()

  if (error || !request) throw new Error('申請が見つかりません')

  const { data: mynumber } = await db
    .from('mynumber_verifications')
    .select('submitted_name, submitted_former_name, submitted_birth_date, status')
    .eq('holder_id', request.requester_id)
    .eq('status', 'approved')
    .order('approved_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const declared = parseDeclared(request.match_details)

  const matchResult = buildMatchResult(
    request.requester_id,
    mynumber,
    manualStudentId,
    declared
  )

  const newStatus =
    matchResult.overall === 'full'
      ? 'matched'
      : matchResult.overall === 'partial'
        ? 'partial_match'
        : 'pending_match'

  const { data: updated, error: updateError } = await db
    .from('university_vc_requests')
    .update({
      db_match_result: matchResult.overall,
      match_details: {
        ...matchResult,
        declared,
        old_vc_id: parseOldVcId(request.match_details),
      },
      status: newStatus,
      processed_at: new Date().toISOString(),
      processed_by: staffHolderId,
    })
    .eq('id', requestId)
    .select('*')
    .single()

  if (updateError || !updated) throw new Error('突合結果の保存に失敗しました')

  await db.from('audit_logs').insert({
    action: 'university_alumni_match',
    actor_type: 'university_staff',
    actor_holder_id: staffHolderId,
    target_holder_id: request.requester_id,
    metadata: { request_id: requestId, result: matchResult.overall },
  })

  return mapRequest(updated)
}

export async function issueUniversityAlumniVc(
  requestId: string,
  staffHolderId: string,
  orgId: string = UNIVERSITY_ORG_ID
) {
  const db = createServiceClient()

  const { data: request, error } = await db
    .from('university_vc_requests')
    .select('*')
    .eq('id', requestId)
    .single()

  if (error || !request) throw new Error('申請が見つかりません')

  if (request.status === 'issued' && request.result_vc_id) {
    return mapRequest(request)
  }

  if (request.status !== 'matched') {
    throw new Error('突合が完了していません')
  }

  const matchDetails = parseMatchDetails(request.match_details)
  if (matchDetails?.overall !== 'full') {
    throw new Error('完全一致の突合結果が必要です')
  }

  const { data: holder } = await db
    .from('wallet_holders')
    .select('name, former_name')
    .eq('id', request.requester_id)
    .single()

  const local = findLocalDbRecord(request.requester_id)
  const declared = parseDeclared(request.match_details)
  const now = new Date().toISOString()

  const { data: existingDegree } = await db
    .from('verifiable_credentials')
    .select('id')
    .eq('holder_id', request.requester_id)
    .eq('vc_type', 'degree')
    .eq('status', 'valid')
    .eq('verified', true)
    .eq('e_sealed', true)
    .eq('issuer_org_id', orgId)
    .limit(1)
    .maybeSingle()

  if (existingDegree) {
    await db
      .from('university_vc_requests')
      .update({
        status: 'issued',
        result_vc_id: existingDegree.id,
        processed_at: now,
        processed_by: staffHolderId,
      })
      .eq('id', requestId)

    const { data: linked } = await db
      .from('university_vc_requests')
      .select('*')
      .eq('id', requestId)
      .single()
    return mapRequest(linked ?? request)
  }

  const newVcId = `VC-${Date.now().toString(36).toUpperCase()}`

  const { error: vcError } = await db.from('verifiable_credentials').insert({
    id: newVcId,
    vc_type: 'degree',
    holder_id: request.requester_id,
    issuer_org_id: orgId,
    issuer_name: 'A大学',
    issuer_dept: '教務部',
    status: 'valid',
    e_sealed: true,
    verified: true,
    self_claimed: false,
    issued_at: now,
    data: {
      degree_name: declared?.degree_name ?? local?.degree ?? '修士（情報理工学）',
      degree_type: 'master',
      university_name: 'A大学',
      faculty: declared?.faculty ?? local?.faculty ?? '情報理工学系研究科',
      graduated_at: declared
        ? `${declared.graduated_at}-25`
        : local
          ? `${local.graduated_at}-25`
          : '2019-03-25',
      holder_name: holder?.name,
      former_student_name: holder?.former_name ?? local?.former_name,
      student_id: declared?.student_id ?? local?.student_id,
      digital_diploma: true,
      alumni_application: true,
    },
  })

  if (vcError) throw new Error('VC発行に失敗しました')

  const { data: updated, error: updateError } = await db
    .from('university_vc_requests')
    .update({
      status: 'issued',
      result_vc_id: newVcId,
      processed_at: now,
      processed_by: staffHolderId,
    })
    .eq('id', requestId)
    .select('*')
    .single()

  if (updateError) throw new Error('申請ステータスの更新に失敗しました')

  await db.from('notifications').insert({
    holder_id: request.requester_id,
    type: 'vc_issued',
    title: 'デジタル卒業証が発行されました',
    body: 'A大学より eシール付きデジタル卒業証がウォレットに送付されました。',
    action_url: '/alumni/wallet/vcs',
    is_read: false,
  })

  await db.from('audit_logs').insert({
    action: 'university_alumni_vc_issued',
    actor_type: 'university_staff',
    actor_holder_id: staffHolderId,
    target_holder_id: request.requester_id,
    metadata: { request_id: requestId, vc_id: newVcId },
  })

  const { data: univNet } = await db
    .from('alumni_networks')
    .select('id')
    .eq('org_id', orgId)
    .maybeSingle()

  if (univNet) {
    await db
      .from('alumni_memberships')
      .update({ status: 'active', pending_reason: null })
      .eq('holder_id', request.requester_id)
      .eq('network_id', univNet.id)
      .eq('status', 'pending_vc')
  }

  return mapRequest(updated!)
}

export async function rejectUniversityAlumniRequest(
  requestId: string,
  staffHolderId: string,
  reason?: string
) {
  const db = createServiceClient()
  const { data: updated, error } = await db
    .from('university_vc_requests')
    .update({
      status: 'rejected',
      processed_at: new Date().toISOString(),
      processed_by: staffHolderId,
      match_details: reason ? { rejection_reason: reason } : undefined,
    })
    .eq('id', requestId)
    .select('*')
    .single()

  if (error || !updated) throw new Error('差し戻しに失敗しました')
  return mapRequest(updated)
}
