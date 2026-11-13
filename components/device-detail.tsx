"use client"

import { useEffect, useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import { deviceIcons, deviceTypeLabels, statusMeta, initials } from "@/lib/device-ui"
import type { Device, DeviceStatus, DeviceType } from "@/lib/types"
import {
  X,
  Pencil,
  Check,
  User2,
  Trash2,
  Clock,
  History,
  FileText,
  Info,
  Calendar,
  Layers,
} from "lucide-react"

import { AppleSelect, type AppleSelectOption } from "./apple-select"
import { AppleDatePicker } from "./apple-date-picker"

const statuses: DeviceStatus[] = ["available", "assigned", "maintenance", "retired"]
const types: DeviceType[] = [
  "laptop",
  "desktop",
  "minipc",
  "monitor",
  "tv",
  "mouse",
  "keyboard",
  "docking-station",
  "charger",
  "accessory",
  "phone",
  "tablet",
  "peripheral",
  "server",
  "network",
]


export function DeviceDetail({
  device,
  onClose,
}: {
  device: Device
  onClose: () => void
}) {
  const { currentUser, users, updateDevice, deleteDevice, activityLogs } = useStore()
  const isAdmin = currentUser?.role === "admin"
  const [activeTab, setActiveTab] = useState<"overview" | "notes" | "history">("overview")
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Device>(device)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    setDraft(device)
    setEditing(false)
    setConfirmDelete(false)
  }, [device])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  const Icon = deviceIcons[draft.type]
  const assignee = users.find((u) => u.id === draft.assignedTo)
  const meta = statusMeta[draft.status]

  const statusOptions: AppleSelectOption<DeviceStatus>[] = useMemo(() => {
    return statuses.map((s) => {
      const m = statusMeta[s]
      return {
        value: s,
        label: m.label,
        icon: <span className={`size-2 rounded-full ${m.dot}`} />,
      }
    })
  }, [])

  const typeOptions: AppleSelectOption<DeviceType>[] = useMemo(() => {
    return types.map((t) => {
      const TIcon = deviceIcons[t]
      return {
        value: t,
        label: deviceTypeLabels[t] || t,
        icon: <TIcon className="size-4 text-muted-foreground" />,
      }
    })
  }, [])

  const userOptions: AppleSelectOption<string>[] = useMemo(() => {
    return [
      {
        value: "unassigned",
        label: "Unassigned",
        icon: <span className="size-2 rounded-full bg-zinc-400" />,
      },
      ...users.map((u) => ({
        value: u.id,
        label: `${u.name} (${u.department || u.role})`,
        icon: (
          <span className="flex size-4 items-center justify-center rounded-full bg-primary/15 text-[9px] font-semibold text-primary">
            {initials(u.name)}
          </span>
        ),
      })),
    ]
  }, [users])


  // Filter device-specific history directly from activityLogs
  const deviceHistory = useMemo(() => {
    return activityLogs.filter(
      (log) =>
        log.entityId === device.id ||
        log.details?.deviceId === device.id ||
        (log.entityName && log.entityName.toLowerCase() === device.name.toLowerCase()) ||
        log.details?.previousValues?.serialNumber === device.serialNumber ||
        log.details?.newValues?.serialNumber === device.serialNumber
    )
  }, [activityLogs, device.id, device.name, device.serialNumber])

  async function save() {
    await updateDevice(draft)
    setEditing(false)
  }

  async function handleDelete() {
    await deleteDevice(device.id)
    onClose()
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

  function getHistoryBadge(actionType: string) {
    switch (actionType) {
      case "DEVICE_CREATED":
        return { label: "Created", color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" }
      case "DEVICE_UPDATED":
        return { label: "Updated", color: "bg-blue-500/10 text-blue-600 border-blue-500/20" }
      case "DEVICE_ASSIGNED":
        return { label: "Assigned", color: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20" }
      case "DEVICE_UNASSIGNED":
        return { label: "Unassigned", color: "bg-amber-500/10 text-amber-600 border-amber-500/20" }
      case "DEVICE_STATUS_CHANGED":
        return { label: "Status Change", color: "bg-purple-500/10 text-purple-600 border-purple-500/20" }
      case "DEVICE_DELETED":
        return { label: "Deleted", color: "bg-rose-500/10 text-rose-600 border-rose-500/20" }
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
        className="animate-mac-scale-in mac-glass-strong mac-shadow-lg flex max-h-[94vh] sm:max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl sm:rounded-3xl border border-white/30"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-border/60 p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/12 text-primary">
              <Icon className="size-6" />
            </div>
            <div>
              {editing ? (
                <input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full rounded-lg border border-border bg-card px-2 py-1 text-lg font-semibold outline-none focus:ring-2 focus:ring-ring"
                />
              ) : (
                <h2 className="text-lg font-semibold tracking-tight">{draft.name}</h2>
              )}
              <p className="mt-0.5 text-sm text-muted-foreground">
                {deviceTypeLabels[draft.type]} · {draft.model}
              </p>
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

        {/* Navigation Tabs: Overview, Notes, History */}
        <div className="flex border-b border-border/60 bg-muted/20 px-5">
          <button
            onClick={() => setActiveTab("overview")}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition-colors ${
              activeTab === "overview"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Info className="size-3.5" />
            Overview
          </button>
          <button
            onClick={() => setActiveTab("notes")}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition-colors ${
              activeTab === "notes"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <FileText className="size-3.5" />
            Notes
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition-colors ${
              activeTab === "history"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <History className="size-3.5" />
            History ({deviceHistory.length})
          </button>
        </div>

        {/* Tab 1: Overview */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-4 overflow-y-auto overflow-x-hidden p-4 sm:p-6">
            {editing ? (
              <AppleSelect<DeviceStatus>
                label="Status"
                value={draft.status}
                onChange={(val) => setDraft({ ...draft, status: val })}
                options={statusOptions}
              />
            ) : (
              <Field label="Status">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${meta.chip}`}
                >
                  <span className={`size-1.5 rounded-full ${meta.dot}`} />
                  {meta.label}
                </span>
              </Field>
            )}

            {editing ? (
              <AppleSelect<DeviceType>
                label="Type"
                value={draft.type}
                onChange={(val) => setDraft({ ...draft, type: val })}
                options={typeOptions}
                align="right"
              />
            ) : (
              <Field label="Type">
                <p className="text-sm">{deviceTypeLabels[draft.type]}</p>
              </Field>
            )}

            {isAdmin && (
              <EditableField
                label="Serial Number"
                editing={editing}
                value={draft.serialNumber}
                mono
                onChange={(v) => setDraft({ ...draft, serialNumber: v })}
              />
            )}

            <EditableField
              label="Model"
              editing={editing}
              value={draft.model}
              onChange={(v) => setDraft({ ...draft, model: v })}
            />

            {isAdmin && (
              editing ? (
                <AppleDatePicker
                  label="Purchase Date"
                  value={draft.purchaseDate}
                  onChange={(val) => setDraft({ ...draft, purchaseDate: val })}
                  placeholder="Select purchase date…"
                />
              ) : (
                <Field label="Purchase Date">
                  <p className={`text-sm ${!draft.purchaseDate ? "text-muted-foreground" : ""}`}>
                    {draft.purchaseDate || "Not specified"}
                  </p>
                </Field>
              )
            )}

            {isAdmin && (
              editing ? (
                <AppleDatePicker
                  label="Warranty Expiration"
                  value={draft.warrantyExpirationDate || ""}
                  onChange={(val) => setDraft({ ...draft, warrantyExpirationDate: val })}
                  placeholder="Select warranty expiration…"
                  align="right"
                />
              ) : (
                <Field label="Warranty Expiration">
                  <p className={`text-sm ${!draft.warrantyExpirationDate ? "text-muted-foreground" : ""}`}>
                    {draft.warrantyExpirationDate || "Not specified"}
                  </p>
                </Field>
              )
            )}

            {isAdmin && (
              editing ? (
                <AppleSelect<string>
                  label="Assigned To"
                  value={draft.assignedTo || "unassigned"}
                  onChange={(val) => {
                    const newAssignedTo = val === "unassigned" ? null : val
                    const newStatus = newAssignedTo
                      ? "assigned"
                      : draft.status === "assigned"
                      ? "available"
                      : draft.status
                    setDraft({ ...draft, assignedTo: newAssignedTo, status: newStatus })
                  }}
                  options={userOptions}
                />
              ) : (
                <Field label="Assigned To">
                  {assignee ? (
                    <div className="inline-flex items-center gap-2 rounded-2xl border border-border/80 bg-background px-3 py-2 text-sm font-medium shadow-xs">
                      <span className="flex size-5 items-center justify-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary">
                        {initials(assignee.name)}
                      </span>
                      <span className="text-foreground">{assignee.name}</span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-2 rounded-2xl border border-dashed border-border/80 bg-muted/40 px-3 py-2 text-sm font-medium text-muted-foreground">
                      <span className="size-2 rounded-full bg-zinc-400" />
                      <span>Unassigned</span>
                    </div>
                  )}
                </Field>
              )
            )}

            {isAdmin && (
              <EditableField
                label="Asset Tag"
                editing={editing}
                value={draft.assetTag || ""}
                placeholder="None"
                onChange={(v) => setDraft({ ...draft, assetTag: v })}
              />
            )}

            {isAdmin && (
              <EditableField
                label="Location"
                editing={editing}
                value={draft.location || ""}
                placeholder="Main Office"
                onChange={(v) => setDraft({ ...draft, location: v })}
              />
            )}
          </div>
        )}

        {/* Tab 2: Notes */}
        {activeTab === "notes" && (
          <div className="flex flex-col gap-4 overflow-y-auto p-5">
            <div>
              <h3 className="text-sm font-semibold">Device Documentation & Notes</h3>
              <p className="text-xs text-muted-foreground">
                Technical specs, repair history notes, warranty tracking, and physical location.
              </p>
            </div>
            {isAdmin ? (
              <textarea
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                placeholder="Add maintenance history, damage records, upgrade notes…"
                className="min-h-36 w-full rounded-xl border border-border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
              />
            ) : (
              <div className="rounded-xl border border-border bg-muted/20 p-4 text-sm">
                {draft.notes || "No notes available for this device."}
              </div>
            )}
            {isAdmin && (
              <div className="flex justify-end">
                <button
                  onClick={save}
                  className="rounded-xl bg-primary px-4 py-2 text-xs font-medium text-primary-foreground shadow hover:bg-primary/90"
                >
                  Save Notes
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: History (Pulled directly from activityLogs) */}
        {activeTab === "history" && (
          <div className="flex flex-col gap-4 overflow-y-auto p-5 max-h-[55vh]">
            <div>
              <h3 className="text-sm font-semibold">Audit Trail & Device Lifecycle</h3>
              <p className="text-xs text-muted-foreground">
                Recorded events from Firebase Firestore for this specific asset.
              </p>
            </div>

            <div className="space-y-3">
              {deviceHistory.map((log) => {
                const badge = getHistoryBadge(log.actionType)
                const summary =
                  log.details?.summary ||
                  `${log.userName} performed ${badge.label} on ${device.name}`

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

                    <p className="text-muted-foreground">
                      Initiated by: <span className="font-medium">{log.userName}</span> ({log.userEmail})
                    </p>

                    {/* Diff display if available */}
                    {log.details?.previousValues && log.details?.newValues && (
                      <div className="mt-1 rounded-lg bg-muted/40 p-2 font-mono text-[11px] space-y-0.5">
                        {log.details.previousValues.status !== log.details.newValues.status && (
                          <div className="text-muted-foreground">
                            Status: <span className="text-rose-500">{log.details.previousValues.status}</span> &rarr;{" "}
                            <span className="text-emerald-500">{log.details.newValues.status}</span>
                          </div>
                        )}
                        {log.details.previousValues.serialNumber &&
                          log.details.previousValues.serialNumber !== log.details.newValues.serialNumber && (
                            <div className="text-muted-foreground">
                              Serial: {log.details.previousValues.serialNumber} &rarr; {log.details.newValues.serialNumber}
                            </div>
                          )}
                      </div>
                    )}
                  </div>
                )
              })}

              {deviceHistory.length === 0 && (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  No previous audit records found for this device.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        {isAdmin && activeTab === "overview" && (
          <div className="flex items-center justify-between border-t border-border/60 p-4">
            <div>
              {confirmDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-destructive font-medium">Delete this device?</span>
                  <button
                    onClick={handleDelete}
                    className="rounded-lg bg-destructive px-2.5 py-1 text-xs font-semibold text-destructive-foreground hover:bg-destructive/90"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="text-xs text-muted-foreground hover:text-foreground"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="flex items-center gap-1.5 text-xs text-destructive hover:underline"
                >
                  <Trash2 className="size-3.5" />
                  Delete Device
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {editing ? (
                <>
                  <button
                    onClick={() => {
                      setDraft(device)
                      setEditing(false)
                    }}
                    className="rounded-xl px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={save}
                    className="mac-shadow flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:brightness-110 active:scale-[0.98]"
                  >
                    <Check className="size-4" />
                    Save
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setEditing(true)}
                  className="mac-shadow flex items-center gap-1.5 rounded-xl bg-card px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
                >
                  <Pencil className="size-4" />
                  Edit
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      {children}
    </div>
  )
}

function EditableField({
  label,
  editing,
  value,
  onChange,
  mono,
  placeholder,
  type = "text",
}: {
  label: string
  editing: boolean
  value: string
  onChange: (v: string) => void
  mono?: boolean
  placeholder?: string
  type?: string
}) {
  return (
    <Field label={label}>
      {editing ? (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30 ${
            mono ? "font-mono" : ""
          }`}
        />
      ) : (
        <p className={`text-sm ${mono ? "font-mono" : ""} ${!value ? "text-muted-foreground" : ""}`}>
          {value || placeholder}
        </p>
      )}
    </Field>
  )
}
