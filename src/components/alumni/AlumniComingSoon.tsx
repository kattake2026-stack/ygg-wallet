export default function AlumniComingSoon({ feature }: { feature: string }) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-black/5 bg-white px-6 py-12 text-center shadow-sm">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f4f6f9] text-2xl text-[#93a0ad]">
        <i className="ti ti-tool" aria-hidden="true" />
      </div>
      <h2 className="text-base font-bold text-[#15202e]">{feature}</h2>
      <p className="mt-2 text-sm text-[#566270]">
        この機能は現在準備中です。[FUTURE] リリース予定の機能としてプレースホルダを表示しています。
      </p>
      <span className="mt-4 inline-block rounded-full bg-[#f4f6f9] px-3 py-1 text-[11px] font-medium text-[#93a0ad]">
        準備中
      </span>
    </div>
  )
}
