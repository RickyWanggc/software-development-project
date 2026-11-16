"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useStore } from "@/lib/store"
import { initials } from "@/lib/device-ui"
import type { Ticket, TicketSeverity, TicketPriority } from "@/lib/types"
import {
  MessageSquare,
  Send,
  Clock,
  ShieldCheck,
  Search,
  Plus,
  CheckCircle2,
  Info,
  X,
  Archive,
  Lock,
  Inbox,
} from "lucide-react"

export function UserChatPage() {
  const { currentUser, tickets, users, replyToTicket, addTicket, markTicketMessagesAsRead } = useStore()
  const [activeTab, setActiveTab] = useState<"active" | "closed">("active")
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [replyText, setReplyText] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [showNewThreadModal, setShowNewThreadModal] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Filter to all conversation threads belonging to this user
  const userTickets = useMemo(() => {
    return tickets
      .filter((t) => t.userId === currentUser?.id)
      .sort((a, b) => {
        const timeA = a.lastReplyAt ? new Date(a.lastReplyAt).getTime() : new Date(a.createdAt).getTime()
        const timeB = b.lastReplyAt ? new Date(b.lastReplyAt).getTime() : new Date(b.createdAt).getTime()
        return timeB - timeA
      })
  }, [tickets, currentUser?.id])

  // Active tickets: open, in-progress, or pending (not yet approved)
  const activeTickets = useMemo(() => {
    return userTickets.filter((t) => t.status !== "approved")
  }, [userTickets])

  // Closed tickets: when a device is approved, the conversation is closed and hidden away
  const closedTickets = useMemo(() => {
    return userTickets.filter((t) => t.status === "approved")
  }, [userTickets])

  // Current tab tickets list
  const tabTickets = useMemo(() => {
    return activeTab === "active" ? activeTickets : closedTickets
  }, [activeTab, activeTickets, closedTickets])

  // Search filtered tickets
  const filteredTickets = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return tabTickets
    return tabTickets.filter(
      (t) =>
        t.deviceRequested.toLowerCase().includes(q) ||
        t.reason.toLowerCase().includes(q) ||
        (t.lastReplyPreview || "").toLowerCase().includes(q)
    )
  }, [tabTickets, searchQuery])

  // Ensure selectedTicketId is valid for the current tab, or select the first one
  useEffect(() => {
    const isSelectedInTab = tabTickets.some((t) => t.id === selectedTicketId)
    if (!isSelectedInTab) {
      if (tabTickets.length > 0) {
        setSelectedTicketId(tabTickets[0].id)
      } else {
        setSelectedTicketId(null)
      }
    }
  }, [activeTab, tabTickets, selectedTicketId])

  // Active ticket object
  const activeTicket = useMemo(() => {
    if (!selectedTicketId) return tabTickets[0] || null
    return userTickets.find((t) => t.id === selectedTicketId) || tabTickets[0] || null
  }, [userTickets, tabTickets, selectedTicketId])

  const isClosed = activeTicket?.status === "approved"

  // Automatically mark active conversation as read when viewed
  useEffect(() => {
    if (activeTicket?.id && !isClosed) {
      const hasUnread = (activeTicket.messages || []).some(
        (m) =>
          m.senderRole === "admin" &&
          (!activeTicket.userLastReadAt || new Date(m.createdAt) > new Date(activeTicket.userLastReadAt))
      )
      if (hasUnread) {
        markTicketMessagesAsRead(activeTicket.id)
      }
    }
  }, [
    activeTicket?.id,
    activeTicket?.messages?.length,
    activeTicket?.lastReplyAt,
    activeTicket?.userLastReadAt,
    isClosed,
    markTicketMessagesAsRead,
  ])

  const messages = activeTicket?.messages || []

  // Scroll to latest message on change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages.length, activeTicket?.id])

  const handleSendReply = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!activeTicket || isClosed || !replyText.trim() || submitting) return

    setSubmitting(true)
    try {
      await replyToTicket(activeTicket.id, replyText.trim())
      setReplyText("")
    } finally {
      setSubmitting(false)
    }
  }

  function formatTime(isoString?: string) {
    if (!isoString) return ""
    try {
      const date = new Date(isoString)
      const now = new Date()
      const isToday =
        date.getDate() === now.getDate() &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()

      if (isToday) {
        return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      }
      return (
        date.toLocaleDateString([], { month: "short", day: "numeric" }) +
        " · " +
        date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      )
    } catch {
      return ""
    }
  }

  const quickReplies = [
    "Thank you for the update!",
    "When will my equipment be ready for pickup?",
    "I'm having trouble with the login credentials.",
    "Could you check the order tracking number?",
  ]

  // Find admin user for avatar/info
  const adminUser = users.find((u) => u.role === "admin") || {
    name: "Alex Rivera",
    email: "alex.rivera@northwind.co",
    title: "IT Administrator",
    department: "IT Operations",
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Page Header */}
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-xs">
              <MessageSquare className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                  Admin Chat
                </h1>
                <span className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Firestore Sync
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Direct conversations, request status, and message replies with IT Admin {adminUser.name}.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowNewThreadModal(true)}
          className="flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-95 cursor-pointer"
        >
          <Plus className="size-4" />
          <span>New Inquiry / Request</span>
        </button>
      </header>

      {/* Two-Panel Chat Hub Container */}
      <div className="mac-shadow grid grid-cols-1 overflow-hidden rounded-3xl border border-border/80 bg-card md:grid-cols-12 min-h-[580px] max-h-[750px] shadow-xl">
        {/* LEFT COLUMN: Conversation Threads List (4 cols) */}
        <div className="flex flex-col border-b border-border/60 bg-muted/20 md:border-b-0 md:border-r md:col-span-4 lg:col-span-4">
          {/* Tab Selector & Search Header */}
          <div className="p-3 border-b border-border/50 flex flex-col gap-2.5">
            {/* Segmented Tab Switcher */}
            <div className="grid grid-cols-2 rounded-xl bg-muted/60 p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => setActiveTab("active")}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 transition-all cursor-pointer ${
                  activeTab === "active"
                    ? "bg-card text-foreground font-semibold shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <MessageSquare className="size-3.5" />
                <span>Active</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    activeTab === "active"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {activeTickets.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("closed")}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 transition-all cursor-pointer ${
                  activeTab === "closed"
                    ? "bg-card text-foreground font-semibold shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Archive className="size-3.5" />
                <span>Closed</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                    activeTab === "closed"
                      ? "bg-emerald-600 text-white"
                      : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {closedTickets.length}
                </span>
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={activeTab === "active" ? "Search active chats…" : "Search closed chats…"}
                className="w-full rounded-xl border border-border/80 bg-background/80 py-1.5 pl-8 pr-3 text-xs text-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>

          {/* Threads List */}
          <div className="flex-1 overflow-y-auto divide-y divide-border/40 p-2 flex flex-col gap-1">
            {filteredTickets.map((ticket) => {
              const isSelected = activeTicket?.id === ticket.id
              const replyCount = ticket.messages?.length || 0
              const lastReply = ticket.messages?.[ticket.messages.length - 1]
              const isTicketApproved = ticket.status === "approved"
              const unreadInThisTicket = isTicketApproved
                ? 0
                : (ticket.messages || []).filter(
                    (msg) =>
                      msg.senderRole === "admin" &&
                      (!ticket.userLastReadAt || new Date(msg.createdAt) > new Date(ticket.userLastReadAt))
                  ).length

              return (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => {
                    setSelectedTicketId(ticket.id)
                    if (!isTicketApproved) {
                      markTicketMessagesAsRead(ticket.id)
                    }
                  }}
                  className={`group flex flex-col gap-1.5 rounded-2xl p-3 text-left transition-all cursor-pointer ${
                    isSelected
                      ? `bg-card shadow-xs ring-1 ring-border text-foreground border-l-4 ${
                          isTicketApproved ? "border-l-emerald-500" : "border-l-primary"
                        }`
                      : "hover:bg-card/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isTicketApproved && (
                        <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
                      )}
                      <h4 className="font-semibold text-xs text-foreground truncate">
                        {ticket.deviceRequested}
                      </h4>
                    </div>
                    <div className="flex items-center gap-1">
                      {unreadInThisTicket > 0 && (
                        <span className="flex items-center gap-1 rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground animate-pulse shadow-2xs">
                          ● {unreadInThisTicket} new
                        </span>
                      )}
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold capitalize ${
                          isTicketApproved
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : ticket.status === "open"
                            ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                            : "bg-destructive/15 text-destructive"
                        }`}
                      >
                        {isTicketApproved ? "Closed & Approved" : ticket.status}
                      </span>
                    </div>
                  </div>

                  {/* Snippet */}
                  <p className="line-clamp-2 text-[11px] text-muted-foreground leading-snug">
                    {lastReply ? (
                      <span>
                        <strong className="text-foreground font-medium">
                          {lastReply.senderRole === "admin" ? "Alex (Admin)" : "You"}:{" "}
                        </strong>
                        {lastReply.content}
                      </span>
                    ) : (
                      ticket.reason
                    )}
                  </p>

                  {/* Metadata footer */}
                  <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground/80">
                    <span className="flex items-center gap-1">
                      <Clock className="size-2.5" />
                      {formatTime(ticket.lastReplyAt || ticket.createdAt)}
                    </span>

                    <span className="flex items-center gap-1 rounded-md bg-secondary/80 px-1.5 py-0.5 font-medium text-foreground text-[10px]">
                      <MessageSquare className="size-2.5 text-primary" />
                      {replyCount} msg{replyCount === 1 ? "" : "s"}
                    </span>
                  </div>
                </button>
              )
            })}

            {filteredTickets.length === 0 && (
              <div className="py-12 text-center text-xs text-muted-foreground p-4">
                {activeTab === "active" ? (
                  activeTickets.length === 0 ? (
                    <div>
                      <div className="size-10 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-2 text-primary">
                        <Inbox className="size-5" />
                      </div>
                      <p className="font-semibold text-foreground">No active conversations</p>
                      <p className="mt-1 text-muted-foreground text-[11px]">
                        {closedTickets.length > 0
                          ? "All your device requests have been approved and closed."
                          : "You have no open inquiries or requests."}
                      </p>
                      {closedTickets.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("closed")}
                          className="mt-3 inline-flex items-center gap-1 rounded-xl bg-muted px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted/80 transition-all cursor-pointer"
                        >
                          <Archive className="size-3.5" />
                          View Approved Chats ({closedTickets.length})
                        </button>
                      )}
                    </div>
                  ) : (
                    <span>No active chats match &ldquo;{searchQuery}&rdquo;.</span>
                  )
                ) : (
                  <div>
                    <div className="size-10 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-2 text-muted-foreground">
                      <Archive className="size-5" />
                    </div>
                    <p className="font-semibold text-foreground">No closed conversations</p>
                    <p className="mt-1 text-muted-foreground text-[11px]">
                      When equipment requests get approved, their conversations close and are archived here.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick Footer for Active Tab pointing to Closed Section */}
          {activeTab === "active" && closedTickets.length > 0 && (
            <div className="p-2.5 border-t border-border/50 bg-muted/10 text-center">
              <button
                type="button"
                onClick={() => setActiveTab("closed")}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors group cursor-pointer"
              >
                <Archive className="size-3 text-muted-foreground group-hover:text-emerald-500 transition-colors" />
                <span>
                  {closedTickets.length} approved device {closedTickets.length === 1 ? "chat is" : "chats are"} hidden away
                </span>
                <span className="text-primary underline underline-offset-2">View closed</span>
              </button>
            </div>
          )}

          {activeTab === "closed" && (
            <div className="p-2.5 border-t border-border/50 bg-emerald-500/5 text-center">
              <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-1">
                <CheckCircle2 className="size-3 text-emerald-500 shrink-0" />
                <span>Conversation history is safely preserved in the backend.</span>
              </p>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Active / Selected Chat Thread (8 cols) */}
        <div className="flex flex-col md:col-span-8 lg:col-span-8 bg-card">
          {activeTicket ? (
            <>
              {/* Chat Thread Header */}
              <div className="flex items-center justify-between border-b border-border/60 bg-muted/15 px-5 py-3.5 backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-semibold shadow-xs">
                    {initials(adminUser.name)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-sm tracking-tight text-foreground">
                        {adminUser.name}
                      </h3>
                      <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                        <ShieldCheck className="size-3" />
                        IT Admin
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Regarding: <span className="font-medium text-foreground">{activeTicket.deviceRequested}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                      isClosed
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : activeTicket.status === "open"
                        ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                        : "bg-destructive/15 text-destructive"
                    }`}
                  >
                    {isClosed ? (
                      <>
                        <CheckCircle2 className="size-3.5" />
                        Device Approved & Closed
                      </>
                    ) : (
                      `Status: ${activeTicket.status}`
                    )}
                  </span>
                </div>
              </div>

              {/* Message Stream */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4">
                {/* Closed Out Notice Banner if ticket is approved */}
                {isClosed && (
                  <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-xs text-emerald-800 dark:text-emerald-200 shadow-2xs">
                    <CheckCircle2 className="size-4.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-emerald-900 dark:text-emerald-100">
                          Request Approved & Conversation Closed
                        </p>
                        <span className="rounded-full bg-emerald-600/20 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          Archived
                        </span>
                      </div>
                      <p className="text-emerald-700 dark:text-emerald-400 mt-1 text-[11px] leading-relaxed">
                        This equipment request for <strong>{activeTicket.deviceRequested}</strong> has been approved and provisioned into your inventory. The chat has been closed out and moved to the Closed tab, but all conversation data remains safely preserved in your backend records.
                      </p>
                    </div>
                  </div>
                )}

                {/* Initial Request Context Card */}
                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3.5 text-xs text-foreground flex items-start gap-3">
                  <Info className="size-4.5 text-primary shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-foreground">
                        Request #{activeTicket.id}: {activeTicket.deviceRequested}
                      </p>
                      <span className="text-[10px] text-muted-foreground">
                        Submitted {activeTicket.createdAt}
                      </span>
                    </div>
                    <p className="text-muted-foreground mt-1 text-[11px] leading-relaxed">
                      {activeTicket.reason}
                    </p>
                  </div>
                </div>

                {/* Conversation Bubbles */}
                {messages.length === 0 ? (
                  <div className="my-auto py-8 text-center text-xs text-muted-foreground">
                    <MessageSquare className="size-8 mx-auto mb-2 opacity-40 text-primary" />
                    <p className="font-semibold text-foreground">No replies yet</p>
                    <p className="mt-1 text-muted-foreground text-[11px] max-w-sm mx-auto">
                      Send a message to IT Admin {adminUser.name}. All replies are synced with Firestore in real time.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.senderId === currentUser?.id || msg.senderRole === "user"

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col gap-1 max-w-[85%] sm:max-w-[78%] ${
                          isMe ? "self-end items-end" : "self-start items-start"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground">
                          <span className="font-semibold text-foreground">{msg.senderName}</span>
                          <span
                            className={`rounded px-1.5 py-0.2 text-[9px] font-semibold uppercase ${
                              msg.senderRole === "admin"
                                ? "bg-primary/15 text-primary font-bold"
                                : "bg-secondary text-secondary-foreground"
                            }`}
                          >
                            {msg.senderRole}
                          </span>
                          <span>·</span>
                          <span className="text-[10px]">{formatTime(msg.createdAt)}</span>
                        </div>

                        <div
                          className={`rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed shadow-2xs whitespace-pre-wrap break-words ${
                            isMe
                              ? "bg-primary text-primary-foreground rounded-br-xs"
                              : "bg-secondary/70 border border-border/80 text-foreground rounded-bl-xs"
                          }`}
                        >
                          {msg.content}
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer or Closed Banner */}
              {isClosed ? (
                <div className="border-t border-border/60 bg-muted/20 p-4 text-center">
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                    <Lock className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                      This conversation is closed because the device request was approved. All conversation data is permanently saved in the backend.
                    </span>
                  </div>
                </div>
              ) : (
                <>
                  {/* Quick Reply Pills */}
                  <div className="border-t border-border/50 bg-muted/10 px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
                    <span className="text-[10px] font-medium text-muted-foreground shrink-0">Quick reply:</span>
                    {quickReplies.map((qr, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setReplyText(qr)}
                        className="shrink-0 rounded-full border border-border/70 bg-card px-2.5 py-1 text-[10px] text-muted-foreground hover:border-primary/40 hover:text-foreground transition-all active:scale-95 cursor-pointer"
                      >
                        {qr}
                      </button>
                    ))}
                  </div>

                  {/* Message Composer Input Form */}
                  <form
                    onSubmit={handleSendReply}
                    className="border-t border-border/60 bg-card p-3 sm:p-4"
                  >
                    <div className="flex items-center gap-2 rounded-2xl border border-border bg-background px-3.5 py-2 shadow-2xs focus-within:ring-2 focus-within:ring-primary/30">
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={`Reply to Admin ${adminUser.name}… (Press Enter to send)`}
                        disabled={submitting}
                        className="flex-1 bg-transparent text-xs sm:text-sm text-foreground outline-none placeholder:text-muted-foreground"
                      />
                      <button
                        type="submit"
                        disabled={!replyText.trim() || submitting}
                        className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs transition-all hover:bg-primary/90 disabled:opacity-40 cursor-pointer"
                        aria-label="Send reply"
                      >
                        <Send className="size-3.5" />
                      </button>
                    </div>
                  </form>
                </>
              )}
            </>
          ) : (
            <div className="my-auto py-16 text-center text-xs text-muted-foreground p-6">
              <MessageSquare className="size-12 mx-auto mb-3 opacity-30 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">No conversation selected</h3>
              <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
                {activeTab === "active"
                  ? "Select an active conversation thread on the left or start a new inquiry with IT Admin Alex Rivera."
                  : "Select an approved and closed conversation on the left to view the preserved message history."}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* NEW INQUIRY / THREAD MODAL */}
      {showNewThreadModal && (
        <NewInquiryModal
          onClose={() => setShowNewThreadModal(false)}
          onCreate={async (deviceRequested, reason, severity, priority) => {
            await addTicket("new-inquiry", deviceRequested, reason, severity, priority)
            setActiveTab("active")
            setShowNewThreadModal(false)
          }}
        />
      )}
    </div>
  )
}

function NewInquiryModal({
  onClose,
  onCreate,
}: {
  onClose: () => void
  onCreate: (
    deviceRequested: string,
    reason: string,
    severity: TicketSeverity,
    priority: TicketPriority
  ) => Promise<void>
}) {
  const [topic, setTopic] = useState("")
  const [message, setMessage] = useState("")
  const [priority, setPriority] = useState<TicketPriority>("medium")
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!topic.trim() || !message.trim() || submitting) return
    setSubmitting(true)
    try {
      await onCreate(topic.trim(), message.trim(), "medium", priority)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="animate-mac-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-6 backdrop-blur-md"
      onMouseDown={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onMouseDown={(e) => e.stopPropagation()}
        className="animate-mac-scale-in mac-glass-strong mac-shadow-lg flex w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/20 p-6 shadow-2xl dark:border-white/10"
      >
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              New Message to Admin
            </h2>
            <p className="text-xs text-muted-foreground">
              Directly contact IT Admin Alex Rivera regarding equipment, setup, or support.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3.5 text-xs">
          <label className="flex flex-col gap-1 font-medium text-muted-foreground">
            Topic / Equipment Requested
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Ergonomic Keyboard Request, Monitor Connectivity Issue…"
              className="rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-primary/30"
            />
          </label>

          <label className="flex flex-col gap-1 font-medium text-muted-foreground">
            Initial Message / Details
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe what you need or what question you have for IT…"
              className="rounded-xl border border-border bg-background p-3 text-xs text-foreground outline-none focus:ring-2 focus:ring-primary/30"
            />
          </label>

          <div className="flex items-center justify-between">
            <span className="font-medium text-muted-foreground">Priority:</span>
            <div className="flex items-center gap-1.5">
              {(["low", "medium", "high", "urgent"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition-all cursor-pointer ${
                    priority === p
                      ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2 border-t border-border/60 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2 text-xs font-medium text-muted-foreground hover:bg-muted cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!topic.trim() || !message.trim() || submitting}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Sending…" : "Send Message to Admin"}
          </button>
        </div>
      </form>
    </div>
  )
}
