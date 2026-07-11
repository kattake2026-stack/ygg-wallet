'use client'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F1EFE8] px-4">
      <div className="w-full max-w-md rounded-2xl border border-black/10 bg-white p-8 text-center shadow-lg">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#FCEBEB] text-[#e63950]">
          <i className="ti ti-alert-triangle text-xl" aria-hidden="true" />
        </div>
        <h1 className="text-base font-bold text-[#15202e]">エラーが発生しました</h1>
        <p className="mt-2 text-sm text-[#566270]">
          {error.message || '予期しないエラーが発生しました。'}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 w-full rounded-[10px] bg-gradient-to-br from-[#0f6f86] to-[#1f9f7a] px-4 py-2.5 text-sm font-medium text-white"
        >
          再試行
        </button>
      </div>
    </div>
  )
}
