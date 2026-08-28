"use client"

import { useState } from "react"
import { useStore } from "@/lib/store"
import { Send, Check } from "lucide-react"

export function TicketForm() {
  const { addTicket } = useStore()
  const [device, setDevice] = useState("")
  const [reason, setReason] = useState("")
  const [sent, setSent] = useState(false)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!device.trim() || !reason.trim()) return
    addTicket(device.trim(), reason.trim())
    setDevice("")
    setReason("")
    setSent(true)
    setTimeout(() => setSent(false), 2500)
  }

  return (
    <div className="mac-shadow rounded-2xl border border-border/70 bg-card p-5">
      <h3 className="text-sm font-semibold">Request a Device</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Submit a ticket and IT will review your request.
      </p>

      <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Device requested
          </label>
          <input
            value={device}
            onChange={(e) => setDevice(e.target.value)}
            placeholder="e.g. MacBook Air 13&quot;"
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none transition-shadow focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Reason
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Why do you need this device?"
            className="w-full resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none transition-shadow focus:ring-2 focus:ring-ring"
          />
        </div>
        <button
          type="submit"
          disabled={!device.trim() || !reason.trim()}
          className="mac-shadow flex items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-sm font-medium text-primary-foreground transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
        >
          {sent ? (
            <>
              <Check className="size-4" /> Submitted
            </>
          ) : (
            <>
              <Send className="size-4" /> Submit Ticket
            </>
          )}
        </button>
      </form>
    </div>
  )
}
