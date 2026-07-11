import { Suspense } from 'react'
import UniversityVcClient from '@/components/university/UniversityVcClient'

export default function UniversityVcPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-[#93a0ad]">読み込み中...</div>}>
      <UniversityVcClient />
    </Suspense>
  )
}
