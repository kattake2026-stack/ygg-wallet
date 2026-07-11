type Props = {
  children?: React.ReactNode
}

export default function StudentComingSoon({ children }: Props) {
  return (
    <div className="relative min-h-[520px] rounded-2xl overflow-hidden">
      {children && (
        <div
          className="pointer-events-none select-none opacity-[0.35]"
          aria-hidden="true"
        >
          {children}
        </div>
      )}
      <div className="absolute inset-0 flex items-center justify-center bg-[#eef1f5]/85 backdrop-blur-[1px]">
        <div className="max-w-sm px-6 text-center">
          <span className="mb-4 inline-block rounded-full bg-white px-3 py-1 text-[10px] font-bold text-[#566270] shadow-sm">
            準備中
          </span>
          <div className="mb-3 text-4xl" aria-hidden="true">
            🔒
          </div>
          <h2 className="mb-2 text-base font-bold text-[#15202e]">
            この機能は現在準備中です
          </h2>
          <p className="text-sm text-[#566270]">デモ環境では利用できません</p>
        </div>
      </div>
    </div>
  )
}
