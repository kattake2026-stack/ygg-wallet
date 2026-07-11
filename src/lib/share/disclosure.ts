import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { disclosureItemLabel } from '@/lib/share/disclosure-items'

export type DisclosureRequestRow = {
  id: string
  config_id: string
  holder_id: string
  requester_name: string
  requester_org: string
  requester_email: string
  requested_items: string[]
  message: string
  status: string
  responded_at: string | null
  response_note: string | null
  approved_items: string[] | null
  expires_at: string | null
  created_at: string
  updated_at: string
}

export type DisclosureRequestItem = DisclosureRequestRow & {
  share_token: string | null
}

export async function getDisclosureRequests(
  holderId: string
): Promise<DisclosureRequestItem[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('disclosure_requests')
    .select('*')
    .eq('holder_id', holderId)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error('開示依頼の取得に失敗しました')
  }

  const rows = (data ?? []) as DisclosureRequestRow[]
  if (rows.length === 0) return []

  const configIds = Array.from(new Set(rows.map((r) => r.config_id)))
  const { data: configs } = await supabase
    .from('share_configs')
    .select('id, share_token')
    .in('id', configIds)

  const tokenByConfig = new Map(
    (configs ?? []).map((c) => [c.id, c.share_token as string])
  )

  return rows.map((row) => ({
    ...row,
    share_token: tokenByConfig.get(row.config_id) ?? null,
  }))
}

async function loadRequestForHolder(requestId: string, holderId: string) {
  const supabase = await createClient()
  const { data: request, error } = await supabase
    .from('disclosure_requests')
    .select('*')
    .eq('id', requestId)
    .single()

  if (error || !request) {
    throw new Error('開示依頼が見つかりません')
  }
  if (request.holder_id !== holderId) {
    throw new Error('この依頼を処理する権限がありません')
  }
  if (request.status !== 'pending') {
    throw new Error('この依頼は既に処理済みです')
  }

  const { data: config } = await supabase
    .from('share_configs')
    .select('*')
    .eq('id', request.config_id)
    .single()

  if (!config) {
    throw new Error('共有設定が見つかりません')
  }

  const { data: holder } = await supabase
    .from('wallet_holders')
    .select('name')
    .eq('id', holderId)
    .single()

  return {
    request: request as DisclosureRequestRow,
    config,
    holderName: holder?.name ?? 'ウォレット保有者',
  }
}

async function notifyRequester(
  db: ReturnType<typeof createServiceClient>,
  email: string,
  payload: {
    type: string
    title: string
    body: string
    action_url: string
    data: Record<string, unknown>
  }
) {
  const { data: account } = await db
    .from('auth_accounts')
    .select('holder_id')
    .eq('email', email.trim().toLowerCase())
    .maybeSingle()

  if (!account?.holder_id) return

  const { error } = await db.from('notifications').insert({
    holder_id: account.holder_id,
    type: payload.type,
    title: payload.title,
    body: payload.body,
    data: payload.data,
    is_read: false,
    action_url: payload.action_url,
  })

  if (error) {
    console.error('[disclosure] requester notification failed:', error)
  }
}

export async function approveDisclosureRequest(
  holderId: string,
  requestId: string,
  input: { approved_items: string[]; expires_at?: string | null }
) {
  if (input.approved_items.length === 0) {
    throw new Error('承認する項目を1つ以上選択してください')
  }

  const { request, config, holderName } = await loadRequestForHolder(
    requestId,
    holderId
  )

  const invalid = input.approved_items.filter(
    (item) => !request.requested_items.includes(item)
  )
  if (invalid.length > 0) {
    throw new Error('依頼されていない項目は承認できません')
  }

  const db = createServiceClient()
  const now = new Date().toISOString()
  const previousAllowed = (config.allowed_items ?? []) as string[]
  const newAllowed = Array.from(
    new Set([...previousAllowed, ...input.approved_items])
  )

  const { error: reqError } = await db
    .from('disclosure_requests')
    .update({
      status: 'approved',
      approved_items: input.approved_items,
      expires_at: input.expires_at ?? null,
      responded_at: now,
    })
    .eq('id', requestId)
    .eq('holder_id', holderId)
    .eq('status', 'pending')

  if (reqError) {
    throw new Error('開示依頼の承認に失敗しました')
  }

  const { error: configError } = await db
    .from('share_configs')
    .update({
      allowed_items: newAllowed,
      updated_at: now,
    })
    .eq('id', config.id)

  if (configError) {
    throw new Error('共有設定の更新に失敗しました')
  }

  await db.from('share_config_history').insert({
    config_id: config.id,
    holder_id: holderId,
    previous_allowed_items: previousAllowed,
    new_allowed_items: newAllowed,
    change_reason: `追加開示を承認（${input.approved_items.map(disclosureItemLabel).join('、')}）`,
  })

  const labels = input.approved_items.map(disclosureItemLabel).join('、')
  const verifyUrl = config.share_token
    ? `/verify/${config.share_token}`
    : '/student/wallet/share'

  await notifyRequester(db, request.requester_email, {
    type: 'disclosure_approved',
    title: `${holderName}さんが追加開示を承認しました`,
    body: `承認項目: ${labels}`,
    action_url: verifyUrl,
    data: {
      request_id: requestId,
      approved_items: input.approved_items,
      share_token: config.share_token,
    },
  })

  await db.from('audit_logs').insert({
    holder_id: holderId,
    action: 'disclosure_approved',
    resource_type: 'disclosure_request',
    resource_id: requestId,
    success: true,
    metadata: {
      approved_items: input.approved_items,
      share_token: config.share_token,
    },
  })

  return {
    success: true,
    approved_items: input.approved_items,
    share_token: config.share_token as string,
  }
}

export async function rejectDisclosureRequest(
  holderId: string,
  requestId: string,
  input: { response_note?: string }
) {
  const { request, config, holderName } = await loadRequestForHolder(
    requestId,
    holderId
  )

  const db = createServiceClient()
  const now = new Date().toISOString()
  const note = input.response_note?.trim() || '開示依頼は拒否されました'

  const { error } = await db
    .from('disclosure_requests')
    .update({
      status: 'rejected',
      response_note: note,
      responded_at: now,
    })
    .eq('id', requestId)
    .eq('holder_id', holderId)
    .eq('status', 'pending')

  if (error) {
    throw new Error('開示依頼の拒否に失敗しました')
  }

  await notifyRequester(db, request.requester_email, {
    type: 'disclosure_rejected',
    title: `${holderName}さんが追加開示依頼を拒否しました`,
    body: note,
    action_url: config.share_token
      ? `/verify/${config.share_token}`
      : '/student/wallet/share',
    data: { request_id: requestId, share_token: config.share_token },
  })

  await db.from('audit_logs').insert({
    holder_id: holderId,
    action: 'disclosure_rejected',
    resource_type: 'disclosure_request',
    resource_id: requestId,
    success: true,
    metadata: { response_note: note },
  })

  return { success: true }
}
