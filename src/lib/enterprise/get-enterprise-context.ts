import { createClient } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth/get-auth-context'

export type EnterpriseContext = {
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
  roles: string[]
  isHr: boolean
  isEmployee: boolean
}

function resolveEnterpriseFlags(email: string, roles: string[]) {
  const roleSet = new Set(roles)
  const isHr =
    roleSet.has('company_hr') ||
    roleSet.has('company_admin') ||
    email === 'megumi.sasaki@ygg.example'
  const isEmployee =
    roleSet.has('company_employee') || email === 'riku.tanaka@ygg.example'
  return { isHr, isEmployee }
}

export async function getEnterpriseContext(): Promise<EnterpriseContext | null> {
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

  const roleRows = roles ?? []
  const roleLabels = roleRows.map((r) => r.role)
  const companyRole = roleRows.find((r) =>
    ['company_recruiter', 'company_hr', 'company_intern_mgr', 'company_admin', 'company_employee'].includes(
      r.role
    )
  )
  const orgId = companyRole?.org_id ?? roleRows[0]?.org_id ?? 'ORG-GHI'
  const { isHr, isEmployee } = resolveEnterpriseFlags(
    account.email ?? auth.email,
    roleLabels
  )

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
    roles: roleLabels,
    isHr,
    isEmployee,
  }
}
