import { createClient } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth/get-auth-context'

export type UniversityContext = {
  userId: string
  email: string
  holderId: string
  accountId: string
  orgId: string
  name: string
  department: string | null
  position: string | null
  avatar_color: string | null
  avatar_initial: string | null
}

const UNIVERSITY_ROLES = ['university_staff', '教務担当']

export async function getUniversityContext(): Promise<UniversityContext | null> {
  const auth = await getAuthContext()
  if (!auth) return null

  const supabase = await createClient()

  const { data: account } = await supabase
    .from('auth_accounts')
    .select('id, holder_id, email')
    .eq('supabase_auth_id', auth.userId)
    .maybeSingle()

  if (!account?.id || !account.holder_id) return null

  const { data: roles } = await supabase
    .from('account_roles')
    .select('org_id, role')
    .eq('account_id', account.id)

  const staffRole = roles?.find((r) => UNIVERSITY_ROLES.includes(r.role))
  if (!staffRole) return null

  const orgId = staffRole.org_id ?? 'ORG-A-UNIV'

  const { data: holder } = await supabase
    .from('wallet_holders')
    .select('name, department, position, avatar_color, avatar_initial')
    .eq('id', account.holder_id)
    .single()

  if (!holder) return null

  return {
    userId: auth.userId,
    email: account.email ?? auth.email,
    holderId: account.holder_id,
    accountId: account.id,
    orgId,
    name: holder.name,
    department: holder.department,
    position: holder.position,
    avatar_color: holder.avatar_color,
    avatar_initial: holder.avatar_initial,
  }
}
