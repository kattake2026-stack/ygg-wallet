import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import AlumniNetworkClient from '@/components/alumni/AlumniNetworkClient'
import { getAuthContext } from '@/lib/auth/get-auth-context'

export default async function AlumniNetworkPage() {
  const auth = await getAuthContext()
  if (!auth) redirect('/')

  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-[#93a0ad]">読み込み中...</div>}>
      <AlumniNetworkClient />
    </Suspense>
  )
}
