'use client'

import type { AlumniMatchResult } from '@/lib/university/types'

type Props = {
  result: AlumniMatchResult
  manualStudentId?: string
  onManualStudentIdChange?: (value: string) => void
  onRematch?: () => void
  showManualInput?: boolean
}

export default function AlumniMatchResultPanel({
  result,
  manualStudentId,
  onManualStudentIdChange,
  onRematch,
  showManualInput,
}: Props) {
  const borderColor =
    result.overall === 'full'
      ? 'border-[rgba(42,157,111,0.3)]'
      : result.overall === 'partial'
        ? 'border-[#FAC775]'
        : 'border-black/10'

  const headerBg =
    result.overall === 'full'
      ? 'bg-[#e8f4ec] text-[#085041]'
      : result.overall === 'partial'
        ? 'bg-[#FAEEDA] text-[#633806]'
        : 'bg-[#f4f6f9] text-[#566270]'

  const headerIcon =
    result.overall === 'full'
      ? 'ti-check'
      : result.overall === 'partial'
        ? 'ti-alert-triangle'
        : 'ti-x'

  return (
    <div className={`overflow-hidden rounded-[10px] border ${borderColor}`}>
      <div className={`flex items-center gap-2 px-3 py-2.5 ${headerBg}`}>
        <i className={`ti ${headerIcon} text-base`} aria-hidden="true" />
        <div className="text-xs font-medium">{result.overall_label}</div>
      </div>
      <div className="space-y-3 p-3.5">
        <div>
          <div className="mb-1.5 flex items-center gap-1 text-[10px] font-medium text-[#0C447C]">
            <i className="ti ti-id-badge text-xs" aria-hidden="true" />
            マイナンバーカード取得（自動・改ざん不可）
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            {result.mynumber_fields.map((f) => (
              <div
                key={f.label}
                className="rounded-[10px] border border-[#B5D4F4] bg-[#E6F1FB] px-2.5 py-1.5"
              >
                <span className="text-[#93a0ad]">{f.label}</span>
                <br />
                <strong>{f.value}</strong> {f.matched ? '✓' : '—'}
              </div>
            ))}
          </div>
        </div>

        <div>
          <div
            className={`mb-1.5 flex items-center gap-1 text-[10px] font-medium ${
              result.overall === 'partial' ? 'text-[#633806]' : 'text-[#085041]'
            }`}
          >
            <i className="ti ti-database text-xs" aria-hidden="true" />
            申告情報 × 大学ローカルDB突合（在籍事実確認）
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            {result.db_fields.map((f) => (
              <div
                key={f.label}
                className={`rounded-[10px] px-2.5 py-1.5 ${
                  f.matched
                    ? 'border border-[rgba(42,157,111,0.3)] bg-[#e8f4ec]'
                    : 'bg-[#f4f6f9]'
                }`}
              >
                <span className="text-[#93a0ad]">{f.label}</span>
                <br />
                <strong>{f.value}</strong>{' '}
                {f.matched ? (
                  '✓'
                ) : (
                  <span className="text-[#c0392b]">— {f.note ?? '不一致'}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {result.summary ? (
          <div className="rounded-[10px] bg-[#f4f6f9] px-2.5 py-1.5 text-[10px] text-[#93a0ad]">
            {result.summary}
          </div>
        ) : null}

        {showManualInput && result.overall === 'partial' ? (
          <div className="space-y-2 rounded-[10px] border border-[#FAC775] bg-[#FAEEDA] p-3">
            <div className="text-[11px] font-medium text-[#633806]">
              学籍番号を手動入力して確認
            </div>
            <input
              type="text"
              value={manualStudentId ?? ''}
              onChange={(e) => onManualStudentIdChange?.(e.target.value)}
              placeholder="例: A2019042"
              className="w-full rounded-[10px] border border-black/10 px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={onRematch}
              className="w-full rounded-[10px] bg-[#2a9d6f] px-3 py-2 text-xs font-medium text-white"
            >
              再突合する
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
