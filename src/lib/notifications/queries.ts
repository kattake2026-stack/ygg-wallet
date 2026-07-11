import { createClient } from '@/lib/supabase/server'

export type NotificationRow = {
  id: string
  holder_id: string
  type: string
  title: string
  body: string | null
  data: Record<string, unknown> | null
  is_read: boolean
  read_at: string | null
  action_url: string | null
  expires_at: string | null
  created_at: string
}

export async function getNotifications(
  holderId: string,
  options?: { unreadOnly?: boolean }
) {
  const supabase = await createClient()

  let query = supabase
    .from('notifications')
    .select('*')
    .eq('holder_id', holderId)
    .order('created_at', { ascending: false })
    .limit(50)

  if (options?.unreadOnly) {
    query = query.eq('is_read', false)
  }

  const { data, error } = await query

  if (error) {
    throw new Error('通知の取得に失敗しました')
  }

  const notifications = (data ?? []) as NotificationRow[]
  const unread_count = notifications.filter((n) => !n.is_read).length

  return { notifications, unread_count }
}

export async function markNotificationRead(
  holderId: string,
  notificationId: string
) {
  const supabase = await createClient()

  const { data: existing, error: findError } = await supabase
    .from('notifications')
    .select('id, holder_id')
    .eq('id', notificationId)
    .maybeSingle()

  if (findError || !existing) {
    throw new Error('通知が見つかりません')
  }

  if (existing.holder_id !== holderId) {
    throw new Error('アクセス権限がありません')
  }

  const now = new Date().toISOString()
  const { data, error } = await supabase
    .from('notifications')
    .update({ is_read: true, read_at: now })
    .eq('id', notificationId)
    .eq('holder_id', holderId)
    .select('*')
    .single()

  if (error) {
    throw new Error('既読の更新に失敗しました')
  }

  return data as NotificationRow
}

export async function markAllNotificationsRead(holderId: string) {
  const supabase = await createClient()
  const now = new Date().toISOString()

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true, read_at: now })
    .eq('holder_id', holderId)
    .eq('is_read', false)

  if (error) {
    throw new Error('一括既読の更新に失敗しました')
  }

  return { success: true }
}
