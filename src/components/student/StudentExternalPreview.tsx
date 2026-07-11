'use client'

import StudentComingSoon from '@/components/student/StudentComingSoon'

const SERVICES = [
  { name: 'リクナビ', color: '#c0392b', letter: 'R' },
  { name: 'マイナビ', color: '#2a9d6f', letter: 'M' },
  { name: 'LinkedIn', color: '#0A66C2', letter: 'in' },
]

export default function StudentExternalPreview() {
  return (
    <StudentComingSoon>
      <div className="mb-4 rounded-[10px] bg-[#f4f6f9] px-3 py-2.5 text-[11px] leading-relaxed text-[#566270]">
        Ygg Walletのキャリアデータを外部キャリアサービスへ連携できます。
      </div>
      <div className="mb-2 text-[10px] uppercase tracking-wide text-[#93a0ad]">
        Push型 — 連携サービス一覧
      </div>
      <div className="overflow-hidden rounded-2xl border border-black/5 bg-white">
        {SERVICES.map((svc, i) => (
          <div
            key={svc.name}
            className={`flex items-center gap-3 px-3.5 py-2.5 ${i < SERVICES.length - 1 ? 'border-b border-black/5' : ''}`}
          >
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-xs font-bold text-white"
              style={{ backgroundColor: svc.color }}
            >
              {svc.letter}
            </div>
            <div className="flex-1">
              <div className="text-xs font-medium text-[#15202e]">{svc.name}</div>
              <div className="mt-0.5 h-2 w-4/5 rounded bg-[#eef1f5]" />
            </div>
            <div className="h-8 w-16 rounded-[10px] bg-[#eef1f5]" />
          </div>
        ))}
      </div>
    </StudentComingSoon>
  )
}
