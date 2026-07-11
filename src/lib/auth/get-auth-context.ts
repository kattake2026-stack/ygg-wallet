import { createClient } from '@/lib/supabase/server'

export type AuthContext = {
  userId: string
  email: string
  holderId: string
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const supabase = await createClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) return null

  const { data: account } = await supabase
    .from('auth_accounts')
    .select('holder_id, email')
    .eq('supabase_auth_id', user.id)
    .maybeSingle()

  if (!account?.holder_id) return null

  return {
    userId: user.id,
    email: account.email ?? user.email ?? '',
    holderId: account.holder_id,
  }
}
