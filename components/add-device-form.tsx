"use client"

import { useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import type { Device, DeviceStatus, DeviceType } from "@/lib/types"
import { AppleDatePicker } from "./apple-date-picker"
import { AppleSelect, type AppleSelectOption } from "./apple-select"
import { deviceIcons, deviceTypeLabels, statusMeta } from "@/lib/device-ui"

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
const statuses: DeviceStatus[] = ["available", "assigned", "maintenance", "retired"]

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

          {/* Purchase Date Field with Apple Round Calendar */}
          <AppleDatePicker
            label="Purchase date"
            required
            value={form.purchaseDate}
            onChange={(val) => update("purchaseDate", val)}
            placeholder="Select purchase date…"
          />

          {/* Warranty Expiration Field with Apple Round Calendar */}
          <AppleDatePicker
            label="Warranty expiration"
            required
            value={form.warrantyExpirationDate}
            onChange={(val) => update("warrantyExpirationDate", val)}
            placeholder="Select warranty expiration…"
            align="right"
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
            align="right"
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
