import { Noto_Sans_JP } from 'next/font/google'
import { redirect } from 'next/navigation'
import EnterpriseShell from '@/components/enterprise/EnterpriseShell'
import { getEnterpriseContext } from '@/lib/enterprise/get-enterprise-context'
import { createClient } from '@/lib/supabase/server'

const noto = Noto_Sans_JP({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-noto',
})

export default async function EnterprisePortalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const ctx = await getEnterpriseContext()
  if (!ctx) redirect('/')

  const supabase = await createClient()
  const { data: org } = await supabase
    .from('organizations')
    .select('name')
    .eq('id', ctx.orgId)
    .maybeSingle()

  return (
    <div className={noto.variable}>
      <EnterpriseShell
        user={{
          name: ctx.name,
          department: ctx.department,
          position: ctx.position,
          avatar_color: ctx.avatar_color,
          avatar_initial: ctx.avatar_initial,
          org_name: org?.name ?? '株式会社GHI',
          isHr: ctx.isHr,
          isEmployee: ctx.isEmployee,
        }}
      >
        {children}
      </EnterpriseShell>
    </div>
  )
}
