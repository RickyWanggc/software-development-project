"use client"

import { useRef, useState } from "react"
import { useStore } from "@/lib/store"
import type { TicketAttachment, TicketPriority, TicketSeverity } from "@/lib/types"
import { Check, Paperclip, Send, X } from "lucide-react"

export function TicketForm() {
  const { addTicket, currentUser, devices } = useStore()
  const assigned = devices.filter((device) => device.assignedTo === currentUser?.id)
  const [deviceId, setDeviceId] = useState(assigned[0]?.id ?? "")
  const [reason, setReason] = useState("")
  const [severity, setSeverity] = useState<TicketSeverity>("medium")
  const [priority, setPriority] = useState<TicketPriority>("medium")
  const [attachments, setAttachments] = useState<TicketAttachment[]>([])
  const [sent, setSent] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  function addFiles(files: FileList | null) {
    if (!files) return
    Array.from(files).slice(0, 3 - attachments.length).forEach((file) => {
      if (file.size > 5 * 1024 * 1024) return
      const reader = new FileReader()
      reader.onload = () => setAttachments((current) => [...current, { id: `${file.name}-${file.lastModified}`, name: file.name, size: file.size, type: file.type, dataUrl: String(reader.result) }])
      reader.readAsDataURL(file)
    })
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!deviceId || reason.trim().length < 10) return
    const device = assigned.find((item) => item.id === deviceId)
    if (!device) return
    addTicket(device.id, device.name, reason.trim(), severity, priority, attachments)
    setReason(""); setAttachments([]); setSent(true)
    setTimeout(() => setSent(false), 2500)
  }

  return <div className="mac-shadow rounded-2xl border border-border/70 bg-card p-5">
    <h3 className="text-sm font-semibold">Report an Issue</h3>
    <p className="mt-0.5 text-xs text-muted-foreground">Choose one of your assigned devices and describe the problem.</p>
    <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">Assigned device
        <select value={deviceId} onChange={(event) => setDeviceId(event.target.value)} className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring">
          <option value="">Select a device</option>{assigned.map((device) => <option key={device.id} value={device.id}>{device.name} — {device.model}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">Issue description
        <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={4} placeholder="Describe the issue (at least 10 characters)" className="resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring" />
      </label>
      <div className="grid grid-cols-2 gap-3"><label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">Severity<select value={severity} onChange={(event) => setSeverity(event.target.value as TicketSeverity)} className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"><option>low</option><option>medium</option><option>high</option><option>critical</option></select></label><label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">Priority<select value={priority} onChange={(event) => setPriority(event.target.value as TicketPriority)} className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"><option>low</option><option>medium</option><option>high</option><option>urgent</option></select></label></div>
      <input ref={inputRef} type="file" multiple accept="image/*,.pdf,.txt,.log" className="hidden" onChange={(event) => addFiles(event.target.files)} />
      <button type="button" onClick={() => inputRef.current?.click()} className="flex items-center gap-2 self-start rounded-xl border border-border px-3 py-2 text-sm"><Paperclip data-icon="inline-start" /> Attach files ({attachments.length}/3)</button>
      {attachments.length > 0 && <div className="flex flex-wrap gap-2">{attachments.map((file) => <span key={file.id} className="flex items-center gap-2 rounded-lg bg-secondary px-2.5 py-1.5 text-xs">{file.name}<button type="button" aria-label={`Remove ${file.name}`} onClick={() => setAttachments((items) => items.filter((item) => item.id !== file.id))}><X /></button></span>)}</div>}
      <button type="submit" disabled={!deviceId || reason.trim().length < 10} className="mac-shadow flex items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50">{sent ? <><Check /> Submitted</> : <><Send /> Submit Ticket</>}</button>
    </form>
  </div>
}
