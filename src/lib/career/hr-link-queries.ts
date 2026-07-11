import { createServiceClient } from '@/lib/supabase/service'
import {
  getFullCareerPayload,
  type DemoCareerPayload,
} from '@/lib/career/demo-career-payload'
import type { EnterpriseContext } from '@/lib/enterprise/get-enterprise-context'
import {
  hrLinkStoreFindByHolder,
  hrLinkStoreFindById,
  hrLinkStoreHasCompleted,
  hrLinkStoreInsert,
  hrLinkStoreListByOrg,
  hrLinkStoreUpdate,
  type HrLinkRequestRow,
  type HrLinkRequestStatus,
} from '@/lib/career/hr-link-store'

export type { HrLinkRequestStatus }

export type HrLinkRequestItem = {
  id: string
  holder_id: string
  holder_name: string
  holder_department: string | null
  org_id: string
  requester_holder_id: string
  requester_name: string
  status: HrLinkRequestStatus
  requested_at: string
  masked_at: string | null
  completed_at: string | null
  processed_by_holder_id: string | null
  processed_by_name: string | null
  badge_vc_id: string | null
  preview?: DemoCareerPayload | null
}

function portfolioActionUrl(holderId: string) {
  return holderId === 'U004' ? '/enterprise/portal' : '/alumni/wallet/portfolio'
}

function vcsActionUrl(holderId: string) {
  return holderId === 'U004' ? '/enterprise/portal' : '/alumni/wallet/vcs'
}

async function loadHolderNames(ids: string[]) {
  const unique = Array.from(new Set(ids.filter(Boolean)))
  if (unique.length === 0) return new Map<string, { name: string; department: string | null }>()

  const db = createServiceClient()
  const { data } = await db
    .from('wallet_holders')
    .select('id, name, department')
    .in('id', unique)

  return new Map(
    (data ?? []).map((h) => [
      h.id as string,
      { name: h.name as string, department: h.department as string | null },
    ])
  )
}

function toItem(
  row: HrLinkRequestRow,
  holders: Map<string, { name: string; department: string | null }>,
  preview?: DemoCareerPayload | null
): HrLinkRequestItem {
  const holder = holders.get(row.holder_id)
  const requester = holders.get(row.requester_holder_id)
  const processor = row.processed_by_holder_id
    ? holders.get(row.processed_by_holder_id)
    : null

  return {
    id: row.id,
    holder_id: row.holder_id,
    holder_name: holder?.name ?? row.holder_id,
    holder_department: holder?.department ?? null,
    org_id: row.org_id,
    requester_holder_id: row.requester_holder_id,
    requester_name: requester?.name ?? row.requester_holder_id,
    status: row.status,
    requested_at: row.requested_at,
    masked_at: row.masked_at,
    completed_at: row.completed_at,
    processed_by_holder_id: row.processed_by_holder_id,
    processed_by_name: processor?.name ?? null,
    badge_vc_id: row.badge_vc_id,
    preview: preview ?? null,
  }
}

export async function getActiveHrLinkRequest(holderId: string) {
  return hrLinkStoreFindByHolder(holderId, ['pending', 'masked'])
}

export async function hasCompletedHrLinkRequest(holderId: string) {
  return hrLinkStoreHasCompleted(holderId)
}

export async function getHrLinkPreview(holderId: string): Promise<DemoCareerPayload | null> {
  return getFullCareerPayload(holderId)
}

export async function createHrLinkRequest(
  holderId: string,
  requesterHolderId: string,
  orgId: string
) {
  const existing = await getActiveHrLinkRequest(holderId)
  if (existing) {
    throw new Error('処理中のHR連携依頼が既にあります')
  }

  if (await hasCompletedHrLinkRequest(holderId)) {
    throw new Error('最新データは既に反映済みです')
  }

  const row = await hrLinkStoreInsert({
    holder_id: holderId,
    org_id: orgId,
    requester_holder_id: requesterHolderId,
    status: 'pending',
  })

  const holders = await loadHolderNames([holderId, requesterHolderId])
  const item = toItem(row, holders)

  const db = createServiceClient()
  await db.from('notifications').insert({
    holder_id: holderId,
    type: 'hr_link_requested',
    title: 'HR最新データの還元依頼を送信しました',
    body: '人事部門（佐々木 恵）での処理をお待ちください',
    data: { request_id: item.id },
    is_read: false,
    action_url: portfolioActionUrl(holderId),
  })

  return item
}

