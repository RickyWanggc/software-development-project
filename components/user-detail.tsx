"use client"

import { useEffect, useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import { deviceIcons, deviceTypeLabels, initials } from "@/lib/device-ui"
import type { User } from "@/lib/types"
import {
  X,
  Plus,
  Mail,
  Building2,
  MapPin,
  Briefcase,
  Pencil,
  Save,
  User as UserIcon,
  Laptop,
  History,
  Sparkles,
  Clock,
  ArrowRight,
  Shield,
} from "lucide-react"
import { AppleSelect, type AppleSelectOption } from "./apple-select"

const roleOptions: AppleSelectOption<User["role"]>[] = [
  { value: "user", label: "User", icon: <UserIcon className="size-4 text-muted-foreground" /> },
  { value: "admin", label: "Admin", icon: <Shield className="size-4 text-primary" /> },
]

const userStatusOptions: AppleSelectOption<"active" | "inactive">[] = [
  { value: "active", label: "Active", icon: <span className="size-2 rounded-full bg-emerald-500" /> },
  { value: "inactive", label: "Inactive", icon: <span className="size-2 rounded-full bg-zinc-400" /> },
]

export function UserDetail({ user, onClose }: { user: User; onClose: () => void }) {
  const { devices, currentUser, assignDevice, unassignDevice, updateUser, activityLogs } = useStore()
  const isAdmin = currentUser?.role === "admin"
  const [activeTab, setActiveTab] = useState<"profile" | "devices" | "activity">("profile")
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<User>(user)
  const [dragOver, setDragOver] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)

  useEffect(() => {
    setDraft(user)
    setEditing(false)
  }, [user])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  const assigned = useMemo(
    () => devices.filter((d) => d.assignedTo === user.id),
    [devices, user.id]
  )
  const available = useMemo(
    () => devices.filter((d) => d.assignedTo === null && d.status !== "retired"),
    [devices]
  )

  // Filter user activities directly from activityLogs:
  // Device Assignments, Returns, AI Searches, Profile Updates
  const userActivities = useMemo(() => {
    return activityLogs.filter((log) => {
      const isActor = log.userId === user.id || log.userName.toLowerCase() === user.name.toLowerCase()
      const isEntity = log.entityId === user.id || log.entityName?.toLowerCase() === user.name.toLowerCase()
      const isAssignee =
        log.details?.newValues?.assignedTo === user.id ||
        log.details?.previousValues?.assignedTo === user.id ||
        log.details?.newValues?.assignedUserName?.toLowerCase() === user.name.toLowerCase()

      return isActor || isEntity || isAssignee
    })
  }, [activityLogs, user.id, user.name])

  async function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const id = e.dataTransfer.getData("text/device-id") || dragId
    if (id) await assignDevice(id, user.id)
    setDragId(null)
  }

  async function handleSaveUser(e: React.FormEvent) {
    e.preventDefault()
    await updateUser(draft)
    setEditing(false)
  }

  function formatTime(isoString: string) {
    try {
      const date = new Date(isoString)
      return (
        date.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) +
        " · " +
        date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      )
    } catch {
      return "Recently"
    }
  }

  function getActivityBadge(actionType: string) {
    switch (actionType) {
      case "DEVICE_ASSIGNED":
        return { label: "Device Assigned", color: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20" }
      case "DEVICE_UNASSIGNED":
        return { label: "Device Returned", color: "bg-amber-500/10 text-amber-600 border-amber-500/20" }
      case "AI_SEARCH":
        return { label: "AI Search", color: "bg-violet-500/10 text-violet-600 border-violet-500/20" }
      case "USER_CREATED":
        return { label: "Account Created", color: "bg-teal-500/10 text-teal-600 border-teal-500/20" }
      case "USER_UPDATED":
        return { label: "Profile Updated", color: "bg-sky-500/10 text-sky-600 border-sky-500/20" }
      case "USER_ROLE_CHANGED":
        return { label: "Role Changed", color: "bg-orange-500/10 text-orange-600 border-orange-500/20" }
      case "ACCOUNT_DISABLED":
        return { label: "Account Disabled", color: "bg-red-500/10 text-red-600 border-red-500/20" }
      case "ACCOUNT_ENABLED":
        return { label: "Account Enabled", color: "bg-green-500/10 text-green-600 border-green-500/20" }
      case "LOGIN":
        return { label: "Login", color: "bg-slate-500/10 text-slate-600 border-slate-500/20" }
      default:
        return { label: actionType.replace(/_/g, " "), color: "bg-muted text-muted-foreground border-border" }
    }
  }

  return (
    <div
      className="animate-mac-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-2.5 sm:p-4 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <div
        className="animate-mac-scale-in mac-glass-strong mac-shadow-lg flex max-h-[94vh] sm:max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl sm:rounded-[1.4rem] border border-white/30"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-border/60 p-5">
          <div className="flex items-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-lg font-semibold text-primary">
              {initials(user.name)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold tracking-tight">{user.name}</h2>
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    user.status === "inactive"
                      ? "bg-rose-500/10 text-rose-600"
                      : "bg-emerald-500/10 text-emerald-600"
                  }`}
                >
                  {user.status ?? "active"}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">{user.title}</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="inline-flex rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium capitalize text-secondary-foreground">
                  {user.role}
                </span>
                {isAdmin && activeTab === "profile" && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(user)
                      setEditing(!editing)
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-[11px] font-medium hover:bg-muted"
                  >
                    <Pencil className="size-3" />
                    {editing ? "Cancel" : "Edit"}
                  </button>
                )}
              </div>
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

        {/* Tab Bar: Profile, Assigned Devices, Activity */}
        <div className="flex border-b border-border/60 bg-muted/20 px-5">
          <button
            onClick={() => setActiveTab("profile")}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition-colors ${
              activeTab === "profile"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <UserIcon className="size-3.5" />
            Profile
          </button>
          <button
            onClick={() => setActiveTab("devices")}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition-colors ${
              activeTab === "devices"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Laptop className="size-3.5" />
            Assigned Devices ({assigned.length})
          </button>
          <button
            onClick={() => setActiveTab("activity")}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition-colors ${
              activeTab === "activity"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <History className="size-3.5" />
            Activity ({userActivities.length})
          </button>
        </div>

        {/* Tab 1: Profile */}
        {activeTab === "profile" && (
          <div className="flex flex-col gap-6 overflow-y-auto p-5">
            {editing && isAdmin && (
              <form
                className="grid grid-cols-1 gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:grid-cols-2"
                onSubmit={handleSaveUser}
              >
                {(
                  [
                    ["name", "Name"],
                    ["email", "Email"],
                    ["department", "Department"],
                    ["title", "Title"],
                    ["location", "Location"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                    {label}
                    <input
                      value={draft[key]}
                      onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                      className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
                      required
                    />
                  </label>
                ))}
                <AppleSelect<User["role"]>
                  label="Role"
                  value={draft.role}
                  onChange={(val) => setDraft({ ...draft, role: val })}
                  options={roleOptions}
                />
                <AppleSelect<"active" | "inactive">
                  label="Account status"
                  value={draft.status ?? "active"}
                  onChange={(val) => setDraft({ ...draft, status: val })}
                  options={userStatusOptions}
                />
                <div className="flex items-center sm:col-span-2 pt-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow"
                  >
                    <Save className="size-4" />
                    Save Changes
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-2 gap-3">
              <InfoRow icon={Mail} label="Email" value={user.email} />
              <InfoRow icon={Building2} label="Department" value={user.department} />
              <InfoRow icon={Briefcase} label="Title" value={user.title} />
              <InfoRow icon={MapPin} label="Location" value={user.location} />
            </div>

            <div className="rounded-2xl border border-border/70 bg-card p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                Account Summary
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground">Username:</span>{" "}
                  <span className="font-mono font-medium">{user.username}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">User ID:</span>{" "}
                  <span className="font-mono font-medium truncate">{user.id}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Assigned Assets:</span>{" "}
                  <span className="font-medium">{assigned.length} device(s)</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Activity Records:</span>{" "}
                  <span className="font-medium">{userActivities.length} event(s)</span>
                </div>
              </div>
            </div>

            {assigned.length > 0 && (
              <div className="rounded-2xl border border-border/70 bg-card p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Assigned Devices (Firestore Synced)
                  </h3>
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    {assigned.length} tracked
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  {assigned.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Laptop className="size-3.5 shrink-0 text-primary" />
                        <span className="font-medium truncate">{d.name}</span>
                        <span className="text-muted-foreground truncate">({d.model})</span>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{d.serialNumber}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Assigned Devices */}
        {activeTab === "devices" && (
          <div className="flex flex-col gap-6 overflow-y-auto p-5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold">Assigned Hardware Assets</h3>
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
                <p className="text-sm text-muted-foreground">No devices currently assigned.</p>
              )}
            </div>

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
        )}

        {/* Tab 3: Activity (Assignments, Returns, AI Searches, Profile Updates) */}
        {activeTab === "activity" && (
          <div className="flex flex-col gap-4 overflow-y-auto p-5 max-h-[55vh]">
            <div>
              <h3 className="text-sm font-semibold">User Activity & Audit Ledger</h3>
              <p className="text-xs text-muted-foreground">
                History of device assignments, returns, AI product queries, and profile modifications.
              </p>
            </div>

            <div className="space-y-3">
              {userActivities.map((log) => {
                const badge = getActivityBadge(log.actionType)
                const summary =
                  log.details?.summary ||
                  `${log.userName} performed ${badge.label} on ${log.entityName || "account"}`

                return (
                  <div
                    key={log.id}
                    className="flex flex-col gap-1.5 rounded-xl border border-border/70 bg-card p-3.5 text-xs shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.color}`}
                      >
                        {badge.label}
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {formatTime(log.timestamp)}
                      </span>
                    </div>

                    <p className="font-medium text-foreground text-sm">{summary}</p>

                    {/* AI Search query highlight */}
                    {log.actionType === "AI_SEARCH" && log.details?.query && (
                      <div className="mt-1 flex items-center gap-1.5 rounded-lg bg-violet-500/10 px-2.5 py-1 text-violet-700 dark:text-violet-300 font-medium">
                        <Sparkles className="size-3" />
                        Query: &ldquo;{log.details.query}&rdquo; ({log.details.resultCount ?? 1} result(s))
                      </div>
                    )}

                    {/* Role or Status change highlight */}
                    {log.details?.previousValues?.role && log.details?.newValues?.role && (
                      <div className="mt-1 rounded-lg bg-muted/40 p-2 font-mono text-[11px]">
                        Role: {log.details.previousValues.role} &rarr; {log.details.newValues.role}
                      </div>
                    )}

                    <p className="text-[11px] text-muted-foreground">
                      Actor: <span className="font-medium">{log.userName}</span> ({log.userEmail})
                    </p>
                  </div>
                )
              })}

              {userActivities.length === 0 && (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  No activity records logged for this user yet.
                </div>
              )}
            </div>
          </div>
        )}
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
