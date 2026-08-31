"use client"

import { useEffect, useState } from "react"
import { useStore } from "@/lib/store"
import { deviceIcons, deviceTypeLabels, statusMeta } from "@/lib/device-ui"
import type { Device, DeviceStatus, DeviceType } from "@/lib/types"
import { X, Pencil, Check, User2 } from "lucide-react"

const statuses: DeviceStatus[] = ["available", "assigned", "maintenance", "retired"]
const types: DeviceType[] = [
  "laptop",
  "desktop",
  "monitor",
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
  const { currentUser, users, updateDevice } = useStore()
  const isAdmin = currentUser?.role === "admin"
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Device>(device)

  useEffect(() => {
    setDraft(device)
    setEditing(false)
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

  function save() {
    updateDevice(draft)
    setEditing(false)
  }

  return (
    <div
      className="animate-mac-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <div
        className="animate-mac-scale-in mac-glass-strong mac-shadow-lg w-full max-w-lg overflow-hidden rounded-[1.4rem] border border-white/30"
        onMouseDown={(e) => e.stopPropagation()}
      >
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
                {deviceTypeLabels[draft.type]}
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

        <div className="grid grid-cols-2 gap-x-5 gap-y-4 p-5">
          <Field label="Status">
            {editing ? (
              <select
                value={draft.status}
                onChange={(e) =>
                  setDraft({ ...draft, status: e.target.value as DeviceStatus })
                }
                className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm capitalize outline-none focus:ring-2 focus:ring-ring"
              >
                {statuses.map((s) => (
                  <option key={s} value={s} className="capitalize">
                    {statusMeta[s].label}
                  </option>
                ))}
              </select>
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${meta.chip}`}
              >
                <span className={`size-1.5 rounded-full ${meta.dot}`} />
                {meta.label}
              </span>
            )}
          </Field>

          <Field label="Type">
            {editing ? (
              <select
                value={draft.type}
                onChange={(e) => setDraft({ ...draft, type: e.target.value as DeviceType })}
                className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm capitalize outline-none focus:ring-2 focus:ring-ring"
              >
                {types.map((t) => (
                  <option key={t} value={t}>
                    {deviceTypeLabels[t]}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-sm">{deviceTypeLabels[draft.type]}</p>
            )}
          </Field>

          {isAdmin && <EditableField
            label="Serial Number"
            editing={editing}
            value={draft.serialNumber}
            mono
            onChange={(v) => setDraft({ ...draft, serialNumber: v })}
          />}
          <EditableField
            label="Model"
            editing={editing}
            value={draft.model}
            onChange={(v) => setDraft({ ...draft, model: v })}
          />
          {isAdmin && <EditableField
            label="Purchase Date"
            editing={editing}
            value={draft.purchaseDate}
            onChange={(v) => setDraft({ ...draft, purchaseDate: v })}
          />}

          {isAdmin && <Field label="Assigned To">
            {assignee ? (
              <span className="inline-flex items-center gap-1.5 text-sm">
                <User2 className="size-3.5 text-muted-foreground" />
                {assignee.name}
              </span>
            ) : (
              <p className="text-sm text-muted-foreground">Unassigned</p>
            )}
          </Field>}

          <div className="col-span-2">
            <EditableField
              label="Notes"
              editing={editing}
              value={draft.notes}
              onChange={(v) => setDraft({ ...draft, notes: v })}
              placeholder="No notes"
            />
          </div>
        </div>

        {isAdmin && (
          <div className="flex justify-end gap-2 border-t border-border/60 p-4">
            {editing ? (
              <>
                <button
                  onClick={() => {
                    setDraft(device)
                    setEditing(false)
                  }}
                  className="rounded-xl px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  onClick={save}
                  className="mac-shadow flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-all hover:brightness-110 active:scale-[0.98]"
                >
                  <Check className="size-4" />
                  Save
                </button>
              </>
            ) : (
              <button
                onClick={() => setEditing(true)}
                className="mac-shadow flex items-center gap-1.5 rounded-xl bg-card px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                <Pencil className="size-4" />
                Edit
              </button>
            )}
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
}: {
  label: string
  editing: boolean
  value: string
  onChange: (v: string) => void
  mono?: boolean
  placeholder?: string
}) {
  return (
    <Field label={label}>
      {editing ? (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-ring ${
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
