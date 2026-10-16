"use client"

import { useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import type { Device, DeviceStatus, DeviceType } from "@/lib/types"
import { AppleDatePicker } from "./apple-date-picker"
import { AppleSelect, type AppleSelectOption } from "./apple-select"
import { deviceIcons, deviceTypeLabels, statusMeta } from "@/lib/device-ui"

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

  const typeOptions: AppleSelectOption<DeviceType>[] = useMemo(() => {
    return types.map((t) => {
      const Icon = deviceIcons[t]
      return {
        value: t,
        label: deviceTypeLabels[t] || t,
        icon: <Icon className="size-4 text-muted-foreground" />,
      }
    })
  }, [])

  const statusOptions: AppleSelectOption<DeviceStatus>[] = useMemo(() => {
    return statuses.map((s) => {
      const meta = statusMeta[s]
      return {
        value: s,
        label: meta.label,
        icon: <span className={`size-2 rounded-full ${meta.dot}`} />,
      }
    })
  }, [])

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2.5 sm:p-4 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <form
        onSubmit={submit}
        onMouseDown={(event) => event.stopPropagation()}
        className="mac-glass-strong mac-shadow-lg max-h-[94vh] sm:max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl sm:rounded-3xl border border-white/20 p-4 sm:p-6"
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

          {/* Purchase Date Field with Apple Round Calendar & Bubble Pills */}
          <AppleDatePicker
            label="Purchase date"
            required
            value={form.purchaseDate}
            onChange={(val) => update("purchaseDate", val)}
            presets={purchaseDatePresets}
            placeholder="Select purchase date…"
          />

          {/* Warranty Expiration Field with Apple Round Calendar & Bubble Pills */}
          <AppleDatePicker
            label="Warranty expiration"
            required
            value={form.warrantyExpirationDate}
            onChange={(val) => update("warrantyExpirationDate", val)}
            presets={warrantyDatePresets}
            placeholder="Select warranty expiration…"
          />

          {/* Apple-Style Type Dropdown */}
          <AppleSelect<DeviceType>
            label="Type"
            value={form.type}
            onChange={(val) => update("type", val)}
            options={typeOptions}
          />

          {/* Apple-Style Status Dropdown */}
          <AppleSelect<DeviceStatus>
            label="Status"
            value={form.status}
            onChange={(val) => update("status", val)}
            options={statusOptions}
          />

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
