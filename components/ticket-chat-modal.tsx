"use client"

import { useEffect, useRef, useState } from "react"
import { useStore } from "@/lib/store"
import { initials } from "@/lib/device-ui"
import type { Ticket } from "@/lib/types"
import { X, Send, MessageSquare, Clock, Paperclip, ExternalLink, ShieldCheck, User } from "lucide-react"

interface TicketChatModalProps {
  ticket: Ticket
  onClose: () => void
}

export function TicketChatModal({ ticket, onClose }: TicketChatModalProps) {
  const { currentUser, users, replyToTicket, setTicketStatus, markTicketMessagesAsRead } = useStore()
  const [message, setMessage] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const requester = users.find((u) => u.id === ticket.userId)
  const messages = ticket.messages || []
  const isAdmin = currentUser?.role === "admin"

  // Automatically mark ticket messages as read when opening or viewing modal
  useEffect(() => {
    if (ticket?.id) {
      markTicketMessagesAsRead(ticket.id)
    }
  }, [ticket?.id, messages.length, markTicketMessagesAsRead])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages.length])

  // Close on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [onClose])

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!message.trim() || submitting) return

    setSubmitting(true)
    try {
      await replyToTicket(ticket.id, message)
      setMessage("")
    } finally {
      setSubmitting(false)
    }
  }

  const formatMessageTime = (isoString?: string) => {
    if (!isoString) return ""
    try {
      const date = new Date(isoString)
      return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    } catch {
      return ""
    }
  }

  return (
    <div
      className="animate-mac-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-6 backdrop-blur-md"
      onMouseDown={onClose}
    >
      <div
        className="animate-mac-scale-in mac-glass-strong mac-shadow-lg flex h-[85vh] max-h-[700px] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-white/20 shadow-2xl dark:border-white/10"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Apple Window Header */}
        <div className="flex items-center justify-between border-b border-border/60 bg-muted/20 px-5 py-4 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-xs">
              <MessageSquare className="size-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  {ticket.deviceRequested}
                </h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium capitalize ${
                    ticket.status === "open"
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                      : ticket.status === "approved"
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "bg-destructive/15 text-destructive"
                  }`}
                >
                  {ticket.status}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Requested by <span className="font-medium text-foreground">{requester?.name ?? "User"}</span> ({requester?.department ?? "Team"})
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-full bg-secondary/80 text-muted-foreground transition-all hover:bg-secondary hover:text-foreground active:scale-95"
            aria-label="Close modal"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Ticket Summary Accordion Banner */}
        <div className="border-b border-border/50 bg-secondary/25 px-5 py-3 text-xs">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-start justify-between gap-4">
              <span className="font-medium text-muted-foreground">Reason for request:</span>
              <span className="text-right text-[11px] text-muted-foreground">Created {ticket.createdAt}</span>
            </div>
            <p className="rounded-xl bg-card/60 p-2.5 text-foreground shadow-2xs">
              {ticket.reason}
            </p>
            {ticket.productUrl && (
              <a
                href={ticket.productUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
              >
                <ExternalLink className="size-3" />
                Attached purchase link
              </a>
            )}
          </div>
        </div>

        {/* Chat / Message Stream */}
        <div className="flex-1 space-y-3.5 overflow-y-auto p-4 sm:p-5">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-secondary/60 text-muted-foreground/60 mb-2">
                <MessageSquare className="size-6" />
              </div>
              <p className="text-sm font-medium text-foreground">No replies yet</p>
              <p className="mt-1 text-xs text-muted-foreground max-w-xs">
                {isAdmin
                  ? "Start the conversation by replying to the requester below with updates, questions, or instructions."
                  : "Send a message or follow-up question to the IT administrator regarding this ticket."}
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMe = msg.senderId === currentUser?.id
              const isSenderAdmin = msg.senderRole === "admin"

              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2.5 ${isMe ? "flex-row-reverse" : "flex-row"}`}
                >
                  <div
                    className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
                      isSenderAdmin
                        ? "bg-primary/20 text-primary"
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    {initials(msg.senderName)}
                  </div>

                  <div className={`flex flex-col max-w-[78%] ${isMe ? "items-end" : "items-start"}`}>
                    <div className="flex items-center gap-1.5 px-1 mb-1">
                      <span className="text-[11px] font-medium text-foreground">
                        {isMe ? "You" : msg.senderName}
                      </span>
                      {isSenderAdmin && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-primary/10 px-1.5 py-0.2 text-[9px] font-medium text-primary">
                          <ShieldCheck className="size-2.5" />
                          IT Admin
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground/60">
                        {formatMessageTime(msg.createdAt)}
                      </span>
                    </div>

                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs ${
                        isMe
                          ? "rounded-br-xs bg-primary text-primary-foreground font-normal"
                          : "rounded-bl-xs bg-card/90 text-foreground border border-border/70"
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                </div>
              )
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={handleSend}
          className="border-t border-border/60 bg-card/60 p-3 sm:p-4 backdrop-blur-xl"
        >
          <div className="flex items-center gap-2 rounded-2xl border border-border/80 bg-background/80 px-3 py-1.5 shadow-inner transition-all focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/20">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                isAdmin
                  ? `Reply to ${requester?.name ?? "user"} as Admin…`
                  : "Reply to IT Administrator…"
              }
              className="flex-1 bg-transparent py-1.5 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none"
              disabled={submitting}
              autoFocus
            />

            <button
              type="submit"
              disabled={!message.trim() || submitting}
              className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-all hover:opacity-90 active:scale-95 disabled:pointer-events-none disabled:opacity-40"
              title="Send reply"
            >
              <Send className="size-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
