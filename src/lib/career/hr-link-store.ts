import { randomUUID } from 'crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { createServiceClient } from '@/lib/supabase/service'

export type HrLinkRequestStatus = 'pending' | 'masked' | 'completed' | 'rejected'

export type HrLinkRequestRow = {
  id: string
  holder_id: string
  org_id: string
  requester_holder_id: string
  status: HrLinkRequestStatus
  requested_at: string
  masked_at: string | null
  completed_at: string | null
  processed_by_holder_id: string | null
  badge_vc_id: string | null
}

const STORE_DIR = join(process.cwd(), '.demo')
const STORE_FILE = join(STORE_DIR, 'hr-link-requests.json')

let useLocalStore: boolean | null = null

function isMissingTableError(message: string) {
  return (
    message.includes('hr_link_requests') &&
    (message.includes('does not exist') || message.includes('Could not find'))
  )
}

function readLocalRows(): HrLinkRequestRow[] {
  try {
    if (!existsSync(STORE_FILE)) return []
    return JSON.parse(readFileSync(STORE_FILE, 'utf8')) as HrLinkRequestRow[]
  } catch {
    return []
  }
}

function writeLocalRows(rows: HrLinkRequestRow[]) {
  mkdirSync(STORE_DIR, { recursive: true })
  writeFileSync(STORE_FILE, JSON.stringify(rows, null, 2), 'utf8')
}

async function detectStoreMode() {
  if (useLocalStore !== null) return useLocalStore

  const db = createServiceClient()
  const { error } = await db.from('hr_link_requests').select('id').limit(1)
  if (error && isMissingTableError(error.message)) {
    useLocalStore = true
  } else {
    useLocalStore = false
  }
  return useLocalStore
}

export async function hrLinkStoreInsert(
  row: Omit<HrLinkRequestRow, 'id' | 'requested_at' | 'masked_at' | 'completed_at' | 'processed_by_holder_id' | 'badge_vc_id'> & {
    id?: string
    requested_at?: string
  }
): Promise<HrLinkRequestRow> {
  const record: HrLinkRequestRow = {
    id: row.id ?? randomUUID(),
    holder_id: row.holder_id,
    org_id: row.org_id,
    requester_holder_id: row.requester_holder_id,
    status: row.status,
    requested_at: row.requested_at ?? new Date().toISOString(),
    masked_at: null,
    completed_at: null,
    processed_by_holder_id: null,
    badge_vc_id: null,
  }

  if (await detectStoreMode()) {
    const rows = readLocalRows()
    rows.unshift(record)
    writeLocalRows(rows)
    return record
  }

  const db = createServiceClient()
  const { data, error } = await db.from('hr_link_requests').insert(record).select('*').single()
  if (error) {
    if (isMissingTableError(error.message)) {
      useLocalStore = true
      return hrLinkStoreInsert(row)
    }
    throw error
  }
  return data as HrLinkRequestRow
}

export async function hrLinkStoreUpdate(
  id: string,
  patch: Partial<HrLinkRequestRow>
): Promise<HrLinkRequestRow | null> {
  if (await detectStoreMode()) {
    const rows = readLocalRows()
    const idx = rows.findIndex((r) => r.id === id)
    if (idx === -1) return null
    rows[idx] = { ...rows[idx], ...patch }
    writeLocalRows(rows)
    return rows[idx]
  }

  const db = createServiceClient()
  const { data, error } = await db
    .from('hr_link_requests')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single()

  if (error) {
    if (isMissingTableError(error.message)) {
      useLocalStore = true
      return hrLinkStoreUpdate(id, patch)
    }
    throw error
  }
  return data as HrLinkRequestRow
}

