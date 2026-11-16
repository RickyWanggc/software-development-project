"use client"

import { useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import type { User } from "@/lib/types"
import { deviceIcons, initials, statusMeta } from "@/lib/device-ui"
import { Mail, Building2, MapPin, Briefcase, ShieldCheck, Pencil, Save, X, MessageSquare } from "lucide-react"
import { TicketChatModal } from "./ticket-chat-modal"
import type { Ticket } from "@/lib/types"

const ticketStatusChip: Record<string, string> = {
  open: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
  approved: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  denied: "bg-destructive/12 text-destructive",
}

export function ProfilePage() {
  const { currentUser, devices, tickets, updateUser, markTicketMessagesAsRead } = useStore()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<User | null>(null)
  const [activeChatTicket, setActiveChatTicket] = useState<Ticket | null>(null)
  if (!currentUser) return null
  const isAdmin = currentUser.role === "admin"

  const myDevices = useMemo(
    () => devices.filter((d) => d.assignedTo === currentUser.id),
    [devices, currentUser.id],
  )
  const myTickets = useMemo(
    () => tickets.filter((t) => t.userId === currentUser.id),
    [tickets, currentUser.id],
  )
  const approvedTickets = useMemo(() => myTickets.filter((t) => t.status === "approved"), [myTickets])
  const allowance = 2500
  const usedAllowance = approvedTickets.length * 420
  const remainingAllowance = Math.max(allowance - usedAllowance, 0)

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="text-sm text-muted-foreground">Your account and assigned equipment.</p>
      </header>

      {/* profile card */}
      <div className="mac-shadow overflow-hidden rounded-2xl border border-border/70 bg-card">
        <div
          className="relative flex min-h-44 flex-col items-center justify-end gap-2 px-6 pb-5 pt-6 text-center"
          style={{
            background:
              "linear-gradient(120deg, oklch(0.65 0.19 255), oklch(0.62 0.18 300))",
          }}
        >
          <div className="mac-shadow flex size-20 items-center justify-center rounded-3xl bg-card text-2xl font-semibold text-primary ring-4 ring-card">
            {initials(currentUser.name)}
          </div>
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-white">{currentUser.name}</h2>
            <p className="text-sm text-white/80">{currentUser.title}</p>
          </div>
          <span className="absolute right-6 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-medium capitalize text-primary">
            <ShieldCheck className="size-3.5" />
            {currentUser.role}
          </span>
        </div>
        <div className="px-6 pb-6">
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Info icon={Mail} label="Email" value={currentUser.email} />
            <Info icon={Building2} label="Department" value={currentUser.department} />
            <Info icon={Briefcase} label="Title" value={currentUser.title} />
            <Info icon={MapPin} label="Location" value={currentUser.location} />
          </div>
        </div>
  </div>

  {!isAdmin && <section className="mac-shadow rounded-2xl border border-border/70 bg-card p-5"><div className="flex items-start justify-between gap-4"><div><h3 className="font-semibold">Annual equipment allowance</h3><p className="mt-1 text-sm text-muted-foreground">Your approved equipment budget for 2026.</p></div><span className="text-xl font-semibold text-primary">${remainingAllowance.toLocaleString()}</span></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min((usedAllowance / allowance) * 100, 100)}%` }} /></div><div className="mt-2 flex justify-between text-xs text-muted-foreground"><span>${usedAllowance.toLocaleString()} used</span><span>${allowance.toLocaleString()} total</span></div></section>}

      <section className="mac-shadow rounded-2xl border border-border/70 bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <div><h3 className="font-semibold">Account details</h3><p className="mt-1 text-sm text-muted-foreground">Update your profile information.</p></div>
          {!editing && <button type="button" onClick={() => { setDraft({ ...currentUser }); setEditing(true) }} className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm font-medium hover:bg-muted"><Pencil className="size-4" />Edit account</button>}
        </div>
        {editing && draft && <form className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); updateUser(draft); setEditing(false) }}>
          {([['name','Name'],['email','Email'],['department','Department'],['title','Title'],['location','Location']] as const).map(([key,label]) => <label key={key} className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">{label}<input value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30" required /></label>)}
          <div className="flex items-center gap-2 sm:col-span-2"><button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"><Save className="size-4" />Save changes</button><button type="button" onClick={() => setEditing(false)} className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm font-medium hover:bg-muted"><X className="size-4" />Cancel</button></div>
        </form>}
      </section>

      {/* assigned devices */}
      <div>
        <h3 className="mb-3 text-sm font-semibold">My Devices</h3>
        {myDevices.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {myDevices.map((device) => {
              const Icon = deviceIcons[device.type]
              const meta = statusMeta[device.status]
              return (
                <div
                  key={device.id}
                  className="mac-shadow flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-4"
                >
                  <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{device.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{device.model}</p>
                  </div>
                  <span className={`size-2 rounded-full ${meta.dot}`} title={meta.label} />
                </div>
              )
            })}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            No devices are assigned to you yet.
          </p>
        )}
      </div>

      {!isAdmin && (
          <div>
            <h3 className="mb-3 text-sm font-semibold">My Requests</h3>
            <div className="flex flex-col gap-2.5">
              {myTickets.length > 0 ? (
                myTickets.map((t) => {
                  const unreadCount = t.status === "approved" ? 0 : (t.messages || []).filter((msg) => {
                    if (msg.senderRole !== "admin") return false
                    if (!t.userLastReadAt) return true
                    return new Date(msg.createdAt).getTime() > new Date(t.userLastReadAt).getTime()
                  }).length

                  return (
                    <div
                      key={t.id}
                      className="mac-shadow flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{t.deviceRequested}</p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${ticketStatusChip[t.status]}`}
                          >
                            {t.status}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">{t.reason}</p>
                        <p className="mt-2 text-[11px] text-muted-foreground/70">
                          Submitted {t.createdAt}
                        </p>
                      </div>

                      <button
                        onClick={() => {
                          setActiveChatTicket(t)
                          markTicketMessagesAsRead(t.id)
                        }}
                        className="flex items-center gap-1.5 self-start sm:self-center rounded-xl border border-border/80 bg-background/80 px-3 py-1.5 text-xs font-medium text-foreground transition-all hover:bg-secondary/70 active:scale-95 shadow-2xs cursor-pointer"
                      >
                        <MessageSquare className="size-3.5 text-primary" />
                        Chat / Messages
                        {unreadCount > 0 && (
                          <span className="flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground shadow-2xs animate-pulse">
                            {unreadCount}
                          </span>
                        )}
                      </button>
                    </div>
                  )
                })
              ) : (
                <p className="rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                  You haven&apos;t submitted any requests.
                </p>
              )}
            </div>
          <section>
            <h3 className="mb-3 text-sm font-semibold">Purchase History</h3>
            <div className="flex flex-col gap-2.5">
              {approvedTickets.length > 0 ? approvedTickets.map((t) => (
                <div key={`purchase-${t.id}`} className="mac-shadow flex items-center justify-between rounded-2xl border border-border/70 bg-card p-4">
                  <div><p className="font-medium">{t.deviceRequested}</p><p className="mt-1 text-xs text-muted-foreground">Approved {t.createdAt}</p></div>
                  <span className="rounded-full bg-emerald-500/12 px-2.5 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">Approved</span>
                </div>
              )) : <p className="rounded-2xl border border-dashed border-border py-8 text-center text-sm text-muted-foreground">No approved purchases yet.</p>}
            </div>
          </section>
        </div>
      )}

      {activeChatTicket && (
        <TicketChatModal
          ticket={tickets.find((t) => t.id === activeChatTicket.id) || activeChatTicket}
          onClose={() => setActiveChatTicket(null)}
        />
      )}
    </div>
  )
}

function Info({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Mail
  label: string
  value: string
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl bg-secondary/50 p-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="truncate text-sm">{value}</p>
      </div>
    </div>
  )
}
