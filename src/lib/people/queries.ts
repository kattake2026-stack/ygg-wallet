import { createClient } from '@/lib/supabase/server'

type HolderRow = {
  id: string
  name: string
  department: string | null
  position: string | null
  avatar_color: string | null
  avatar_initial: string | null
}

export type Contact = {
  key: string
  holder_id: string | null
  name: string
  org: string
  avatar_color: string | null
  avatar_initial: string | null
  is_wallet_holder: boolean
  sources: string[]
}

function holderOrg(holder: HolderRow): string {
  return [holder.department, holder.position].filter(Boolean).join(' · ') || '—'
}

function sourceLabel(source: string): string {
  switch (source) {
    case 'supervisor':
      return '指導教員'
    case 'vc_issuer':
      return 'VC・エンドース発行者'
    case 'endorse_history':
      return '過去の依頼先'
    default:
      return source
  }
}

export function formatContactSources(sources: string[]): string {
  return sources.map(sourceLabel).join(' / ')
}

export async function getContacts(holderId: string) {
  const supabase = await createClient()

  const holderIdSet = new Set<string>()
  const sourceByHolderId = new Map<string, Set<string>>()
  const externalByName = new Map<
    string,
    { name: string; org: string; sources: Set<string> }
  >()

  const addHolder = (id: string, source: string) => {
    holderIdSet.add(id)
    if (!sourceByHolderId.has(id)) sourceByHolderId.set(id, new Set())
    sourceByHolderId.get(id)!.add(source)
  }

  const addExternal = (name: string, org: string, source: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (!externalByName.has(trimmed)) {
      externalByName.set(trimmed, { name: trimmed, org, sources: new Set() })
    }
    externalByName.get(trimmed)!.sources.add(source)
  }

  const [{ data: self }, { data: endorseReqs }, { data: vcs }] = await Promise.all([
    supabase.from('wallet_holders').select('metadata').eq('id', holderId).single(),
    supabase
      .from('endorse_requests')
      .select('endorser_id, endorser_name, endorser_org')
      .eq('requester_id', holderId),
    supabase
      .from('verifiable_credentials')
      .select('issuer_person, issuer_name, issuer_dept')
      .eq('holder_id', holderId),
  ])

  const supervisorId = (self?.metadata as { supervisor_id?: string } | null)
    ?.supervisor_id
  if (supervisorId) addHolder(supervisorId, 'supervisor')

  for (const row of endorseReqs ?? []) {
    if (row.endorser_id) {
      addHolder(row.endorser_id, 'endorse_history')
    } else if (row.endorser_name) {
      addExternal(row.endorser_name, row.endorser_org ?? '—', 'endorse_history')
    }
  }

  for (const vc of vcs ?? []) {
    if (vc.issuer_person) {
      const org = [vc.issuer_name, vc.issuer_dept].filter(Boolean).join(' ')
      addExternal(vc.issuer_person, org || '—', 'vc_issuer')
    }
  }

  const externalNames = Array.from(externalByName.keys())
  if (externalNames.length > 0) {
    const { data: matchedByName } = await supabase
      .from('wallet_holders')
      .select('id, name')
      .in('name', externalNames)

    for (const holder of matchedByName ?? []) {
      const ext = externalByName.get(holder.name)
      if (!ext) continue
      for (const source of Array.from(ext.sources)) {
        addHolder(holder.id, source)
      }
      externalByName.delete(holder.name)
    }
  }

  const holderIds = Array.from(holderIdSet)
  let holders: HolderRow[] = []
  if (holderIds.length > 0) {
    const { data } = await supabase
      .from('wallet_holders')
      .select('id, name, department, position, avatar_color, avatar_initial')
      .in('id', holderIds)
    holders = (data ?? []) as HolderRow[]
  }

  const contacts: Contact[] = []

  for (const holder of holders) {
    contacts.push({
      key: `holder:${holder.id}`,
      holder_id: holder.id,
      name: holder.name,
      org: holderOrg(holder),
      avatar_color: holder.avatar_color,
      avatar_initial: holder.avatar_initial,
      is_wallet_holder: true,
      sources: Array.from(sourceByHolderId.get(holder.id) ?? ['contact']),
    })
  }

  for (const ext of Array.from(externalByName.values())) {
    contacts.push({
      key: `name:${ext.name}`,
      holder_id: null,
      name: ext.name,
      org: ext.org,
      avatar_color: '#566270',
      avatar_initial: ext.name.slice(0, 1),
      is_wallet_holder: false,
      sources: Array.from(ext.sources),
    })
  }

  contacts.sort((a, b) => a.name.localeCompare(b.name, 'ja'))

  return { contacts, total: contacts.length }
}

export async function validateEndorserContact(
  holderId: string,
  input: {
    endorser_id?: string | null
    endorser_name?: string | null
    endorser_org?: string | null
  }
) {
  const { contacts } = await getContacts(holderId)

  if (input.endorser_id) {
    const allowed = contacts.some((c) => c.holder_id === input.endorser_id)
    if (!allowed) {
      throw new Error('接点のない相手には依頼できません')
    }
    return
  }

  const name = input.endorser_name?.trim()
  if (!name) {
    throw new Error('依頼先を指定してください')
  }

  const contact = contacts.find((c) => c.name === name)
  if (!contact) {
    throw new Error('接点のない相手には依頼できません')
  }

  if (contact.is_wallet_holder) {
    throw new Error('ウォレット保有者は一覧から選択してください')
  }
}
