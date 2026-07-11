import { createServiceClient } from '@/lib/supabase/service'
import {
  buildEventDetail,
  type AlumniEventDetail,
  type AlumniEventRegistration,
  type RegisterEventPayload,
  type RegisterEventResult,
} from '@/lib/alumni/events'

export async function getEventRegistration(
  eventId: string,
  holderId: string
): Promise<AlumniEventRegistration | null> {
  const db = createServiceClient()
  const { data } = await db
    .from('alumni_event_registrations')
    .select('id, event_id, holder_id, status, registered_at')
    .eq('event_id', eventId)
    .eq('holder_id', holderId)
    .maybeSingle()

  return data
}

export async function getAlumniEventDetail(
  eventId: string,
  holderId: string
): Promise<AlumniEventDetail | null> {
  const db = createServiceClient()

  const { data: event, error } = await db
    .from('alumni_events')
    .select('id, name, event_date, event_type, description, network_id')
    .eq('id', eventId)
    .maybeSingle()

  if (error || !event) return null

  const [{ data: network }, registration] = await Promise.all([
    db
      .from('alumni_networks')
      .select('name, org_type')
      .eq('id', event.network_id)
      .maybeSingle(),
    getEventRegistration(eventId, holderId),
  ])

  return buildEventDetail(event, network, registration)
}

export async function registerForAlumniEvent(
  eventId: string,
  holderId: string,
  payload: RegisterEventPayload
): Promise<RegisterEventResult> {
  void payload
  const db = createServiceClient()

  const event = await getAlumniEventDetail(eventId, holderId)
  if (!event) {
    throw new Error('イベントが見つかりません')
  }

  const now = new Date().toISOString()
  const { data, error } = await db
    .from('alumni_event_registrations')
    .upsert(
      {
        event_id: eventId,
        holder_id: holderId,
        status: 'registered',
        registered_at: now,
      },
      { onConflict: 'event_id,holder_id' }
    )
    .select('id, event_id, holder_id, status, registered_at')
    .single()

  if (error || !data) {
    throw new Error('受講申請の登録に失敗しました')
  }

  return {
    registration: data,
    registration_status_label: '申請中',
  }
}

export async function getEventRegistrationsForHolder(holderId: string) {
  const db = createServiceClient()
  const { data } = await db
    .from('alumni_event_registrations')
    .select('id, event_id, holder_id, status, registered_at')
    .eq('holder_id', holderId)

  const map = new Map<string, AlumniEventRegistration>()
  for (const row of data ?? []) {
    map.set(row.event_id, row)
  }
  return map
}
