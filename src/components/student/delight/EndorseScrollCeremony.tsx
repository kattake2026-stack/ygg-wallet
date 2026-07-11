'use client'

import type { EndorseCeremonyData } from '@/lib/wallet/home-queries'

type Props = {
  open: boolean
  data: EndorseCeremonyData
  onClose: (navigate: boolean) => void
}

export default function EndorseScrollCeremony({ open, data, onClose }: Props) {
  if (!open) return null

  return (
    <div
      className="student-scroll-ceremony fixed inset-0 z-[10000] flex items-center justify-center bg-black/45 p-6"
      role="dialog"
      aria-label="新着エンドースメント"
      aria-modal="true"
      onClick={() => onClose(false)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose(false)
      }}
    >
      <div className="relative max-w-md">
        <div className="student-scroll-wrap mx-auto max-w-sm">
          <div className="h-2 rounded-full bg-gradient-to-r from-[#8B6914] via-[#C9A227] to-[#8B6914]" />
          <div className="relative overflow-hidden border-x border-[#C9A227]/40 bg-[#FAF3E0] px-6 py-8 shadow-2xl">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-[#C9A227]/10" />
            <div className="relative text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#e8f4ec] text-[#2a9d6f]">
                <i className="ti ti-scroll text-2xl" aria-hidden="true" />
              </div>
              <div className="mb-1 text-[10px] font-bold uppercase tracking-widest text-[#BA7517]">
                New Endorsement
              </div>
              <div className="mb-2 text-base font-bold text-[#15202e]">{data.title}</div>
              {data.from && (
                <div className="mb-3 text-[11px] text-[#566270]">{data.from}</div>
              )}
              {data.quote && (
                <div className="mb-4 text-xs italic leading-relaxed text-[#085041]">
                  {data.quote}
                </div>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onClose(true)
                }}
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-4 py-2.5 text-xs font-bold text-white shadow-md"
              >
                <i className="ti ti-eye text-sm" aria-hidden="true" />
                エンドースを確認する
              </button>
            </div>
          </div>
          <div className="h-2 rounded-full bg-gradient-to-r from-[#8B6914] via-[#C9A227] to-[#8B6914]" />
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onClose(false)
          }}
          className="mt-4 block w-full text-center text-[11px] text-white/80 hover:text-white"
        >
          後で見る
        </button>
      </div>
    </div>
  )
}