export async function listHrLinkRequestsForOrg(
  orgId: string,
  status?: HrLinkRequestStatus | null
) {
  let rows = await hrLinkStoreListByOrg(orgId)
  if (status) {
    rows = rows.filter((r) => r.status === status)
  }

  const holderIds = rows.flatMap((r) => [
    r.holder_id,
    r.requester_holder_id,
    r.processed_by_holder_id ?? '',
  ])
  const holders = await loadHolderNames(holderIds)

  return Promise.all(
    rows.map(async (row) => {
      const preview =
        row.status === 'masked' ? await getHrLinkPreview(row.holder_id) : null
      return toItem(row, holders, preview)
    })
  )
}

/** ③ HRシステム連携実行 + AIマスク */
export async function applyAiMaskToHrLinkRequest(
  ctx: EnterpriseContext,
  requestId: string
) {
  const row = await hrLinkStoreFindById(requestId, ctx.orgId)
  if (!row) throw new Error('依頼が見つかりません')
  if (row.status !== 'pending') {
    throw new Error('この依頼はHR連携実行できません')
  }

  const now = new Date().toISOString()
  const updated = await hrLinkStoreUpdate(requestId, {
    status: 'masked',
    masked_at: now,
    processed_by_holder_id: ctx.holderId,
  })
  if (!updated) throw new Error('AIマスク処理の更新に失敗しました')

  const db = createServiceClient()
  await db.from('notifications').insert({
    holder_id: row.holder_id,
    type: 'hr_link_masked',
    title: 'HRデータのAIマスク処理が完了しました',
    body: '人事部門が連携内容を確認中です',
    data: { request_id: requestId },
    is_read: false,
    action_url: portfolioActionUrl(row.holder_id),
  })

  const holders = await loadHolderNames([
    row.holder_id,
    row.requester_holder_id,
    ctx.holderId,
  ])
  const preview = await getHrLinkPreview(row.holder_id)
  return toItem(updated, holders, preview)
}

async function nextVcIdForHolder(
  db: ReturnType<typeof createServiceClient>,
  holderId: string
) {
  const { count } = await db
    .from('verifiable_credentials')
    .select('*', { count: 'exact', head: true })
    .eq('holder_id', holderId)
  return `VC-${holderId}-${String((count ?? 0) + 1).padStart(3, '0')}`
}

async function syncCareerRecords(holderId: string) {
  const payload = getFullCareerPayload(holderId)
  if (!payload) {
    throw new Error('この従業員向けのHRキャリアデータが定義されていません')
  }

  const db = createServiceClient()
  const { data: existing } = await db
    .from('career_records')
    .select('id')
    .eq('holder_id', holderId)

  const existingIds = (existing ?? []).map((r) => r.id as string)
  if (existingIds.length > 0) {
    await db.from('career_awards').delete().in('career_id', existingIds)
    await db.from('career_evaluations').delete().in('career_id', existingIds)
    await db.from('career_projects').delete().in('career_id', existingIds)
    await db.from('career_records').delete().eq('holder_id', holderId)
  }

  for (const rec of payload.records) {
    const { error: recError } = await db.from('career_records').insert({
      id: rec.id,
      holder_id: holderId,
      org_id: rec.org_id,
      org_name: rec.org_name,
      department: rec.department,
      position: rec.position,
      start_date: rec.start_date,
      end_date: rec.end_date,
      hr_link_status: 'linked',
    })
    if (recError) throw new Error('キャリア記録の保存に失敗しました')

    if (rec.projects.length > 0) {
      await db.from('career_projects').insert(
        rec.projects.map((p) => ({
          id: p.id,
          career_id: rec.id,
          name: p.name,
          period: p.period,
          role: p.role,
          team_size: p.team_size,
          skill_tags: p.skill_tags,
          sort_order: p.sort_order,
        }))
      )
    }

    if (rec.evaluations.length > 0) {
      await db.from('career_evaluations').insert(
        rec.evaluations.map((e) => ({
          id: e.id,
          career_id: rec.id,
          period: e.period,
          rating: e.rating,
          summary: e.summary,
          ai_masked: true,
          sort_order: e.sort_order,
        }))
      )
    }

    if (rec.awards.length > 0) {
      await db.from('career_awards').insert(
        rec.awards.map((a) => ({
          id: a.id,
          career_id: rec.id,
          name: a.name,
          issued_at: a.issued_at,
          issuer_dept: a.issuer_dept,
          vc_issued: false,
          vc_id: null,
        }))
      )
    }
  }
}

