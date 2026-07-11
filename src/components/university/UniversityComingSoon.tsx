type Props = {
  feature: string
}

export default function UniversityComingSoon({ feature }: Props) {
  return (
    <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-black/10 bg-white/60 p-10 text-center">
      <i className="ti ti-tool text-4xl text-[#93a0ad]" aria-hidden="true" />
      <div className="mt-4 text-base font-bold text-[#15202e]">{feature}</div>
      <div className="mt-2 max-w-md text-sm text-[#566270]">
        {/* [FUTURE] */}
        この機能は今後実装予定です。教務担当ロールの優先画面（ダッシュボード・学生状況・VC発行）からご利用ください。
      </div>
    </div>
  )
}
