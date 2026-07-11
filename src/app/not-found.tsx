import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F1EFE8] px-4">
      <div className="w-full max-w-md rounded-2xl border border-black/10 bg-white p-8 text-center shadow-lg">
        <div className="text-4xl font-bold text-[#93a0ad]">404</div>
        <h1 className="mt-2 text-base font-bold text-[#15202e]">ページが見つかりません</h1>
        <p className="mt-2 text-sm text-[#566270]">
          お探しのページは存在しないか、移動した可能性があります。
        </p>
        <Link
          href="/"
          className="mt-5 inline-block w-full rounded-[10px] bg-gradient-to-br from-[#0f6f86] to-[#1f9f7a] px-4 py-2.5 text-sm font-medium text-white"
        >
          ログイン画面へ戻る
        </Link>
      </div>
    </div>
  )
}
