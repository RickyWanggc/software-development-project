"use client"

import { useState } from "react"
import { useStore } from "@/lib/store"
import { initials } from "@/lib/device-ui"
import type { Ticket, TicketStatus } from "@/lib/types"
import { SearchBar } from "./search-bar"
import { Check, X, Clock, MessageSquare, ExternalLink } from "lucide-react"
import { TicketChatModal } from "./ticket-chat-modal"
import { TicketDetailModal } from "./ticket-detail-modal"

const tabs: { id: TicketStatus | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "approved", label: "Approved" },
  { id: "denied", label: "Denied" },
]

const statusChip: Record<string, string> = {
  open: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
  approved: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  denied: "bg-destructive/12 text-destructive",
}

export function TicketsPage() {
  const { tickets, users, setTicketStatus, markTicketMessagesAsRead } = useStore()
  const [query, setQuery] = useState("")
  const [tab, setTab] = useState<TicketStatus | "all">("all")
  const [activeChatTicket, setActiveChatTicket] = useState<Ticket | null>(null)
  const [selectedDetailTicket, setSelectedDetailTicket] = useState<Ticket | null>(null)

  // Keep activeChatTicket and selectedDetailTicket synced with tickets state in store
  const currentChatTicket = activeChatTicket
    ? tickets.find((t) => t.id === activeChatTicket.id) || activeChatTicket
    : null

  const currentDetailTicket = selectedDetailTicket
    ? tickets.find((t) => t.id === selectedDetailTicket.id) || selectedDetailTicket
    : null

  // Helper to count unread messages from the requester for the admin
  function getAdminUnreadCount(ticket: Ticket): number {
    if (!ticket.messages || ticket.messages.length === 0) return 0
    if (ticket.status === "approved") return 0

    let adminLastActiveTime = ticket.adminLastReadAt
      ? new Date(ticket.adminLastReadAt).getTime()
      : 0

    // Any reply sent by admin proves admin read messages up to that timestamp
    for (const msg of ticket.messages) {
      if (msg.senderRole === "admin") {
        const msgTime = new Date(msg.createdAt).getTime()
        if (msgTime > adminLastActiveTime) {
          adminLastActiveTime = msgTime
        }
      }
    }

    return ticket.messages.filter((msg) => {
      if (msg.senderRole === "admin") return false
      const msgTime = new Date(msg.createdAt).getTime()
      return msgTime > adminLastActiveTime
    }).length
  }

  const filtered = tickets.filter((t) => {
    if (tab !== "all" && t.status !== tab) return false
    const q = query.trim().toLowerCase()
    if (!q) return true
    const requester = users.find((u) => u.id === t.userId)
    return [t.deviceRequested, t.reason, requester?.name ?? ""]
      .join(" ")
      .toLowerCase()
      .includes(q)
  })

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Tickets</h1>
        <p className="text-sm text-muted-foreground">
          Review and action device requests from your team.
        </p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-xl bg-secondary/70 p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
                tab === t.id
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="sm:w-72">
          <SearchBar value={query} onChange={setQuery} placeholder="Search tickets…" />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {filtered.map((ticket) => {
          const requester = users.find((u) => u.id === ticket.userId)
          const unreadCount = getAdminUnreadCount(ticket)

          return (
            <div
              key={ticket.id}
              onClick={() => setSelectedDetailTicket(ticket)}
              className="animate-mac-fade-in mac-shadow flex flex-col gap-3.5 rounded-2xl border border-border/70 bg-card p-4 sm:flex-row sm:items-center sm:justify-between transition-all hover:border-primary/40 hover:bg-card/90 cursor-pointer group shadow-2xs"
            >
              {/* Left / Clickable Structured Summary with Info Limit */}
              <div className="flex flex-1 items-center gap-3.5 min-w-0">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary shadow-xs">
                  {requester ? initials(requester.name) : "?"}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                      {ticket.deviceRequested}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${statusChip[ticket.status]}`}
                    >
                      {ticket.status === "open" && <Clock className="size-3" />}
                      {ticket.status}
                    </span>
                    {ticket.status === "approved" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <Check className="size-3" />
                        Added to Inventory
                      </span>
                    )}
                  </div>

                  {/* Clean Structured Info: Requester + Date + Link + Click Hint */}
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {requester?.name ?? "User"} · {requester?.department ?? "Team"} · {ticket.createdAt}
                    </span>

                    {ticket.productUrl && (
                      <a
                        href={ticket.productUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        <ExternalLink className="size-3" />
                        View attached purchase link
                      </a>
                    )}

                    <span className="text-[11px] text-muted-foreground/60 group-hover:text-primary/70 transition-colors">
                      Click ticket to expand details →
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: Direct Actions (Reply, Approve, Deny) */}
              <div
                className="flex flex-wrap items-center gap-2 sm:shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Reply / Chat Button */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveChatTicket(ticket)
                    markTicketMessagesAsRead(ticket.id)
                  }}
                  className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all active:scale-95 shadow-xs cursor-pointer ${
                    unreadCount > 0
                      ? "border-primary/50 bg-primary/10 text-primary hover:bg-primary/15 font-semibold"
                      : "border-border/80 bg-background/80 text-foreground hover:bg-secondary/70"
                  }`}
                >
                  <MessageSquare className={`size-4 ${unreadCount > 0 ? "text-primary" : "text-muted-foreground"}`} />
                  Reply
                  {unreadCount > 0 && (
                    <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground shadow-2xs animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {ticket.status === "open" ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTicketStatus(ticket.id, "approved")}
                      className="flex items-center gap-1.5 rounded-xl bg-emerald-500/12 px-3.5 py-2 text-sm font-medium text-emerald-600 transition-colors hover:bg-emerald-500/20 active:scale-95 dark:text-emerald-400 cursor-pointer"
                    >
                      <Check className="size-4" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => setTicketStatus(ticket.id, "denied")}
                      className="flex items-center gap-1.5 rounded-xl bg-destructive/10 px-3.5 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/20 active:scale-95 cursor-pointer"
                    >
                      <X className="size-4" />
                      Deny
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setTicketStatus(ticket.id, "open")}
                    className="rounded-xl px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted active:scale-95 cursor-pointer"
                  >
                    Reopen
                  </button>
                )}
              </div>
            </div>
          )
        })}

        {filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
            No tickets to show.
          </div>
        )}
      </div>

      {/* Pop-up Modal expanding on Ticket Details */}
      {currentDetailTicket && (
        <TicketDetailModal
          ticket={currentDetailTicket}
          onClose={() => setSelectedDetailTicket(null)}
          onOpenChat={(ticket) => {
            setActiveChatTicket(ticket)
            markTicketMessagesAsRead(ticket.id)
          }}
        />
      )}

      {/* Reply / Chat Modal */}
      {currentChatTicket && (
        <TicketChatModal
          ticket={currentChatTicket}
          onClose={() => setActiveChatTicket(null)}
        />
      )}
    </div>
  )
}
