"use client"

import { useState } from "react"
import { useStore } from "@/lib/store"
import { initials } from "@/lib/device-ui"
import type { Ticket, TicketStatus } from "@/lib/types"
import { SearchBar } from "./search-bar"
import { Check, X, Clock, MessageSquare } from "lucide-react"
import { TicketChatModal } from "./ticket-chat-modal"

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
  const { tickets, users, setTicketStatus } = useStore()
  const [query, setQuery] = useState("")
  const [tab, setTab] = useState<TicketStatus | "all">("all")
  const [activeChatTicket, setActiveChatTicket] = useState<Ticket | null>(null)

  // Keep activeChatTicket synced with tickets state in store
  const currentChatTicket = activeChatTicket
    ? tickets.find((t) => t.id === activeChatTicket.id) || activeChatTicket
    : null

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
          const replyCount = ticket.messages?.length || 0

          return (
            <div
              key={ticket.id}
              className="animate-mac-fade-in mac-shadow flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-5 sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 items-start gap-3.5">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                  {requester ? initials(requester.name) : "?"}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{ticket.deviceRequested}</p>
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
                  <p className="mt-0.5 text-sm text-muted-foreground">{ticket.reason}</p>
                  <p className="mt-1.5 text-[11px] text-muted-foreground/70">
                    {requester?.name} · {requester?.department} · {ticket.createdAt}
                  </p>
                  {ticket.productUrl && (
                    <a
                      href={ticket.productUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex text-xs font-medium text-primary hover:underline"
                    >
                      View attached purchase link
                    </a>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                {/* Reply / Chat Button */}
                <button
                  onClick={() => setActiveChatTicket(ticket)}
                  className="flex items-center gap-1.5 rounded-xl border border-border/80 bg-background/80 px-3.5 py-2 text-sm font-medium text-foreground transition-all hover:bg-secondary/70 active:scale-95 shadow-xs"
                >
                  <MessageSquare className="size-4 text-primary" />
                  Reply
                  {replyCount > 0 && (
                    <span className="flex size-5 items-center justify-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary">
                      {replyCount}
                    </span>
                  )}
                </button>

                {ticket.status === "open" ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setTicketStatus(ticket.id, "approved")}
                      className="flex items-center gap-1.5 rounded-xl bg-emerald-500/12 px-3.5 py-2 text-sm font-medium text-emerald-600 transition-colors hover:bg-emerald-500/20 active:scale-95 dark:text-emerald-400"
                    >
                      <Check className="size-4" />
                      Approve
                    </button>
                    <button
                      onClick={() => setTicketStatus(ticket.id, "denied")}
                      className="flex items-center gap-1.5 rounded-xl bg-destructive/10 px-3.5 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/20 active:scale-95"
                    >
                      <X className="size-4" />
                      Deny
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setTicketStatus(ticket.id, "open")}
                    className="rounded-xl px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted active:scale-95"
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

      {currentChatTicket && (
        <TicketChatModal
          ticket={currentChatTicket}
          onClose={() => setActiveChatTicket(null)}
        />
      )}
    </div>
  )
}
