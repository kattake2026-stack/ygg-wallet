import { Noto_Sans_JP } from 'next/font/google'
import VerifyPageClient from '@/components/verify/VerifyPageClient'
import type { Metadata } from 'next'

const noto = Noto_Sans_JP({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-noto',
})

export const metadata: Metadata = {
  title: 'ウォレット検証 — Ygg Wallet',
  description: '共有されたウォレットのVC・eシール検証ページ（ログイン不要）',
}

export default function VerifyPage({
  params,
}: {
  params: { token: string }
}) {
  return (
    <div className={noto.variable}>
      <VerifyPageClient token={params.token} />
    </div>
  )
}
