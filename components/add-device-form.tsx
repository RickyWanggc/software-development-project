"use client"

import { useMemo, useRef, useState } from "react"
import { useStore } from "@/lib/store"
import type { Device, DeviceStatus, DeviceType } from "@/lib/types"
import { Calendar } from "lucide-react"

const types: DeviceType[] = ["laptop", "desktop", "monitor", "phone", "tablet", "peripheral", "server", "network"]
const statuses: DeviceStatus[] = ["available", "assigned", "maintenance", "retired"]

function parseIsoDate(isoStr: string): Date {
  const [y, m, d] = isoStr.split("-").map(Number)
  if (!y || !m || !d) return new Date()
  return new Date(y, m - 1, d)
}

function formatIsoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function formatDisplayDate(isoStr: string): string {
  if (!isoStr) return ""
  try {
    const [y, m, d] = isoStr.split("-").map(Number)
    if (!y || !m || !d) return isoStr
    const date = new Date(y, m - 1, d)
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  } catch {
    return isoStr
  }
}

export function AddDeviceForm({ onClose }: { onClose: () => void }) {
  const { addDevice } = useStore()
  const [form, setForm] = useState({
    name: "",
    type: "laptop" as DeviceType,
    manufacturer: "",
    model: "",
    serialNumber: "",
    assetTag: "",
    purchaseDate: "",
    warrantyExpirationDate: "",
    status: "available" as DeviceStatus,
    location: "",
    notes: "",
  })
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const purchaseDateRef = useRef<HTMLInputElement>(null)
  const warrantyDateRef = useRef<HTMLInputElement>(null)

  const update = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }))

  // Purchase date presets list
  const purchaseDatePresets = useMemo(() => {
    const now = new Date()
    return [
      {
        label: "Today",
        date: formatIsoDate(now),
      },
      {
        label: "Yesterday",
        date: formatIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)),
      },
      {
        label: "1 Month Ago",
        date: formatIsoDate(new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())),
      },
      {
        label: "3 Months Ago",
        date: formatIsoDate(new Date(now.getFullYear(), now.getMonth() - 3, now.getDate())),
      },
      {
        label: "6 Months Ago",
        date: formatIsoDate(new Date(now.getFullYear(), now.getMonth() - 6, now.getDate())),
      },
      {
        label: "1 Year Ago",
        date: formatIsoDate(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())),
      },
      {
        label: "2 Years Ago",
        date: formatIsoDate(new Date(now.getFullYear() - 2, now.getMonth(), now.getDate())),
      },
      {
        label: "3 Years Ago",
        date: formatIsoDate(new Date(now.getFullYear() - 3, now.getMonth(), now.getDate())),
      },
    ]
  }, [])

  // Warranty date presets list (dynamically calculated relative to purchase date)
  const warrantyDatePresets = useMemo(() => {
    const baseDate = form.purchaseDate ? parseIsoDate(form.purchaseDate) : new Date()
    const baseLabel = form.purchaseDate ? "from purchase" : "from today"

    return [
      {
        label: "+1 Year",
        sub: `1 yr ${baseLabel}`,
        date: formatIsoDate(new Date(baseDate.getFullYear() + 1, baseDate.getMonth(), baseDate.getDate())),
      },
      {
        label: "+2 Years",
        sub: `2 yrs ${baseLabel}`,
        date: formatIsoDate(new Date(baseDate.getFullYear() + 2, baseDate.getMonth(), baseDate.getDate())),
      },
      {
        label: "+3 Years (AppleCare+ / Pro)",
        sub: `3 yrs ${baseLabel}`,
        date: formatIsoDate(new Date(baseDate.getFullYear() + 3, baseDate.getMonth(), baseDate.getDate())),
      },
      {
        label: "+4 Years",
        sub: `4 yrs ${baseLabel}`,
        date: formatIsoDate(new Date(baseDate.getFullYear() + 4, baseDate.getMonth(), baseDate.getDate())),
      },
      {
        label: "+5 Years",
        sub: `5 yrs ${baseLabel}`,
        date: formatIsoDate(new Date(baseDate.getFullYear() + 5, baseDate.getMonth(), baseDate.getDate())),
      },
      {
        label: "90 Days",
        sub: `90 days ${baseLabel}`,
        date: formatIsoDate(new Date(baseDate.getTime() + 90 * 86400000)),
      },
    ]
  }, [form.purchaseDate])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (Object.entries(form).some(([key, value]) => key !== "notes" && !value)) {
      setError("Complete all required fields.")
      return
    }
    setLoading(true)
    setError("")

    try {
      const saved = await addDevice({ ...form, id: `d-${Date.now()}`, assignedTo: null })
      if (!saved) {
        setError("Serial number or asset tag already exists, or permission denied.")
        return
      }
      onClose()
    } catch {
      setError("An error occurred while saving the device to Firebase.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <form
        onSubmit={submit}
        onMouseDown={(event) => event.stopPropagation()}
        className="mac-glass-strong mac-shadow-lg max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/20 p-6"
      >
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="text-xl font-semibold">Add device</h2>
            <p className="text-sm text-muted-foreground">
              Create an inventory record saved in Firebase Firestore with live audit logging.
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground">
            Close
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ["name", "Device name"],
              ["manufacturer", "Manufacturer"],
              ["model", "Model"],
              ["serialNumber", "Serial number"],
              ["assetTag", "Asset tag"],
              ["location", "Location"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              {label}
              <input
                required
                value={form[key]}
                onChange={(e) => update(key, e.target.value)}
                className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
            </label>
          ))}

          {/* Purchase Date Field with Date Picker & List */}
          <div className="flex flex-col gap-1.5 sm:col-span-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-muted-foreground">
                Purchase date <span className="text-destructive">*</span>
              </label>
              {form.purchaseDate && (
                <span className="text-[11px] font-medium text-primary">
                  {formatDisplayDate(form.purchaseDate)}
                </span>
              )}
            </div>

            <div className="relative flex items-center">
              <input
                ref={purchaseDateRef}
                type="date"
                required
                value={form.purchaseDate}
                onChange={(e) => update("purchaseDate", e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 pr-10 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
              <button
                type="button"
                onClick={() => purchaseDateRef.current?.showPicker?.()}
                className="absolute right-2.5 flex size-6 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                title="Open calendar picker"
              >
                <Calendar className="size-4" />
              </button>
            </div>

            {/* Date list select dropdown */}
            <div className="flex items-center gap-1.5">
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) update("purchaseDate", e.target.value)
                }}
                className="w-full rounded-lg border border-border/80 bg-background/80 px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <option value="">Select from common dates list…</option>
                {purchaseDatePresets.map((p) => (
                  <option key={p.label} value={p.date}>
                    {p.label} — {p.date}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick press date chips */}
            <div className="flex flex-wrap gap-1">
              {purchaseDatePresets.slice(0, 5).map((preset) => {
                const isSelected = form.purchaseDate === preset.date
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => update("purchaseDate", preset.date)}
                    className={`rounded-md border px-2 py-0.5 text-[11px] transition-all ${
                      isSelected
                        ? "border-primary bg-primary/15 font-semibold text-primary"
                        : "border-border/60 bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Warranty Expiration Field with Date Picker & List */}
          <div className="flex flex-col gap-1.5 sm:col-span-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-muted-foreground">
                Warranty expiration <span className="text-destructive">*</span>
              </label>
              {form.warrantyExpirationDate && (
                <span className="text-[11px] font-medium text-primary">
                  {formatDisplayDate(form.warrantyExpirationDate)}
                </span>
              )}
            </div>

            <div className="relative flex items-center">
              <input
                ref={warrantyDateRef}
                type="date"
                required
                value={form.warrantyExpirationDate}
                onChange={(e) => update("warrantyExpirationDate", e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 pr-10 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
              <button
                type="button"
                onClick={() => warrantyDateRef.current?.showPicker?.()}
                className="absolute right-2.5 flex size-6 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                title="Open calendar picker"
              >
                <Calendar className="size-4" />
              </button>
            </div>

            {/* Date list select dropdown */}
            <div className="flex items-center gap-1.5">
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) update("warrantyExpirationDate", e.target.value)
                }}
                className="w-full rounded-lg border border-border/80 bg-background/80 px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <option value="">Select from common warranty list…</option>
                {warrantyDatePresets.map((p) => (
                  <option key={p.label} value={p.date}>
                    {p.label} ({p.sub}) — {p.date}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick press date chips */}
            <div className="flex flex-wrap gap-1">
              {warrantyDatePresets.slice(0, 4).map((preset) => {
                const isSelected = form.warrantyExpirationDate === preset.date
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => update("warrantyExpirationDate", preset.date)}
                    className={`rounded-md border px-2 py-0.5 text-[11px] transition-all ${
                      isSelected
                        ? "border-primary bg-primary/15 font-semibold text-primary"
                        : "border-border/60 bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>
          </div>

          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            Type
            <select
              value={form.type}
              onChange={(e) => update("type", e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
            >
              {types.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            Status
            <select
              value={form.status}
              onChange={(e) => update("status", e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
            >
              {statuses.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground sm:col-span-2">
            Notes
            <textarea
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
              placeholder="Add device specs, purchase order numbers, warranty terms…"
              className="min-h-20 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </label>
        </div>

        {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {loading ? "Saving to Firebase…" : "Add device"}
          </button>
        </div>
      </form>
    </div>
  )
}
