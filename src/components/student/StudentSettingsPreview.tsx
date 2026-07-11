'use client'

import StudentComingSoon from '@/components/student/StudentComingSoon'

const NAV = ['プロフィール', '本人確認', 'アカウント', '通知', 'データ管理']

export default function StudentSettingsPreview() {
  return (
    <StudentComingSoon>
      <div className="flex min-h-[480px] overflow-hidden rounded-2xl border border-black/5 bg-white">
        <div className="w-[168px] shrink-0 border-r border-black/5 py-3.5">
          {NAV.map((item, i) => (
            <div
              key={item}
              className={`px-4 py-2 text-xs ${i === 0 ? 'font-medium text-[#15202e] bg-[#f4f6f9]' : 'text-[#566270]'}`}
            >
              {item}
            </div>
          ))}
        </div>
        <div className="flex-1 space-y-3 p-5">
          <div className="h-14 rounded-[10px] bg-[#FAEEDA]" />
          <div className="h-28 rounded-2xl border border-black/5 bg-white" />
          <div className="h-24 rounded-2xl border border-black/5 bg-white" />
        </div>
      </div>
    </StudentComingSoon>
  )
}
