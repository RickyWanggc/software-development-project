"use client"

import { useState } from "react"
import { Bell, CheckCheck, ExternalLink } from "lucide-react"
import { useStore } from "@/lib/store"

export function NotificationCenter({ onNavigate }: { onNavigate?: (page: any) => void }) {
  const { currentUser, notifications, markNotificationRead, markAllNotificationsRead } = useStore()
  const [open, setOpen] = useState(false)

  const visible = notifications.filter((notification) => {
    if (currentUser?.role === "admin") return true
    if (notification.role === "admin") return false
    if (notification.targetUserId && notification.targetUserId !== currentUser?.id) return false
    return true
  })

  const unread = visible.filter((notification) => !notification.read).length

  return (
    <div className="relative">
      <button
        aria-label="Notifications"
        onClick={() => setOpen((value) => !value)}
        className="relative flex size-10 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="animate-mac-scale-in absolute right-0 top-12 z-50 w-[calc(100vw-2rem)] sm:w-84 max-w-sm rounded-2xl border border-border bg-card p-3 shadow-2xl">
          <div className="flex items-center justify-between border-b border-border px-2 pb-3">
            <div>
              <h2 className="text-sm font-semibold">Notifications</h2>
              <p className="text-xs text-muted-foreground">{unread} unread updates</p>
            </div>
            {unread > 0 && (
              <button
                onClick={markAllNotificationsRead}
                className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <CheckCheck className="size-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="flex max-h-80 flex-col overflow-y-auto divide-y divide-border/40">
            {visible.slice(0, 8).map((notification) => (
              <button
                key={notification.id}
                onClick={() => markNotificationRead(notification.id)}
                className={`flex flex-col gap-1 p-2.5 text-left transition-colors hover:bg-muted/40 rounded-xl ${
                  notification.read ? "opacity-70" : "bg-primary/[0.04]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`size-1.5 rounded-full ${
                      notification.read ? "bg-muted-foreground/40" : "bg-primary"
                    }`}
                  />
                  <span className="text-xs font-semibold">{notification.title}</span>
                  <span className="ml-auto text-[10px] text-muted-foreground">
                    {notification.createdAt}
                  </span>
                </div>
                <p className="pl-3.5 text-xs text-muted-foreground">{notification.message}</p>
              </button>
            ))}

            {visible.length === 0 && (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No notifications right now.
              </div>
            )}
          </div>

          {onNavigate && (
            <div className="border-t border-border pt-2 text-center">
              <button
                onClick={() => {
                  setOpen(false)
                  onNavigate("notifications")
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                View all notifications
                <ExternalLink className="size-3" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
