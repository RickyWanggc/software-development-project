"use client"

import { useState } from "react"
import {
  Bell,
  CheckCheck,
  Check,
  ExternalLink,
  MessageSquare,
  Laptop,
  User as UserIcon,
  HardDrive,
  CheckCircle2,
  ArrowRight,
} from "lucide-react"
import { useStore } from "@/lib/store"
import type { Notification } from "@/lib/types"

export function NotificationCenter({ onNavigate }: { onNavigate?: (page: any) => void }) {
  const {
    currentUser,
    tickets,
    devices,
    users,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setSelectedTicketForChat,
    setSelectedDeviceForModal,
    setSelectedUserForModal,
    markTicketMessagesAsRead,
  } = useStore()
  const [open, setOpen] = useState(false)
  const [clickedItem, setClickedItem] = useState<string | null>(null)

  // Filter notifications visible to this user
  const visible = notifications.filter((notification) => {
    if (currentUser?.role === "admin") return true
    if (notification.role === "admin") return false
    if (notification.targetUserId && notification.targetUserId !== currentUser?.id) return false
    return true
  })

  const unread = visible.filter((notification) => !notification.read).length

  // Handle clicking a notification: mark read (number goes down) & navigate directly to information
  const handleNotificationClick = async (notification: Notification) => {
    setClickedItem(notification.id)
    await markNotificationRead(notification.id)
    setOpen(false)
    setClickedItem(null)

    const isAdmin = currentUser?.role === "admin"
    const notifType = notification.type || ""
    const titleLower = notification.title.toLowerCase()
    const msgLower = notification.message.toLowerCase()

    // 1. Device Notifications -> Direct to Inventory & open device details modal
    if (
      notifType.startsWith("device_") ||
      titleLower.includes("device") ||
      msgLower.includes("device") ||
      notification.deviceId
    ) {
      onNavigate?.("inventory")

      // Find matching device by ID or by name/model mentioned in message
      const matchingDevice =
        (notification.deviceId && devices.find((d) => d.id === notification.deviceId)) ||
        devices.find((d) => {
          const name = d.name.toLowerCase()
          const model = (d.model || "").toLowerCase()
          return msgLower.includes(name) || titleLower.includes(name) || (model && msgLower.includes(model))
        })

      if (matchingDevice) {
        setSelectedDeviceForModal(matchingDevice)
      }
      return
    }

    // 2. Chat & Ticket Notifications -> Direct to Chat (User) or Tickets/Chat (Admin)
    if (
      notifType === "ticket_reply" ||
      notifType === "ticket_created" ||
      notifType === "ticket_approved" ||
      Boolean(notification.ticketId) ||
      titleLower.includes("ticket") ||
      titleLower.includes("reply") ||
      titleLower.includes("request") ||
      titleLower.includes("message")
    ) {
      if (notification.ticketId) {
        markTicketMessagesAsRead(notification.ticketId)
        const targetTicket = tickets.find((t) => t.id === notification.ticketId)

        if (isAdmin) {
          if (targetTicket) {
            setSelectedTicketForChat(targetTicket)
          }
          onNavigate?.("tickets")
        } else {
          // Direct user straight to Admin Chat
          onNavigate?.("chat")
        }
        return
      }

      if (isAdmin) {
        onNavigate?.("tickets")
      } else {
        onNavigate?.("chat")
      }
      return
    }

    // 3. User Notifications -> Direct to Team Members & open User Details modal
    if (
      notifType.startsWith("user_") ||
      titleLower.includes("user") ||
      titleLower.includes("account") ||
      titleLower.includes("member")
    ) {
      if (isAdmin) {
        onNavigate?.("users")
        const matchingUser = users.find(
          (u) =>
            (notification.targetUserId && u.id === notification.targetUserId) ||
            msgLower.includes(u.name.toLowerCase()) ||
            msgLower.includes(u.email.toLowerCase())
        )
        if (matchingUser) {
          setSelectedUserForModal(matchingUser)
        }
      } else {
        onNavigate?.("profile")
      }
      return
    }

    // 4. Default -> Open full Notifications Center
    onNavigate?.("notifications")
  }

  // Get destination label for the notification
  const getDestinationLabel = (notification: Notification) => {
    const notifType = notification.type || ""
    const titleLower = notification.title.toLowerCase()
    const msgLower = notification.message.toLowerCase()

    if (
      notifType.startsWith("device_") ||
      titleLower.includes("device") ||
      msgLower.includes("device") ||
      notification.deviceId
    ) {
      return { label: "View in Inventory", icon: Laptop }
    }
    if (
      notifType === "ticket_reply" ||
      notifType === "ticket_created" ||
      Boolean(notification.ticketId) ||
      titleLower.includes("reply")
    ) {
      return { label: currentUser?.role === "admin" ? "Open in Tickets" : "Open in Chat", icon: MessageSquare }
    }
    if (notifType.startsWith("user_") || titleLower.includes("user")) {
      return { label: "View Team Member", icon: UserIcon }
    }
    return { label: "View Details", icon: ArrowRight }
  }

  return (
    <div className="relative">
      <button
        aria-label="Notifications"
        onClick={() => setOpen((value) => !value)}
        className="relative flex size-10 items-center justify-center rounded-xl text-muted-foreground transition-all duration-200 hover:bg-secondary hover:text-foreground active:scale-90 cursor-pointer"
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
          {/* Dismiss backdrop */}
          <div
            className="fixed inset-0 z-40 bg-transparent"
            onClick={() => setOpen(false)}
          />

          {/* Apple macOS style Popover Menu */}
          <div className="animate-mac-spring-down mac-glass-strong mac-shadow-lg absolute right-0 top-12 z-50 w-[calc(100vw-2rem)] sm:w-92 max-w-sm rounded-3xl border border-white/20 p-3.5 shadow-2xl backdrop-blur-2xl dark:border-white/10">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border/50 px-2.5 pb-3">
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-foreground">Notifications</h2>
                <p className="text-xs text-muted-foreground">
                  {unread === 0 ? "All caught up" : `${unread} unread update${unread === 1 ? "" : "s"}`}
                </p>
              </div>
              {unread > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    await markAllNotificationsRead()
                  }}
                  className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline active:opacity-75 transition-opacity cursor-pointer"
                >
                  <CheckCheck className="size-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            {/* Notifications List */}
            <div className="flex max-h-96 flex-col overflow-y-auto divide-y divide-border/30 pt-1">
              {visible.slice(0, 10).map((notification) => {
                const isSelected = clickedItem === notification.id
                const destination = getDestinationLabel(notification)
                const DestIcon = destination.icon

                return (
                  <div
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`group flex items-start gap-2.5 p-2.5 text-left rounded-2xl transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                      isSelected
                        ? "bg-primary/15"
                        : notification.read
                        ? "opacity-70 hover:bg-muted/40 hover:opacity-100"
                        : "bg-primary/[0.05] hover:bg-primary/[0.09]"
                    }`}
                  >
                    {/* Unread indicator / Quick dismiss check */}
                    <div className="mt-1 flex flex-col items-center">
                      {!notification.read ? (
                        <button
                          type="button"
                          title="Mark as read"
                          onClick={async (e) => {
                            e.stopPropagation()
                            await markNotificationRead(notification.id)
                          }}
                          className="flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/80 transition-all cursor-pointer shadow-2xs"
                        >
                          <span className="size-1.5 rounded-full bg-white animate-pulse" />
                        </button>
                      ) : (
                        <span className="size-2 rounded-full bg-muted-foreground/30 mt-1" />
                      )}
                    </div>

                    {/* Main Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-foreground tracking-tight truncate">
                          {notification.title}
                        </span>
                        <span className="text-[10px] text-muted-foreground shrink-0 font-mono">
                          {notification.createdAt}
                        </span>
                      </div>

                      <p className="text-xs text-muted-foreground leading-relaxed mt-0.5 line-clamp-2">
                        {notification.message}
                      </p>

                      {/* Direct destination link clue */}
                      <div className="mt-1.5 flex items-center justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1 font-semibold text-primary group-hover:underline">
                          <DestIcon className="size-3" />
                          <span>{destination.label}</span>
                        </span>
                        <span className="text-[10px] text-muted-foreground/60 group-hover:text-primary transition-colors">
                          Click to open →
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}

              {visible.length === 0 && (
                <div className="py-10 text-center text-xs text-muted-foreground">
                  <CheckCircle2 className="size-6 mx-auto mb-1 opacity-40 text-primary" />
                  <p className="font-medium text-foreground">No notifications</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">You are completely up to date.</p>
                </div>
              )}
            </div>

            {/* Footer: View all in Notifications Center */}
            {onNavigate && (
              <div className="border-t border-border/50 pt-2.5 mt-1 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    onNavigate("notifications")
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline active:opacity-75 transition-opacity cursor-pointer"
                >
                  <span>Open Notifications Center</span>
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
