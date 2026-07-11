import CareerPortfolioClient from '@/components/student/CareerPortfolioClient'

type Props = {
  holderId: string
  employeeName: string
}

export default function EnterpriseEmployeeCareerClient({ holderId, employeeName }: Props) {
  return (
    <div>
      <div className="mb-4 rounded-2xl border border-black/5 bg-white p-4">
        <h2 className="text-sm font-bold text-[#15202e]">マイキャリア — {employeeName}</h2>
        <p className="mt-1 text-[11px] leading-relaxed text-[#566270]">
          在籍企業（GHI）のHRシステムからキャリアデータをウォレットへ還元する依頼を送信できます。
          人事部門（佐々木 恵）がAIマスク・還元・表彰バッジ発行を行います。
        </p>
      </div>
      <CareerPortfolioClient holderId={holderId} variant="enterprise" />
    </div>
  )
}
