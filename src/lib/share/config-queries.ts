import { createClient } from '@/lib/supabase/server'

export type ShareConfigRow = {
  id: string
  holder_id: string
  audience_preset: string | null
  share_token: string
  share_url: string | null
  allowed_items: string[]
  url_expires_at: string | null
  max_views: number | null
  view_count: number
  is_active: boolean
  updated_at: string
}

export type ShareAccessLogRow = {
  id: string
  config_id: string
  share_token: string
  accessed_at: string
  verifier_org: string | null
  items_viewed: string[] | null
  ip_address: string | null
}

export async function getHolderShareConfigs(holderId: string) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('share_configs')
    .select('*')
    .eq('holder_id', holderId)
    .eq('is_active', true)
    .order('updated_at', { ascending: false })

  if (error) {
    throw new Error('共有設定の取得に失敗しました')
  }

  return (data ?? []) as ShareConfigRow[]
}

export async function getHolderAccessLogs(holderId: string, limit = 30) {
  const supabase = await createClient()

  const configs = await getHolderShareConfigs(holderId)
  if (configs.length === 0) return []

  const configIds = configs.map((c) => c.id)

  const { data, error } = await supabase
    .from('share_access_logs')
    .select('*')
    .in('config_id', configIds)
    .order('accessed_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error('閲覧ログの取得に失敗しました')
  }

  return (data ?? []) as ShareAccessLogRow[]
}

export async function updateShareConfigAllowedItems(
  holderId: string,
  configId: string,
  allowedItems: string[],
  audiencePreset?: string
) {
  const supabase = await createClient()

  const { data: existing, error: findError } = await supabase
    .from('share_configs')
    .select('id, holder_id')
    .eq('id', configId)
    .maybeSingle()

  if (findError || !existing) {
    throw new Error('共有設定が見つかりません')
  }

  if (existing.holder_id !== holderId) {
    throw new Error('アクセス権限がありません')
  }

  const patch: Record<string, unknown> = {
    allowed_items: allowedItems,
    updated_at: new Date().toISOString(),
  }
  if (audiencePreset) {
    patch.audience_preset = audiencePreset
  }

  const { data, error } = await supabase
    .from('share_configs')
    .update(patch)
    .eq('id', configId)
    .select('*')
    .single()

  if (error) {
    throw new Error('共有設定の更新に失敗しました')
  }

  return data as ShareConfigRow
}
