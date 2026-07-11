export const RESKILL_EVENT_ID = '430996e9-0f3a-4d36-8167-953238c267cc'

export type AlumniEventRegistration = {
  id: string
  event_id: string
  holder_id: string
  status: string
  registered_at: string | null
}

export type AlumniEventDetail = {
  id: string
  name: string
  event_date: string | null
  event_type: string | null
  description: string | null
  network_id: string
  host_name: string
  host_type: string
  schedule_label: string
  target_audience: string
  overview: string
  alumni_priority: boolean
  registration: AlumniEventRegistration | null
  registration_status: 'none' | 'registered'
  registration_status_label: string
}

export type RegisterEventPayload = {
  motivation?: string
  preferred_start?: string
}

export type RegisterEventResult = {
  registration: AlumniEventRegistration
  registration_status_label: string
}

function formatScheduleLabel(eventDate: string | null) {
  if (!eventDate) return '日程未定'
  const [y, m, d] = eventDate.split('-')
  return `${y}年${Number(m)}月${Number(d)}日〜`
}

function registrationStatusLabel(status: string | null | undefined) {
  if (status === 'registered') return '申請中'
  return '未申請'
}

export function buildEventDetail(
  event: {
    id: string
    name: string
    event_date: string | null
    event_type: string | null
    description: string | null
    network_id: string
  },
  network: { name: string; org_type: string } | null,
  registration: AlumniEventRegistration | null
): AlumniEventDetail {
  const hostName = network?.name.replace(/ アルムナイネットワーク$/, '') ?? 'A大学'
  const isReskill = event.event_type === 'reskill'

  return {
    id: event.id,
    name: event.name,
    event_date: event.event_date,
    event_type: event.event_type,
    description: event.description,
    network_id: event.network_id,
    host_name: hostName,
    host_type: network?.org_type ?? 'university',
    schedule_label: formatScheduleLabel(event.event_date),
    target_audience: isReskill
      ? 'A大学卒業生・修了者（アルムナイ）で、データサイエンス・AI活用に関心のある方'
      : '所属アルムナイネットワークのメンバー',
    overview: event.description ?? '詳細は主催組織にお問い合わせください。',
    alumni_priority: isReskill,
    registration,
    registration_status: registration?.status === 'registered' ? 'registered' : 'none',
    registration_status_label: registrationStatusLabel(registration?.status),
  }
}

export function eventRegistrationStatusLabel(status: string | null | undefined) {
  return registrationStatusLabel(status)
}
