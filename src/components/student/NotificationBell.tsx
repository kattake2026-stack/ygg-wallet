'use client'

import { formatDistanceToNow } from 'date-fns'
import { ja } from 'date-fns/locale'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

type Notification = {
  id: string
  type: string
  title: string
  body: string | null
  is_read: boolean
  created_at: string
  action_url: string | null
  data: Record<string, unknown> | null
}

type Props = {
  initialUnread: number
}

function notificationIcon(type: string) {
  switch (type) {
    case 'endorse_request_received':
      return { icon: 'ti-mail', color: '#e63950', bg: '#FCEBEB' }
    case 'disclosure_request':
      return { icon: 'ti-share', color: '#185FA5', bg: '#E6F1FB' }
    case 'disclosure_approved':
      return { icon: 'ti-check', color: '#085041', bg: '#e8f4ec' }
    case 'disclosure_rejected':
      return { icon: 'ti-x', color: '#633806', bg: '#FCEBEB' }
    case 'vc_issued':
      return { icon: 'ti-certificate', color: '#085041', bg: '#e8f4ec' }
    case 'endorse_completed':
      return { icon: 'ti-star', color: '#BA7517', bg: '#FAEEDA' }
    default:
      return { icon: 'ti-bell', color: '#566270', bg: '#f4f6f9' }
  }
}

export default function NotificationBell({ initialUnread }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(initialUnread)
  const [loading, setLoading] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const fetchNotifications = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/notifications')
      const json = await res.json()
      if (json.data) {
        setNotifications(json.data.notifications ?? [])
        setUnreadCount(json.data.unread_count ?? 0)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  const handleToggle = () => {
    const next = !open
    setOpen(next)
    if (next) fetchNotifications()
  }

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.is_read) {
      await fetch(`/api/notifications/${notification.id}/read`, { method: 'PUT' })
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notification.id ? { ...n, is_read: true } : n
        )
      )
      setUnreadCount((c) => Math.max(0, c - 1))
    }

    setOpen(false)

    if (notification.action_url) {
      router.push(notification.action_url)
      return
    }

    if (notification.type === 'endorse_completed') {
      const vcId = notification.data?.vc_id
      router.push(
        typeof vcId === 'string'
          ? `/student/wallet/endorsements/received?vc=${vcId}`
          : '/student/wallet/endorsements/received'
      )
      return
    }

    if (notification.type === 'disclosure_request') {
      router.push('/student/wallet/share?tab=req')
    }
  }

  const handleMarkAllRead = async () => {
    const res = await fetch('/api/notifications/read-all', { method: 'PUT' })
    if (!res.ok) return

    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
    setUnreadCount(0)
  }

  return (
    <div ref={containerRef} className="relative z-50">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="通知"
        aria-expanded={open}
        className="relative flex h-[34px] items-center gap-1 rounded-[10px] border border-black/10 bg-white px-3 text-xs text-[#566270] hover:bg-[#f4f6f9] transition-colors"
      >
        <i className="ti ti-bell text-base" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gradient-to-br from-[#ff7a9c] to-[#e63950] px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-[100] w-[340px] overflow-hidden rounded-xl border border-black/10 bg-white shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
          <div className="flex items-center justify-between border-b border-black/5 px-4 py-3">
            <span className="text-sm font-bold text-[#15202e]">通知</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-[11px] text-[#2a9d6f] hover:underline"
              >
                すべて既読
              </button>
            )}
          </div>

          <div className="max-h-[360px] overflow-y-auto">
            {loading && notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#93a0ad]">
                読み込み中...
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#93a0ad]">
                通知はありません
              </div>
            ) : (
              notifications.map((n) => {
                const style = notificationIcon(n.type)
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleNotificationClick(n)}
                    className={`w-full flex gap-3 px-4 py-3 text-left border-b border-black/5 last:border-b-0 transition-colors hover:bg-[#f4f6f9] ${
                      !n.is_read ? 'bg-[#fafbfc]' : ''
                    }`}
                  >
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                      style={{ backgroundColor: style.bg, color: style.color }}
                    >
                      <i className={`ti ${style.icon} text-base`} aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-2">
                        <div
                          className={`text-xs font-medium leading-snug ${
                            n.is_read ? 'text-[#566270]' : 'text-[#15202e]'
                          }`}
                        >
                          {n.title}
                        </div>
                        {!n.is_read && (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#e63950]" />
                        )}
                      </div>
                      {n.body && (
                        <p className="text-[11px] text-[#566270] mt-0.5 line-clamp-2">
                          {n.body}
                        </p>
                      )}
                      <p className="text-[10px] text-[#93a0ad] mt-1">
                        {formatDistanceToNow(new Date(n.created_at), {
                          addSuffix: true,
                          locale: ja,
                        })}
                      </p>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
