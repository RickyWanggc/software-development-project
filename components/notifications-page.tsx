"use client"

import { useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import {
  Bell,
  CheckCheck,
  HardDrive,
  User as UserIcon,
  Laptop,
  CheckCircle2,
  Clock,
  MessageSquare,
  Reply,
  Send,
  X,
  ExternalLink,
  Search,
  Check,
} from "lucide-react"

export function NotificationsPage() {
  const {
    notifications,
    tickets,
    users,
    currentUser,
    markNotificationRead,
    markAllNotificationsRead,
    setSelectedTicketForChat,
    replyToTicket,
    markTicketMessagesAsRead,
  } = useStore()

  const [filterType, setFilterType] = useState<"all" | "chat" | "unread" | "device" | "user">("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [activeInlineReplyId, setActiveInlineReplyId] = useState<string | null>(null)
  const [replyText, setReplyText] = useState("")
  const [sendingReply, setSendingReply] = useState(false)
  const [successToastId, setSuccessToastId] = useState<string | null>(null)

  // Filter based on role access
  const roleFilteredNotifications = useMemo(() => {
    return notifications.filter((notif) => {
      // Role check: if not admin, only see notifications meant for user or all or targeted
      if (currentUser?.role !== "admin") {
        if (notif.role === "admin") return false
        if (notif.targetUserId && notif.targetUserId !== currentUser?.id) return false
      }
      return true
    })
  }, [notifications, currentUser])

  // Category counts
  const counts = useMemo(() => {
    const all = roleFilteredNotifications.length
    const unread = roleFilteredNotifications.filter((n) => !n.read).length
    const chat = roleFilteredNotifications.filter(
      (n) => n.type === "ticket_reply" || n.type === "ticket_created" || Boolean(n.ticketId)
    ).length
    const device = roleFilteredNotifications.filter((n) => n.type?.startsWith("device_")).length
    const user = roleFilteredNotifications.filter((n) => n.type?.startsWith("user_")).length
    return { all, unread, chat, device, user }
  }, [roleFilteredNotifications])

  // Apply active category filter and search query
  const visibleNotifications = useMemo(() => {
    return roleFilteredNotifications.filter((notif) => {
      if (filterType === "unread" && notif.read) return false
      if (
        filterType === "chat" &&
        notif.type !== "ticket_reply" &&
        notif.type !== "ticket_created" &&
        !notif.ticketId
      ) {
        return false
      }
      if (filterType === "device" && !notif.type?.startsWith("device_")) return false
      if (filterType === "user" && !notif.type?.startsWith("user_")) return false

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const matchesTitle = notif.title.toLowerCase().includes(q)
        const matchesMsg = notif.message.toLowerCase().includes(q)
        return matchesTitle || matchesMsg
      }

      return true
    })
  }, [roleFilteredNotifications, filterType, searchQuery])

  function getNotifIcon(type?: string) {
    if (type === "ticket_reply" || type === "ticket_created") {
      return <MessageSquare className="size-4 text-primary" />
    }
    if (type === "device_assigned") return <Laptop className="size-4 text-indigo-600 dark:text-indigo-400" />
    if (type === "device_available" || type === "ticket_approved") {
      return <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
    }
    if (type === "device_created" || type === "device_deleted" || type === "device_updated") {
      return <HardDrive className="size-4 text-blue-600 dark:text-blue-400" />
    }
    if (type === "user_created" || type === "user_updated") {
      return <UserIcon className="size-4 text-amber-600 dark:text-amber-400" />
    }
    return <Bell className="size-4 text-primary" />
  }

  // Handle direct inline reply submit
  const handleSendInlineReply = async (ticketId: string, notifId: string) => {
    if (!replyText.trim() || sendingReply) return

    setSendingReply(true)
    try {
      await replyToTicket(ticketId, replyText.trim())
      await markNotificationRead(notifId)
      await markTicketMessagesAsRead(ticketId)
      setReplyText("")
      setActiveInlineReplyId(null)
      setSuccessToastId(notifId)
      setTimeout(() => setSuccessToastId(null), 3000)
    } finally {
      setSendingReply(false)
    }
  }

  // Helper to get requester name for the ticket
  const getTicketRequesterName = (ticketId?: string) => {
    if (!ticketId) return "Requester"
    const ticket = tickets.find((t) => t.id === ticketId)
    if (!ticket) return "Requester"
    const user = users.find((u) => u.id === ticket.userId)
    return user?.name || "Requester"
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Notifications Center
            </h1>
            {counts.unread > 0 && (
              <span className="flex items-center rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground shadow-xs animate-pulse">
                {counts.unread} Unread
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            System alerts, chat replies, and real-time inventory updates with direct reply actions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {counts.unread > 0 && (
            <button
              type="button"
              onClick={() => markAllNotificationsRead()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground shadow-xs hover:bg-muted transition-all active:scale-95 cursor-pointer"
            >
              <CheckCheck className="size-3.5 text-primary" />
              <span>Mark all as read</span>
            </button>
          )}
        </div>
      </header>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5 rounded-2xl bg-muted/60 p-1">
          {(
            [
              ["all", `All Updates (${counts.all})`, Bell],
              ["chat", `Chat Activity (${counts.chat})`, MessageSquare],
              ["unread", `Unread (${counts.unread})`, CheckCircle2],
              ["device", `Device Activity (${counts.device})`, Laptop],
              ["user", `User Activity (${counts.user})`, UserIcon],
            ] as const
          ).map(([key, label, Icon]) => {
            const isSelected = filterType === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilterType(key)}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? "bg-card text-foreground shadow-xs ring-1 ring-border"
                    : "text-muted-foreground hover:bg-card/40 hover:text-foreground"
                }`}
              >
                <Icon className={`size-3.5 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                <span>{label}</span>
              </button>
            )
          })}
        </div>

        {/* Search */}
        <div className="relative sm:w-64">
          <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notifications…"
            className="w-full rounded-xl border border-border/80 bg-background/80 py-1.5 pl-8 pr-3 text-xs text-foreground outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>

      {/* Notifications List */}
      <section className="mac-shadow flex flex-col divide-y divide-border/60 overflow-hidden rounded-3xl border border-border/70 bg-card shadow-xl">
        {visibleNotifications.map((notif) => {
          const hasTicketLink = Boolean(notif.ticketId)
          const targetTicket = notif.ticketId
            ? tickets.find((t) => t.id === notif.ticketId)
            : null
          const isInlineOpen = activeInlineReplyId === notif.id
          const isChatActivity =
            notif.type === "ticket_reply" || notif.type === "ticket_created" || hasTicketLink
          const isSuccess = successToastId === notif.id

          const handleNotificationClick = () => {
            markNotificationRead(notif.id)
            if (targetTicket) {
              markTicketMessagesAsRead(targetTicket.id)
              setSelectedTicketForChat(targetTicket)
            }
          }

          return (
            <div
              key={notif.id}
              onClick={handleNotificationClick}
              className={`flex flex-col sm:flex-row sm:items-start gap-3.5 p-4 transition-colors cursor-pointer ${
                notif.read ? "opacity-80 hover:bg-muted/40" : "bg-primary/[0.04] hover:bg-primary/[0.07]"
              }`}
            >
              {/* Type Icon Badge */}
              <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-secondary/80 shadow-2xs mt-0.5">
                {getNotifIcon(notif.type)}
              </div>

              {/* Notification Main Info */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`size-2 rounded-full shrink-0 ${
                      notif.read ? "bg-transparent" : "bg-primary animate-pulse"
                    }`}
                  />
                  <h3 className="text-sm font-semibold text-foreground">
                    {notif.title}
                  </h3>

                  {isChatActivity && (
                    <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                      <MessageSquare className="size-2.5" />
                      Chat
                    </span>
                  )}

                  <span className="ml-auto text-xs text-muted-foreground font-mono shrink-0">
                    {notif.createdAt}
                  </span>
                </div>

                <p className="mt-1 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {notif.message}
                </p>

                {/* Success Feedback Toast */}
                {isSuccess && (
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/25 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 animate-in fade-in">
                    <Check className="size-3.5" />
                    <span>Reply sent directly to requester!</span>
                  </div>
                )}

                {/* Reply & Conversation Action Toolbar for Chat/Ticket Notifications */}
                {hasTicketLink && targetTicket && (
                  <div
                    className="mt-2.5 flex flex-wrap items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Toggle Quick Reply Input */}
                    <button
                      type="button"
                      onClick={() => {
                        if (isInlineOpen) {
                          setActiveInlineReplyId(null)
                          setReplyText("")
                        } else {
                          setActiveInlineReplyId(notif.id)
                          setReplyText("")
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground shadow-2xs transition-all active:scale-95 cursor-pointer"
                    >
                      <Reply className="size-3.5" />
                      <span>{isInlineOpen ? "Cancel" : "Reply"}</span>
                    </button>

                    {/* Open Full Chat Modal */}
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationRead(notif.id)
                        markTicketMessagesAsRead(targetTicket.id)
                        setSelectedTicketForChat(targetTicket)
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-background/80 px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-all cursor-pointer"
                    >
                      <ExternalLink className="size-3" />
                      <span>Open Full Chat</span>
                    </button>

                    <span className="text-[11px] text-muted-foreground/70">
                      Ticket #{targetTicket.id} · {targetTicket.deviceRequested}
                    </span>
                  </div>
                )}

                {/* Inline Quick Reply Composer */}
                {isInlineOpen && hasTicketLink && targetTicket && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mt-3 flex items-center gap-2 rounded-2xl border border-primary/30 bg-background/95 p-2 shadow-sm animate-in fade-in"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault()
                          handleSendInlineReply(targetTicket.id, notif.id)
                        }
                      }}
                      placeholder={`Reply to ${getTicketRequesterName(targetTicket.id)}… (Press Enter to send)`}
                      className="flex-1 bg-transparent px-2 text-xs sm:text-sm text-foreground outline-none placeholder:text-muted-foreground"
                      disabled={sendingReply}
                    />
                    <button
                      type="button"
                      onClick={() => handleSendInlineReply(targetTicket.id, notif.id)}
                      disabled={!replyText.trim() || sendingReply}
                      className="flex size-7 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs transition-all hover:bg-primary/90 disabled:opacity-40 cursor-pointer"
                      aria-label="Send reply"
                    >
                      <Send className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveInlineReplyId(null)
                        setReplyText("")
                      }}
                      className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                      aria-label="Cancel reply"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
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
