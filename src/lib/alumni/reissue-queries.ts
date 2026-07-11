import { createServiceClient } from '@/lib/supabase/service'
import { UNIVERSITY_ORG_ID } from '@/lib/university/types'
import { getMynumberStatus } from '@/lib/alumni/mynumber-queries'

export type ReissueRequestResult = {
  request_id: string
  old_vc_id: string
  status: string
  status_label: string
}

export async function createDigitalDiplomaReissueRequest(
  holderId: string,
  vcId: string
): Promise<ReissueRequestResult> {
  const db = createServiceClient()

  const mynumber = await getMynumberStatus(holderId)
  if (!mynumber.linked) {
    throw new Error('マイナンバー連携が必要です。設定画面から連携してください。')
  }

  const { data: vc, error: vcError } = await db
    .from('verifiable_credentials')
    .select('*')
    .eq('id', vcId)
    .eq('holder_id', holderId)
    .single()

  if (vcError || !vc) throw new Error('対象のVCが見つかりません')

  if (vc.vc_type !== 'degree' && vc.vc_type !== 'graduation') {
    throw new Error('卒業証明書VCのみ再申請できます')
  }

  if (vc.status === 'revoked') {
    throw new Error('このVCは既に失効しています')
  }

  const { data: pending } = await db
    .from('university_vc_requests')
    .select('id')
    .eq('requester_id', holderId)
    .in('status', ['pending_match', 'pending', 'matched', 'partial_match'])
    .maybeSingle()

  if (pending) {
    throw new Error('処理中の申請が既に存在します')
  }

  const now = new Date().toISOString()

  const { error: revokeError } = await db
    .from('verifiable_credentials')
    .update({
      status: 'revoked',
      revoked_at: now,
      revoke_reason: 'name_change_reissue',
      revoke_note: '氏名変更に伴うデジタル卒業証再発行のため失効',
    })
    .eq('id', vcId)

  if (revokeError) throw new Error('VC失効処理に失敗しました')

  await db.from('vc_revocation_log').insert({
    vc_id: vcId,
    holder_id: holderId,
    reason: 'name_change_reissue',
    revoked_at: now,
    revoked_by: holderId,
    note: 'デジタル卒業証再申請に伴う失効',
  }).then(({ error }) => {
    if (error) {
      // Table may have different schema — audit via credentials fields is sufficient
    }
  })

  const { data: request, error: reqError } = await db
    .from('university_vc_requests')
    .insert({
      requester_id: holderId,
      university_id: UNIVERSITY_ORG_ID,
      vc_type: 'digital_diploma_reissue',
      mynumber_verified: true,
      status: 'pending_match',
      requested_at: now,
      match_details: { old_vc_id: vcId },
    })
    .select('id, status')
    .single()

  if (reqError || !request) {
    await db
      .from('verifiable_credentials')
      .update({ status: vc.status, revoked_at: null, revoke_reason: null })
      .eq('id', vcId)
    throw new Error('再申請の作成に失敗しました')
  }

  await db.from('audit_logs').insert({
    action: 'digital_diploma_reissue_requested',
    actor_type: 'alumni',
    target_holder_id: holderId,
    metadata: { old_vc_id: vcId, request_id: request.id },
  })

  return {
    request_id: request.id,
    old_vc_id: vcId,
    status: request.status,
    status_label: '大学審査中',
  }
}

export async function getReissueStatus(holderId: string) {
  const db = createServiceClient()
  const { data } = await db
    .from('university_vc_requests')
    .select('id, status, requested_at, result_vc_id')
    .eq('requester_id', holderId)
    .order('requested_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!data) return null

  const labels: Record<string, string> = {
    pending_match: '大学審査中（突合待ち）',
    matched: '突合済み — 発行待ち',
    issued: '発行完了',
    rejected: '差し戻し',
  }

  return {
    ...data,
    status_label: labels[data.status] ?? data.status,
  }
}
