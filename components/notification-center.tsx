"use client"

import { useState } from "react"
import { Bell, CheckCheck, ExternalLink, MessageSquare } from "lucide-react"
import { useStore } from "@/lib/store"

export function NotificationCenter({ onNavigate }: { onNavigate?: (page: any) => void }) {
  const {
    currentUser,
    tickets,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setSelectedTicketForChat,
  } = useStore()
  const [open, setOpen] = useState(false)
  const [clickedItem, setClickedItem] = useState<string | null>(null)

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
        className="relative flex size-10 items-center justify-center rounded-xl text-muted-foreground transition-all duration-200 hover:bg-secondary hover:text-foreground active:scale-90"
      >
        <Bell className="size-5 transition-transform duration-200 active:rotate-12" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground shadow-xs animate-apple-bounce">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          {/* Subtle dismiss backdrop */}
          <div
            className="fixed inset-0 z-40 bg-transparent"
            onClick={() => setOpen(false)}
          />

          {/* Apple macOS style Popover Menu */}
          <div className="animate-mac-spring-down mac-glass-strong mac-shadow-lg absolute right-0 top-12 z-50 w-[calc(100vw-2rem)] sm:w-88 max-w-sm rounded-3xl border border-white/20 p-3.5 shadow-2xl backdrop-blur-2xl dark:border-white/10">
            <div className="flex items-center justify-between border-b border-border/50 px-2.5 pb-3">
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-foreground">Notifications</h2>
                <p className="text-xs text-muted-foreground">{unread} unread updates</p>
              </div>
              {unread > 0 && (
                <button
                  onClick={markAllNotificationsRead}
                  className="flex items-center gap-1 text-xs font-medium text-primary hover:underline active:opacity-75 transition-opacity"
                >
                  <CheckCheck className="size-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="flex max-h-84 flex-col overflow-y-auto divide-y divide-border/30 pt-1">
              {visible.slice(0, 8).map((notification) => {
                const hasTicketLink = Boolean(notification.ticketId)
                const isSelected = clickedItem === notification.id

                const handleNotificationClick = () => {
                  setClickedItem(notification.id)
                  setTimeout(() => {
                    markNotificationRead(notification.id)
                    if (notification.ticketId) {
                      const targetTicket = tickets.find((t) => t.id === notification.ticketId)
                      if (targetTicket) {
                        setSelectedTicketForChat(targetTicket)
                        setOpen(false)
                      }
                    }
                    setClickedItem(null)
                  }, 120)
                }

                return (
                  <button
                    key={notification.id}
                    onClick={handleNotificationClick}
                    className={`flex flex-col gap-1 p-2.5 text-left rounded-2xl transition-all duration-150 active:scale-[0.97] ${
                      isSelected
                        ? "bg-primary/15 scale-[0.98]"
                        : notification.read
                        ? "opacity-70 hover:bg-muted/40"
                        : "bg-primary/[0.06] hover:bg-primary/[0.10]"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`size-2 rounded-full transition-transform duration-200 ${
                          notification.read
                            ? "bg-muted-foreground/30 scale-75"
                            : "bg-primary shadow-xs animate-pulse"
                        }`}
                      />
                      <span className="text-xs font-semibold text-foreground tracking-tight">
                        {notification.title}
                      </span>
                      <span className="ml-auto text-[10px] text-muted-foreground">
                        {notification.createdAt}
                      </span>
                    </div>
                    <p className="pl-4 text-xs text-muted-foreground leading-relaxed">
                      {notification.message}
                    </p>
                    {hasTicketLink && (
                      <span className="ml-4 mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                        <MessageSquare className="size-3" />
                        Open conversation
                      </span>
                    )}
                  </button>
                )
              })}

              {visible.length === 0 && (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No notifications right now.
                </div>
              )}
            </div>

            {onNavigate && (
              <div className="border-t border-border/50 pt-2.5 mt-1 text-center">
                <button
                  onClick={() => {
                    setOpen(false)
                    onNavigate("notifications")
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline active:opacity-75 transition-opacity"
                >
                  View all notifications
                  <ExternalLink className="size-3" />
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
