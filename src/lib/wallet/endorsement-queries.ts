import { createClient } from '@/lib/supabase/server'
import { formatIssuedAt, getVcTitle } from '@/lib/vc/utils'

type EndorsementVcRow = {
  id: string
  vc_type: string
  issuer_name: string
  issuer_person: string | null
  issued_at: string | null
  status: string
  data: Record<string, unknown> | null
}

export type ReceivedEndorsement = {
  id: string
  title: string
  endorser_name: string
  endorser_org: string
  activity_name: string
  activity_period: string | null
  issued_at_label: string
  is_public: boolean
  status: string
}

function mapEndorsement(vc: EndorsementVcRow): ReceivedEndorsement {
  const data = (vc.data ?? {}) as Record<string, unknown>
  const endorserName =
    typeof data.endorser_name === 'string' ? data.endorser_name : vc.issuer_person ?? '—'
  const endorserOrg =
    typeof data.endorser_org === 'string' ? data.endorser_org : vc.issuer_name

  return {
    id: vc.id,
    title: getVcTitle(vc.vc_type, data),
    endorser_name: endorserName,
    endorser_org: endorserOrg,
    activity_name:
      typeof data.activity_name === 'string' ? data.activity_name : 'エンドースメント',
    activity_period:
      typeof data.activity_period === 'string' ? data.activity_period : null,
    issued_at_label: formatIssuedAt(vc.issued_at),
    is_public: data.is_public !== false,
    status: vc.status,
  }
}

export async function getReceivedEndorsements(holderId: string) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('verifiable_credentials')
    .select('id, vc_type, issuer_name, issuer_person, issued_at, status, data')
    .eq('holder_id', holderId)
    .eq('vc_type', 'endorsement')
    .eq('status', 'valid')
    .order('issued_at', { ascending: false })

  if (error) {
    throw new Error('エンドースの取得に失敗しました')
  }

  return (data ?? []).map((row) => mapEndorsement(row as EndorsementVcRow))
}

export async function updateEndorsementVisibility(
  holderId: string,
  vcId: string,
  isPublic: boolean
) {
  const supabase = await createClient()

  const { data: vc, error: findError } = await supabase
    .from('verifiable_credentials')
    .select('id, holder_id, vc_type, status, data')
    .eq('id', vcId)
    .maybeSingle()

  if (findError || !vc) {
    throw new Error('エンドースが見つかりません')
  }

  if (vc.holder_id !== holderId || vc.vc_type !== 'endorsement') {
    throw new Error('アクセス権限がありません')
  }

  if (vc.status !== 'valid') {
    throw new Error('このエンドースは変更できません')
  }

  const data = { ...((vc.data ?? {}) as Record<string, unknown>), is_public: isPublic }

  const { data: updated, error } = await supabase
    .from('verifiable_credentials')
    .update({ data })
    .eq('id', vcId)
    .select('id, vc_type, issuer_name, issuer_person, issued_at, status, data')
    .single()

  if (error) {
    throw new Error('公開設定の更新に失敗しました')
  }

  return mapEndorsement(updated as EndorsementVcRow)
}

export async function deleteReceivedEndorsement(holderId: string, vcId: string) {
  const supabase = await createClient()

  const { data: vc, error: findError } = await supabase
    .from('verifiable_credentials')
    .select('id, holder_id, vc_type, status')
    .eq('id', vcId)
    .maybeSingle()

  if (findError || !vc) {
    throw new Error('エンドースが見つかりません')
  }

  if (vc.holder_id !== holderId || vc.vc_type !== 'endorsement') {
    throw new Error('アクセス権限がありません')
  }

  const { error } = await supabase
    .from('verifiable_credentials')
    .update({ status: 'revoked' })
    .eq('id', vcId)

  if (error) {
    throw new Error('エンドースの削除に失敗しました')
  }

  return { id: vcId }
}
