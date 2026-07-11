'use client'

import StudentComingSoon from '@/components/student/StudentComingSoon'

const MODES = [
  'フィードバックから自分を再発見',
  '立ち位置とスキルレコメンド',
  '自己理解・整理',
  'エンドース下書き',
]

export default function StudentAiPreview() {
  return (
    <StudentComingSoon>
      <div className="flex min-h-[480px] overflow-hidden rounded-2xl border border-black/5 bg-white">
        <div className="w-[190px] shrink-0 border-r border-black/5 bg-white py-1.5">
          <div className="px-3.5 py-2 text-[9px] uppercase tracking-wide text-[#93a0ad]">
            モードを選ぶ
          </div>
          {MODES.map((mode, i) => (
            <div
              key={mode}
              className={`border-l-2 px-3.5 py-2 ${i === 0 ? 'border-[#2a9d6f] bg-[#e8f4ec]' : 'border-transparent'}`}
            >
              <div className="text-xs font-medium text-[#15202e]">{mode}</div>
              <div className="mt-0.5 h-2 w-full rounded bg-[#eef1f5]" />
            </div>
          ))}
        </div>
        <div className="flex flex-1 flex-col gap-3 p-4">
          <div className="h-16 w-4/5 rounded-2xl bg-[#eef1f5]" />
          <div className="h-24 w-full rounded-2xl bg-[#f4f6f9]" />
          <div className="h-10 w-2/5 self-end rounded-2xl bg-[#eef1f5]" />
        </div>
      </div>
    </StudentComingSoon>
  )
}
