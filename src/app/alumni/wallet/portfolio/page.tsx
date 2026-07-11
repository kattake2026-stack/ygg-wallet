import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import AlumniPortfolioClient from '@/components/alumni/AlumniPortfolioClient'
import { getAuthContext } from '@/lib/auth/get-auth-context'

export default async function AlumniPortfolioPage() {
  const auth = await getAuthContext()
  if (!auth) redirect('/')

  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-[#93a0ad]">読み込み中...</div>}>
      <AlumniPortfolioClient holderId={auth.holderId} />
    </Suspense>
  )
}