/** ④ 連携許諾・ウォレット還元（⑤ 最新データ到着） */
export async function completeHrLinkRequest(
  ctx: EnterpriseContext,
  requestId: string
) {
  const row = await hrLinkStoreFindById(requestId, ctx.orgId)
  if (!row) throw new Error('依頼が見つかりません')
  if (row.status !== 'masked') {
    throw new Error('HR連携・AIマスク後に連携許諾を実行してください')
  }

  await syncCareerRecords(row.holder_id)

  const now = new Date().toISOString()
  const updated = await hrLinkStoreUpdate(requestId, {
    status: 'completed',
    completed_at: now,
    processed_by_holder_id: ctx.holderId,
  })
  if (!updated) throw new Error('還元完了の更新に失敗しました')

  const db = createServiceClient()
  await db.from('notifications').insert({
    holder_id: row.holder_id,
    type: 'hr_link_completed',
    title: '最新キャリアデータがウォレットに届きました',
    body: 'HR連携による最新データの還元が完了しました',
    data: { request_id: requestId },
    is_read: false,
    action_url: portfolioActionUrl(row.holder_id),
  })

  const holders = await loadHolderNames([
    row.holder_id,
    row.requester_holder_id,
    ctx.holderId,
  ])
  return toItem(updated, holders)
}

export async function issueHrAwardBadge(
  ctx: EnterpriseContext,
  requestId: string
) {
  const row = await hrLinkStoreFindById(requestId, ctx.orgId)
  if (!row) throw new Error('依頼が見つかりません')
  if (row.status !== 'completed') {
    throw new Error('キャリアデータ還元完了後にバッジを発行してください')
  }
  if (row.badge_vc_id) {
    throw new Error('表彰バッジは既に発行済みです')
  }

  const db = createServiceClient()
  const { data: careerRows } = await db
    .from('career_records')
    .select('id')
    .eq('holder_id', row.holder_id)

  const careerIds = (careerRows ?? []).map((r) => r.id as string)
  let targetAward: {
    id: string
    name: string
    issued_at: string | null
    issuer_dept: string | null
    vc_issued: boolean
  } | null = null

  if (careerIds.length > 0) {
    const { data: awards } = await db
      .from('career_awards')
      .select('id, name, issued_at, issuer_dept, vc_issued')
      .in('career_id', careerIds)
      .order('issued_at', { ascending: false })
      .limit(1)
    targetAward = awards?.[0] ?? null
  }

  const now = new Date().toISOString()
  let badgeVcId: string | null = null

  if (targetAward && !targetAward.vc_issued) {
    badgeVcId = await nextVcIdForHolder(db, row.holder_id)
    await db.from('verifiable_credentials').insert({
      id: badgeVcId,
      vc_type: 'badge',
      holder_id: row.holder_id,
      issuer_name: '株式会社GHI',
      issuer_dept: '人事部',
      issuer_person: ctx.name,
      status: 'valid',
      issued_at: now,
      e_sealed: false,
      proof_type: 'OpenBadgesV3',
      verified: true,
      self_claimed: false,
      data: {
        badge_type: 'award',
        award_name: targetAward.name,
        issuer_dept: targetAward.issuer_dept,
        issued_at: targetAward.issued_at,
      },
    })
    await db
      .from('career_awards')
      .update({ vc_issued: true, vc_id: badgeVcId })
      .eq('id', targetAward.id)
  }

  const updated = await hrLinkStoreUpdate(requestId, {
    badge_vc_id: badgeVcId ?? 'none',
    processed_by_holder_id: ctx.holderId,
  })
  if (!updated) throw new Error('バッジ発行記録の更新に失敗しました')

  if (badgeVcId && targetAward) {
    await db.from('notifications').insert({
      holder_id: row.holder_id,
      type: 'hr_badge_issued',
      title: '表彰バッジVCが発行されました',
      body: targetAward.name,
      data: { request_id: requestId, vc_id: badgeVcId },
      is_read: false,
      action_url: vcsActionUrl(row.holder_id),
    })
  }

  const holders = await loadHolderNames([
    row.holder_id,
    row.requester_holder_id,
    ctx.holderId,
  ])
  return toItem(updated, holders)
}
