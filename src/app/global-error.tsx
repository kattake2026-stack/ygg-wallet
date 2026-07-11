'use client'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="ja">
      <body className="flex min-h-screen items-center justify-center bg-[#F1EFE8] font-sans antialiased">
        <div className="mx-4 w-full max-w-md rounded-2xl border border-black/10 bg-white p-8 text-center shadow-lg">
          <h1 className="text-base font-bold text-[#15202e]">システムエラー</h1>
          <p className="mt-2 text-sm text-[#566270]">
            {error.message || 'アプリケーションの読み込みに失敗しました。'}
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-5 rounded-[10px] bg-[#1f9f7a] px-5 py-2.5 text-sm font-medium text-white"
          >
            再読み込み
          </button>
        </div>
      </body>
    </html>
  )
}
