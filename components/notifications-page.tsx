"use client"

import { useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import {
  Bell,
  CheckCheck,
  Filter,
  HardDrive,
  User as UserIcon,
  Sparkles,
  Laptop,
  CheckCircle2,
  Clock,
  Info,
  MessageSquare,
} from "lucide-react"

export function NotificationsPage() {
  const {
    notifications,
    tickets,
    currentUser,
    markNotificationRead,
    markAllNotificationsRead,
    setSelectedTicketForChat,
  } = useStore()

  const [filterType, setFilterType] = useState<"all" | "unread" | "device" | "user">("all")

  // Filter based on role access & active filter
  const visibleNotifications = useMemo(() => {
    return notifications.filter((notif) => {
      // Role check: if not admin, only see notifications meant for user or all or targeted
      if (currentUser?.role !== "admin") {
        if (notif.role === "admin") return false
        if (notif.targetUserId && notif.targetUserId !== currentUser?.id) return false
      }

      if (filterType === "unread") return !notif.read
      if (filterType === "device") return notif.type?.startsWith("device_")
      if (filterType === "user") return notif.type?.startsWith("user_")
      return true
    })
  }, [notifications, currentUser, filterType])

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => {
      if (currentUser?.role !== "admin") {
        if (n.role === "admin") return false
        if (n.targetUserId && n.targetUserId !== currentUser?.id) return false
      }
      return !n.read
    }).length
  }, [notifications, currentUser])

  function getNotifIcon(type?: string) {
    if (type === "ticket_reply") return <MessageSquare className="size-4 text-primary" />
    if (type === "device_assigned") return <Laptop className="size-4 text-indigo-600" />
    if (type === "device_available") return <CheckCircle2 className="size-4 text-emerald-600" />
    if (type === "device_created") return <HardDrive className="size-4 text-blue-600" />
    if (type === "user_created" || type === "user_updated") return <UserIcon className="size-4 text-amber-600" />
    return <Bell className="size-4 text-primary" />
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Notifications Center</h1>
            {unreadCount > 0 && (
              <span className="flex items-center rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
                {unreadCount} Unread
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            System alerts, device inventory updates, and role-based notifications.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={() => markAllNotificationsRead()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-medium shadow-sm hover:bg-muted"
            >
              <CheckCheck className="size-3.5 text-primary" />
              Mark all as read
            </button>
          )}
        </div>
      </header>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {([
          ["all", "All Updates"],
          ["unread", `Unread (${unreadCount})`],
          ["device", "Device Activity"],
          ["user", "User Activity"],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilterType(key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
              filterType === key
                ? "bg-primary text-primary-foreground shadow"
                : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      <section className="mac-shadow flex flex-col divide-y divide-border/60 overflow-hidden rounded-3xl border border-border/70 bg-card">
        {visibleNotifications.map((notif) => {
          const hasTicketLink = Boolean(notif.ticketId)
          const handleNotificationClick = () => {
            markNotificationRead(notif.id)
            if (notif.ticketId) {
              const targetTicket = tickets.find((t) => t.id === notif.ticketId)
              if (targetTicket) {
                setSelectedTicketForChat(targetTicket)
              }
            }
          }

          return (
            <div
              key={notif.id}
              onClick={handleNotificationClick}
              className={`flex cursor-pointer items-start gap-3.5 p-4 transition-colors hover:bg-muted/30 ${
                notif.read ? "opacity-75" : "bg-primary/[0.03]"
              }`}
            >
              <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-secondary/80">
                {getNotifIcon(notif.type)}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className={`size-1.5 rounded-full ${notif.read ? "bg-transparent" : "bg-primary"}`} />
                  <h3 className="text-sm font-semibold text-foreground">{notif.title}</h3>
                  <span className="ml-auto text-xs text-muted-foreground font-mono">
                    {notif.createdAt}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{notif.message}</p>
                {hasTicketLink && (
                  <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline">
                    <MessageSquare className="size-3.5" />
                    Open conversation
                  </span>
                )}
              </div>
            </div>
          )
        })}

        {visibleNotifications.length === 0 && (
          <div className="py-16 text-center text-sm text-muted-foreground">
            No notifications match your current filter.
          </div>
        )}
      </section>
    </div>
  )
}
