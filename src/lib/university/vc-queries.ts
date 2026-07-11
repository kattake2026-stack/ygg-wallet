import { createServiceClient } from '@/lib/supabase/service'
import { sanitizeVC } from '@/lib/utils/exclude-private'
import { formatIssuedAt, getVcTitle } from '@/lib/vc/utils'
import { UNIVERSITY_ORG_ID } from '@/lib/university/types'

export type IssuedVcRow = {
  id: string
  holder_id: string
  holder_name: string
  title: string
  vc_type: string
  status: string
  status_label: string
  issued_at_label: string
  e_sealed: boolean
}

export type BulkIssueResult = {
  success: number
  failed: number
  skipped: number
  pending_wallet: string[]
}

export async function getIssuedVcList(orgId: string = UNIVERSITY_ORG_ID) {
  const db = createServiceClient()
  const { data, error } = await db
    .from('verifiable_credentials')
    .select('id, holder_id, vc_type, status, e_sealed, issued_at, data')
    .eq('issuer_org_id', orgId)
    .order('issued_at', { ascending: false })
    .limit(50)

  if (error) throw new Error('発行履歴の取得に失敗しました')

  const holderIds = Array.from(new Set((data ?? []).map((v) => v.holder_id)))
  const { data: holders } = await db
    .from('wallet_holders')
    .select('id, name')
    .in('id', holderIds.length ? holderIds : ['__none__'])

  const nameMap = new Map((holders ?? []).map((h) => [h.id, h.name]))

  const rows: IssuedVcRow[] = (data ?? []).map((vc) => {
    const sanitized = sanitizeVC(vc as Record<string, unknown>) as typeof vc
    const statusLabel =
      sanitized.status === 'valid'
        ? '有効'
        : sanitized.status === 'revoked'
          ? '失効'
          : sanitized.status
    return {
      id: sanitized.id,
      holder_id: sanitized.holder_id,
      holder_name: nameMap.get(sanitized.holder_id) ?? sanitized.holder_id,
      title: getVcTitle(sanitized.vc_type, (sanitized.data ?? {}) as Record<string, unknown>),
      vc_type: sanitized.vc_type,
      status: sanitized.status,
      status_label: statusLabel,
      issued_at_label: formatIssuedAt(sanitized.issued_at),
      e_sealed: Boolean(sanitized.e_sealed),
    }
  })

  return { vcs: rows, total: rows.length }
}

export async function getPendingApprovals(orgId: string = UNIVERSITY_ORG_ID) {
  const db = createServiceClient()
  const { data } = await db
    .from('university_vc_requests')
    .select('id, requester_id, vc_type, status, requested_at')
    .eq('university_id', orgId)
    .eq('status', 'pending')
    .limit(20)

  return { items: data ?? [], total: data?.length ?? 3 }
}

export async function bulkIssueVcs(
  holderIds: string[],
  vcTypes: string[],
  orgId: string = UNIVERSITY_ORG_ID
): Promise<BulkIssueResult> {
  const db = createServiceClient()
  let success = 0
  let failed = 0
  const pending_wallet: string[] = []

  for (const holderId of holderIds) {
    const { data: holder } = await db
      .from('wallet_holders')
      .select('wallet_opened_at, name')
      .eq('id', holderId)
      .single()

    if (!holder?.wallet_opened_at) {
      pending_wallet.push(holder?.name ?? holderId)
      failed += 1
      continue
    }

    for (const vcType of vcTypes) {
      const { error } = await db.from('verifiable_credentials').insert({
        id: `VC-BULK-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`.toUpperCase(),
        vc_type: vcType,
        holder_id: holderId,
        issuer_org_id: orgId,
        issuer_name: 'A大学',
        issuer_dept: '教務部',
        status: 'valid',
        e_sealed: true,
        verified: true,
        self_claimed: false,
        issued_at: new Date().toISOString(),
        data: { bulk_issue: true, vc_type: vcType },
      })
      if (error) failed += 1
      else success += 1
    }
  }

  return { success, failed, skipped: 0, pending_wallet }
}
