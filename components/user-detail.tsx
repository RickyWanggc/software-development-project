"use client"

import { useEffect, useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import { deviceIcons, deviceTypeLabels, initials } from "@/lib/device-ui"
import type { User } from "@/lib/types"
import { X, Plus, Mail, Building2, MapPin, Briefcase, Pencil, Save } from "lucide-react"

export function UserDetail({ user, onClose }: { user: User; onClose: () => void }) {
  const { devices, currentUser, assignDevice, unassignDevice, updateUser } = useStore()
  const isAdmin = currentUser?.role === "admin"
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<User>(user)
  const [dragOver, setDragOver] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  const assigned = useMemo(
    () => devices.filter((d) => d.assignedTo === user.id),
    [devices, user.id],
  )
  const available = useMemo(
    () => devices.filter((d) => d.assignedTo === null && d.status !== "retired"),
    [devices],
  )

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const id = e.dataTransfer.getData("text/device-id") || dragId
    if (id) assignDevice(id, user.id)
    setDragId(null)
  }

  return (
    <div
      className="animate-mac-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <div
        className="animate-mac-scale-in mac-glass-strong mac-shadow-lg flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[1.4rem] border border-white/30"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* header */}
        <div className="flex items-start justify-between gap-4 border-b border-border/60 p-5">
          <div className="flex items-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-lg font-semibold text-primary">
              {initials(user.name)}
            </div>
            <div>
              <h2 className="text-lg font-semibold tracking-tight">{user.name}</h2>
              <p className="text-sm text-muted-foreground">{user.title}</p>
              <span className="mt-1.5 inline-flex rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium capitalize text-secondary-foreground">
                {user.role}
              </span>
              {isAdmin && <button type="button" onClick={() => { setDraft(user); setEditing(true) }} className="ml-2 inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-[11px] font-medium hover:bg-muted"><Pencil className="size-3" />Edit</button>}
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Close"
          >
            <X className="size-4.5" />
          </button>
        </div>

        <div className="flex flex-col gap-6 overflow-y-auto p-5">
          {editing && isAdmin && <form className="grid grid-cols-1 gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); updateUser(draft); setEditing(false) }}>
            {([['name','Name'],['email','Email'],['department','Department'],['title','Title'],['location','Location']] as const).map(([key,label]) => <label key={key} className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">{label}<input value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30" required /></label>)}
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">Role<select value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value as User["role"] })} className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"><option value="user">User</option><option value="admin">Admin</option></select></label>
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">Account status<select value={draft.status ?? "active"} onChange={(e) => setDraft({ ...draft, status: e.target.value as User["status"] })} className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
            <div className="flex items-center sm:col-span-2"><button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"><Save className="size-4" />Save user</button></div>
          </form>}
          {/* info */}
          <div className="grid grid-cols-2 gap-3">
            <InfoRow icon={Mail} label="Email" value={user.email} />
            <InfoRow icon={Building2} label="Department" value={user.department} />
            <InfoRow icon={Briefcase} label="Title" value={user.title} />
            <InfoRow icon={MapPin} label="Location" value={user.location} />
          </div>

          {/* assigned devices with circular slots */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Assigned Devices</h3>
              <span className="text-xs text-muted-foreground">{assigned.length} assigned</span>
            </div>

            <div className="flex flex-wrap gap-4">
              {assigned.map((device) => {
                const Icon = deviceIcons[device.type]
                return (
                  <div
                    key={device.id}
                    className="animate-mac-pop group flex w-20 flex-col items-center gap-1.5"
                  >
                    <div className="relative">
                      <div className="mac-shadow flex size-20 items-center justify-center rounded-full bg-card text-primary ring-2 ring-primary/20">
                        <Icon className="size-8" />
                      </div>
                      {isAdmin && (
                        <button
                          onClick={() => unassignDevice(device.id)}
                          className="absolute -right-0.5 -top-0.5 flex size-6 items-center justify-center rounded-full bg-destructive text-white shadow transition-transform hover:scale-110"
                          aria-label={`Unassign ${device.name}`}
                        >
                          <X className="size-3.5" />
                        </button>
                      )}
                    </div>
                    <span className="line-clamp-2 text-center text-[11px] leading-tight text-muted-foreground">
                      {device.name}
                    </span>
                  </div>
                )
              })}

              {/* always one empty "+" slot for admin */}
              {isAdmin && (
                <div className="flex w-20 flex-col items-center gap-1.5">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault()
                      setDragOver(true)
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    className={`flex size-20 items-center justify-center rounded-full border-2 border-dashed transition-all duration-200 ${
                      dragOver
                        ? "scale-110 border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground/60"
                    }`}
                  >
                    <Plus className={`transition-transform ${dragOver ? "size-9" : "size-7"}`} />
                  </div>
                  <span className="text-center text-[11px] leading-tight text-muted-foreground/70">
                    Drop device
                  </span>
                </div>
              )}
            </div>

            {!isAdmin && assigned.length === 0 && (
              <p className="text-sm text-muted-foreground">No devices assigned.</p>
            )}
          </div>

          {/* available devices palette (admin drag source) */}
          {isAdmin && (
            <div>
              <h3 className="mb-3 text-sm font-semibold">
                Available to Assign
                <span className="ml-2 font-normal text-muted-foreground">
                  drag onto the slot above
                </span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {available.map((device) => {
                  const Icon = deviceIcons[device.type]
                  return (
                    <div
                      key={device.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/device-id", device.id)
                        e.dataTransfer.effectAllowed = "copy"
                        setDragId(device.id)
                      }}
                      onDragEnd={() => {
                        setDragId(null)
                        setDragOver(false)
                      }}
                      className="mac-shadow flex cursor-grab items-center gap-2 rounded-full border border-border/70 bg-card py-1.5 pl-2 pr-3 text-sm transition-all hover:border-primary/40 hover:text-primary active:cursor-grabbing active:scale-95"
                    >
                      <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Icon className="size-3.5" />
                      </span>
                      <span className="max-w-36 truncate">{device.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {deviceTypeLabels[device.type]}
                      </span>
                    </div>
                  )
                })}
                {available.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No available devices to assign.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function InfoRow({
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
