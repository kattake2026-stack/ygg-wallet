'use client'

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react'
import EndorseScrollCeremony from '@/components/student/delight/EndorseScrollCeremony'
import type { EndorseCeremonyData } from '@/lib/wallet/home-queries'

type ToastType = 'ok' | 'err' | 'info' | 'rare'

type Toast = {
  id: string
  title: string
  message?: string
  type: ToastType
  duration: number
}

type DelightContextValue = {
  showToast: (title: string, message?: string, type?: ToastType, duration?: number) => void
  showEndorseScroll: (data: EndorseCeremonyData) => void
}

const DelightContext = createContext<DelightContextValue | null>(null)

const TOAST_ICON: Record<ToastType, string> = {
  ok: 'ti-check',
  err: 'ti-x',
  info: 'ti-bell',
  rare: 'ti-sparkles',
}

const TOAST_BORDER: Record<ToastType, string> = {
  ok: 'border-l-[#2a9d6f]',
  err: 'border-l-[#e63950]',
  info: 'border-l-[#2a7a9b]',
  rare: 'border-l-[#ff7a9c] bg-gradient-to-br from-white to-[#fff5f7]',
}

const TOAST_ICON_BG: Record<ToastType, string> = {
  ok: 'bg-[#2a9d6f]',
  err: 'bg-[#e63950]',
  info: 'bg-[#2a7a9b]',
  rare: 'bg-gradient-to-br from-[#ff7a9c] to-[#e63950]',
}

type Props = {
  children: ReactNode
}

export function StudentDelightProvider({ children }: Props) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [ceremony, setCeremony] = useState<EndorseCeremonyData | null>(null)
  const [ceremonyOpen, setCeremonyOpen] = useState(false)

  const showToast = useCallback(
    (title: string, message?: string, type: ToastType = 'info', duration = 4200) => {
      const id = `${Date.now()}-${Math.random()}`
      setToasts((prev) => [...prev, { id, title, message, type, duration }])
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, duration + 500)
    },
    []
  )

  const showEndorseScroll = useCallback((data: EndorseCeremonyData) => {
    setCeremony(data)
    setCeremonyOpen(true)
  }, [])

  return (
    <DelightContext.Provider value={{ showToast, showEndorseScroll }}>
      {children}

      <div
        className="pointer-events-none fixed bottom-5 right-5 z-[10001] flex w-[min(360px,calc(100vw-32px))] flex-col gap-2"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <button
            key={toast.id}
            type="button"
            onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
            className={`student-toast pointer-events-auto flex items-start gap-2.5 rounded-[10px] border border-black/5 border-l-4 bg-white px-3.5 py-3 text-left shadow-lg ${TOAST_BORDER[toast.type]}`}
          >
            <div
              className={`mt-0.5 flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-white ${TOAST_ICON_BG[toast.type]}`}
            >
              <i className={`ti ${TOAST_ICON[toast.type]} text-sm`} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#15202e]">{toast.title}</div>
              {toast.message && (
                <div className="mt-0.5 text-[11px] leading-snug text-[#566270]">
                  {toast.message}
                </div>
              )}
              <div
                className="student-toast-prog mt-2 h-0.5 rounded bg-current opacity-25"
                style={{ animationDuration: `${toast.duration}ms` }}
              />
            </div>
          </button>
        ))}
      </div>

      {ceremony && (
        <EndorseScrollCeremony
          open={ceremonyOpen}
          data={ceremony}
          onClose={(navigate) => {
            setCeremonyOpen(false)
            if (navigate) {
              window.location.href = '/student/wallet/endorsements/received'
            }
          }}
        />
      )}
    </DelightContext.Provider>
  )
}

export function useStudentDelight() {
  const ctx = useContext(DelightContext)
  if (!ctx) throw new Error('useStudentDelight must be used within StudentDelightProvider')
  return ctx
}
