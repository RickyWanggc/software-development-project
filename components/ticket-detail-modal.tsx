"use client"

import { useEffect } from "react"
import { useStore } from "@/lib/store"
import { initials } from "@/lib/device-ui"
import type { Ticket } from "@/lib/types"
import {
  X,
  Check,
  Clock,
  MessageSquare,
  ExternalLink,
  ShieldCheck,
  User,
  Calendar,
  Building2,
  AlertCircle,
  FileText,
  Tag,
  Paperclip,
  CheckCircle2,
  Mail,
  MapPin,
  Laptop,
} from "lucide-react"

interface TicketDetailModalProps {
  ticket: Ticket
  onClose: () => void
  onOpenChat: (ticket: Ticket) => void
}

const statusChip: Record<string, string> = {
  open: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20",
  approved: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20",
  denied: "bg-destructive/15 text-destructive border border-destructive/20",
}

const priorityColors: Record<string, string> = {
  low: "bg-secondary text-muted-foreground",
  medium: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  high: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  urgent: "bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold",
}

export function TicketDetailModal({ ticket, onClose, onOpenChat }: TicketDetailModalProps) {
  const { users, setTicketStatus, markTicketMessagesAsRead } = useStore()
  const requester = users.find((u) => u.id === ticket.userId)
  const messagesCount = ticket.messages?.length || 0

  // Count unread messages for admin
  let adminLastActiveTime = ticket.adminLastReadAt
    ? new Date(ticket.adminLastReadAt).getTime()
    : 0

  if (ticket.messages) {
    for (const msg of ticket.messages) {
      if (msg.senderRole === "admin") {
        const msgTime = new Date(msg.createdAt).getTime()
        if (msgTime > adminLastActiveTime) {
          adminLastActiveTime = msgTime
        }
      }
    }
  }

  const unreadCount =
    ticket.status === "approved"
      ? 0
      : (ticket.messages || []).filter((msg) => {
          if (msg.senderRole === "admin") return false
          return new Date(msg.createdAt).getTime() > adminLastActiveTime
        }).length

  // Close on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [onClose])

  return (
    <div
      className="animate-mac-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-6 backdrop-blur-md"
      onMouseDown={onClose}
    >
      <div
        className="animate-mac-scale-in mac-glass-strong mac-shadow-lg flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/20 shadow-2xl dark:border-white/10"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Apple Style Window Header */}
        <div className="flex items-center justify-between border-b border-border/60 bg-muted/20 px-6 py-4 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-xs">
              <FileText className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  Ticket #{ticket.id}
                </h2>
                <span
                  className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusChip[ticket.status]}`}
                >
                  {ticket.status === "open" && <Clock className="size-3" />}
                  {ticket.status === "approved" && <CheckCircle2 className="size-3" />}
                  {ticket.status}
                </span>
                {ticket.status === "approved" && (
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    Added to Inventory
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Submitted on {ticket.createdAt}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-full bg-secondary/80 text-muted-foreground transition-all hover:bg-secondary hover:text-foreground active:scale-95 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5 text-xs sm:text-sm">
          {/* Equipment Requested Card */}
          <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-2xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Equipment Requested
            </span>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  <Laptop className="size-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-foreground">
                    {ticket.deviceRequested}
                  </h3>
                  {ticket.deviceId && (
                    <p className="text-xs text-muted-foreground">
                      Target Device / Asset ID: {ticket.deviceId}
                    </p>
                  )}
                </div>
              </div>

              {/* Priority & Severity badges */}
              <div className="flex items-center gap-1.5">
                {ticket.priority && (
                  <span
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${
                      priorityColors[ticket.priority] || "bg-secondary text-foreground"
                    }`}
                  >
                    Priority: {ticket.priority}
                  </span>
                )}
                {ticket.severity && (
                  <span className="rounded-lg bg-secondary/80 px-2.5 py-1 text-xs font-medium text-muted-foreground capitalize">
                    Severity: {ticket.severity}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Full Reason & Business Justification */}
          <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-2xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Business Reason & Notes
            </span>
            <p className="mt-2 text-sm text-foreground leading-relaxed whitespace-pre-wrap rounded-xl bg-muted/30 p-3.5 border border-border/50">
              {ticket.reason}
            </p>
          </div>

          {/* Attached Purchase Link */}
          {ticket.productUrl && (
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 shadow-2xs flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                  Attached Purchase Link
                </span>
                <p className="mt-1 text-xs text-foreground truncate font-medium">
                  {ticket.productUrl}
                </p>
              </div>
              <a
                href={ticket.productUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-95"
              >
                <ExternalLink className="size-3.5" />
                <span>Open Link</span>
              </a>
            </div>
          )}

          {/* Attachments Section if present */}
          {ticket.attachments && ticket.attachments.length > 0 && (
            <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Attached Files ({ticket.attachments.length})
              </span>
              <div className="mt-2 flex flex-col gap-2">
                {ticket.attachments.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 p-2.5"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Paperclip className="size-3.5 text-muted-foreground shrink-0" />
                      <span className="truncate text-xs font-medium text-foreground">
                        {file.name}
                      </span>
                    </div>
                    {file.dataUrl && (
                      <a
                        href={file.dataUrl}
                        download={file.name}
                        className="text-xs font-medium text-primary hover:underline shrink-0"
                      >
                        Download
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Requester Information */}
          <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-2xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Requester Profile
            </span>
            <div className="mt-2.5 flex items-center gap-3.5">
              <div className="flex size-11 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                {requester ? initials(requester.name) : "?"}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-sm text-foreground">
                    {requester?.name ?? "Unknown User"}
                  </h4>
                  <span className="rounded-md bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground capitalize">
                    {requester?.role ?? "User"}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  {requester?.email && (
                    <span className="flex items-center gap-1">
                      <Mail className="size-3" />
                      {requester.email}
                    </span>
                  )}
                  {requester?.department && (
                    <span className="flex items-center gap-1">
                      <Building2 className="size-3" />
                      {requester.department}
                    </span>
                  )}
                  {requester?.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3" />
                      {requester.location}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Bottom Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 bg-muted/20 px-6 py-4 backdrop-blur-xl">
          {/* Left: Open Conversation / Reply */}
          <button
            type="button"
            onClick={() => {
              onClose()
              onOpenChat(ticket)
            }}
            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all active:scale-95 shadow-xs cursor-pointer ${
              unreadCount > 0
                ? "border-primary/50 bg-primary text-primary-foreground hover:bg-primary/90"
                : "border-border/80 bg-card text-foreground hover:bg-secondary/70"
            }`}
          >
            <MessageSquare className="size-4" />
            <span>Chat & Reply</span>
            {unreadCount > 0 ? (
              <span className="flex size-4.5 items-center justify-center rounded-full bg-white text-[9px] font-bold text-primary shadow-2xs">
                {unreadCount}
              </span>
            ) : messagesCount > 0 ? (
              <span className="text-[11px] font-normal text-muted-foreground">
                ({messagesCount} {messagesCount === 1 ? "msg" : "msgs"})
              </span>
            ) : null}
          </button>

          {/* Right: Approve / Deny Actions */}
          <div className="flex items-center gap-2">
            {ticket.status === "open" ? (
              <>
                <button
                  type="button"
                  onClick={async () => {
                    await setTicketStatus(ticket.id, "approved")
                    onClose()
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition-all hover:bg-emerald-500 active:scale-95 cursor-pointer"
                >
                  <Check className="size-4" />
                  Approve Request
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await setTicketStatus(ticket.id, "denied")
                    onClose()
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-destructive px-3.5 py-2 text-xs sm:text-sm font-semibold text-destructive-foreground shadow-xs transition-all hover:bg-destructive/90 active:scale-95 cursor-pointer"
                >
                  <X className="size-4" />
                  Deny
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await setTicketStatus(ticket.id, "open")
                  onClose()
                }}
                className="rounded-xl border border-border bg-card px-3.5 py-2 text-xs sm:text-sm font-medium text-foreground transition-colors hover:bg-muted active:scale-95 cursor-pointer"
              >
                Reopen Ticket
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border/80 px-3.5 py-2 text-xs sm:text-sm font-medium text-muted-foreground hover:bg-muted cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