export async function hrLinkStoreFindByHolder(
  holderId: string,
  statuses?: HrLinkRequestStatus[]
): Promise<HrLinkRequestRow | null> {
  if (await detectStoreMode()) {
    const rows = readLocalRows().filter((r) => r.holder_id === holderId)
    const filtered = statuses ? rows.filter((r) => statuses.includes(r.status)) : rows
    return filtered.sort((a, b) => b.requested_at.localeCompare(a.requested_at))[0] ?? null
  }

  const db = createServiceClient()
  let query = db
    .from('hr_link_requests')
    .select('*')
    .eq('holder_id', holderId)
    .order('requested_at', { ascending: false })
    .limit(1)

  if (statuses?.length) {
    query = query.in('status', statuses)
  }

  const { data, error } = await query.maybeSingle()
  if (error) {
    if (isMissingTableError(error.message)) {
      useLocalStore = true
      return hrLinkStoreFindByHolder(holderId, statuses)
    }
    throw error
  }
  return (data as HrLinkRequestRow | null) ?? null
}

export async function hrLinkStoreListByOrg(
  orgId: string
): Promise<HrLinkRequestRow[]> {
  if (await detectStoreMode()) {
    return readLocalRows()
      .filter(
        (r) =>
          r.org_id === orgId &&
          (r.status === 'pending' ||
            r.status === 'masked' ||
            (r.status === 'completed' && !r.badge_vc_id))
      )
      .sort((a, b) => b.requested_at.localeCompare(a.requested_at))
  }

  const db = createServiceClient()
  const { data, error } = await db
    .from('hr_link_requests')
    .select('*')
    .eq('org_id', orgId)
    .order('requested_at', { ascending: false })

  if (error) {
    if (isMissingTableError(error.message)) {
      useLocalStore = true
      return hrLinkStoreListByOrg(orgId)
    }
    throw error
  }

  return ((data ?? []) as HrLinkRequestRow[]).filter(
    (row) =>
      row.status === 'pending' ||
      row.status === 'masked' ||
      (row.status === 'completed' && !row.badge_vc_id)
  )
}

export async function hrLinkStoreFindById(
  id: string,
  orgId?: string
): Promise<HrLinkRequestRow | null> {
  if (await detectStoreMode()) {
    const row = readLocalRows().find((r) => r.id === id) ?? null
    if (!row) return null
    if (orgId && row.org_id !== orgId) return null
    return row
  }

  const db = createServiceClient()
  let query = db.from('hr_link_requests').select('*').eq('id', id)
  if (orgId) query = query.eq('org_id', orgId)
  const { data, error } = await query.maybeSingle()
  if (error) {
    if (isMissingTableError(error.message)) {
      useLocalStore = true
      return hrLinkStoreFindById(id, orgId)
    }
    throw error
  }
  return (data as HrLinkRequestRow | null) ?? null
}

export async function hrLinkStoreHasCompleted(holderId: string): Promise<boolean> {
  if (await detectStoreMode()) {
    return readLocalRows().some(
      (r) => r.holder_id === holderId && r.status === 'completed'
    )
  }

  const db = createServiceClient()
  const { data, error } = await db
    .from('hr_link_requests')
    .select('id')
    .eq('holder_id', holderId)
    .eq('status', 'completed')
    .limit(1)
    .maybeSingle()

  if (error) {
    if (isMissingTableError(error.message)) {
      useLocalStore = true
      return hrLinkStoreHasCompleted(holderId)
    }
    throw error
  }
  return Boolean(data)
}

export async function hrLinkStoreDeleteByHolders(holderIds: string[]) {
  if (await detectStoreMode()) {
    writeLocalRows(readLocalRows().filter((r) => !holderIds.includes(r.holder_id)))
    return
  }

  const db = createServiceClient()
  const { error } = await db.from('hr_link_requests').delete().in('holder_id', holderIds)
  if (error && isMissingTableError(error.message)) {
    useLocalStore = true
    await hrLinkStoreDeleteByHolders(holderIds)
  }
}

export function hrLinkStoreResetMode() {
  useLocalStore = null
}
