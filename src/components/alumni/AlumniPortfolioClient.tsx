'use client'

import { useState } from 'react'
import CareerPortfolioClient from '@/components/student/CareerPortfolioClient'
import StudentPortfolioClient from '@/components/student/StudentPortfolioClient'

const TABS = [
  { id: 'career', label: '🏢 キャリア記録' },
  { id: 'university', label: '🎓 大学時代の学び（自己入力）' },
] as const

type TabId = (typeof TABS)[number]['id']

export default function AlumniPortfolioClient({ holderId }: { holderId: string }) {
  const [tab, setTab] = useState<TabId>('career')

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-0.5 border-b border-black/5">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`mb-[-1px] whitespace-nowrap border-b-[2.5px] px-3.5 py-2 text-xs font-medium transition-colors ${
              tab === item.id
                ? 'border-[#2a9d6f] font-bold text-[#2a9d6f]'
                : 'border-transparent text-[#566270] hover:text-[#15202e]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'career' && <CareerPortfolioClient holderId={holderId} />}
      {tab === 'university' && (
        <StudentPortfolioClient holderId={holderId} variant="alumni-university" />
      )}
    </div>
  )
}
