import { redirect } from 'next/navigation'
import AlumniEventDetailClient from '@/components/alumni/AlumniEventDetailClient'
import { getAuthContext } from '@/lib/auth/get-auth-context'
import { createServiceClient } from '@/lib/supabase/service'

export default async function AlumniEventDetailPage({
  params,
}: {
  params: { eventId: string }
}) {
  const auth = await getAuthContext()
  if (!auth) redirect('/')

  const db = createServiceClient()
  const [{ data: holder }, { data: account }] = await Promise.all([
    db.from('wallet_holders').select('name').eq('id', auth.holderId).single(),
    db.from('auth_accounts').select('email').eq('holder_id', auth.holderId).maybeSingle(),
  ])

  return (
    <AlumniEventDetailClient
      eventId={params.eventId}
      holderName={holder?.name ?? ''}
      holderEmail={account?.email ?? auth.email}
    />
  )
}
