import { createServiceClient } from '@/lib/supabase/service'
import { eventRegistrationStatusLabel } from '@/lib/alumni/events'
import { getEventRegistrationsForHolder } from '@/lib/alumni/event-queries'

export type AlumniNetworkItem = {
  id: string
  network_id: string
  status: string
  pending_reason: string | null
  joined_at: string | null
  contact_status: string
  reskill_interests: string[]
  network: {
    id: string
    name: string
    org_id: string
    org_type: string
    description: string | null
  }
  events: {
    id: string
    name: string
    event_date: string | null
    event_type: string | null
    description: string | null
    host_name: string
    registration_status: 'none' | 'registered'
    registration_status_label: string
  }[]
  contacts: {
    id: string
    direction: string
    purpose: string | null
    message: string
    sent_at: string | null
    replied_at: string | null
  }[]
}

export type AlumniNetworksData = {
  memberships: AlumniNetworkItem[]
  pending_alumni_count: number
}

const STATUS_LABEL: Record<string, string> = {
  active: '参加中',
  pending_vc: 'VC取得後に有効化',
  pending: '承認待ち',
}

export function membershipStatusLabel(status: string) {
  return STATUS_LABEL[status] ?? status
}

export async function getAlumniNetworks(holderId: string): Promise<AlumniNetworksData> {
  const db = createServiceClient()

  const { data: memberships, error } = await db
    .from('alumni_memberships')
    .select(
      `
      id,
      network_id,
      status,
      pending_reason,
      joined_at,
      contact_status,
      reskill_interests,
      alumni_networks (
        id,
        name,
        org_id,
        org_type,
        description
      )
    `
    )
    .eq('holder_id', holderId)
    .order('joined_at', { ascending: false, nullsFirst: false })

  if (error) throw new Error('アルムナイネットワークの取得に失敗しました')

  const registrations = await getEventRegistrationsForHolder(holderId)
  const items: AlumniNetworkItem[] = []

  for (const m of memberships ?? []) {
    const network = m.alumni_networks as unknown as AlumniNetworkItem['network'] | null
    if (!network) continue

    const hostName = network.name.replace(/ アルムナイネットワーク$/, '')

    const [{ data: events }, { data: contacts }] = await Promise.all([
      db
        .from('alumni_events')
        .select('id, name, event_date, event_type, description')
        .eq('network_id', m.network_id)
        .order('event_date', { ascending: true }),
      db
        .from('alumni_contacts')
        .select('id, direction, purpose, message, sent_at, replied_at')
        .eq('membership_id', m.id)
        .order('sent_at', { ascending: false }),
    ])

    items.push({
      id: m.id,
      network_id: m.network_id,
      status: m.status,
      pending_reason: m.pending_reason,
      joined_at: m.joined_at,
      contact_status: m.contact_status,
      reskill_interests: (m.reskill_interests as string[]) ?? [],
      network,
      events: (events ?? []).map((ev) => {
        const registration = registrations.get(ev.id)
        const status = registration?.status === 'registered' ? 'registered' : 'none'
        return {
          ...ev,
          host_name: hostName,
          registration_status: status as 'none' | 'registered',
          registration_status_label: eventRegistrationStatusLabel(registration?.status),
        }
      }),
      contacts: contacts ?? [],
    })
  }

  const pending_alumni_count = items.filter(
    (m) => m.status === 'pending_vc' || m.contacts.some((c) => !c.replied_at)
  ).length

  return { memberships: items, pending_alumni_count }
}

export async function getAlumniHomeNetworks(holderId: string) {
  const { memberships } = await getAlumniNetworks(holderId)
  return memberships.filter((m) => m.status === 'active' || m.status === 'pending_vc')
}
