'use client'

import StudentComingSoon from '@/components/student/StudentComingSoon'

export default function StudentResearchPreview() {
  return (
    <StudentComingSoon>
      <div className="mb-3.5 flex items-center gap-2.5 rounded-[10px] border border-[#9FE1CB] bg-[#e8f4ec] px-3.5 py-2.5">
        <i className="ti ti-microscope text-xl text-[#2a9d6f]" aria-hidden="true" />
        <div>
          <div className="text-xs font-medium text-[#085041]">researchmap と連携しています</div>
          <div className="text-[10px] text-[#0F6E56]">最終同期：2026年6月25日 09:14</div>
        </div>
      </div>
      <div className="mb-3.5 grid grid-cols-3 gap-2.5">
        {['論文・発表', '研究テーマ', '共同研究者'].map((label, i) => (
          <div
            key={label}
            className="rounded-[10px] border border-black/5 bg-white p-3.5 shadow-sm"
          >
            <div className="text-[22px] font-bold text-[#15202e]">{[3, 2, 4][i]}</div>
            <div className="mt-0.5 text-[10px] font-medium text-[#566270]">{label}</div>
          </div>
        ))}
      </div>
      <div className="flex gap-0.5 border-b border-black/5 pb-2 mb-3">
        {['論文・発表', '共同研究者', 'AI向け要約'].map((label, i) => (
          <span
            key={label}
            className={`px-3 py-2 text-xs ${i === 0 ? 'font-bold text-[#2a9d6f]' : 'text-[#566270]'}`}
          >
            {label}
          </span>
        ))}
      </div>
      <div className="space-y-2">
        {[1, 2].map((n) => (
          <div key={n} className="rounded-[10px] border border-black/5 bg-white p-3.5">
            <div className="mb-1 h-3 w-3/4 rounded bg-[#eef1f5]" />
            <div className="h-2 w-1/2 rounded bg-[#eef1f5]" />
          </div>
        ))}
      </div>
    </StudentComingSoon>
  )
}
