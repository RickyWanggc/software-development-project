"use client"

import { useState } from "react"
import { useStore } from "@/lib/store"
import type { Device, DeviceStatus, DeviceType } from "@/lib/types"

const types: DeviceType[] = ["laptop", "desktop", "monitor", "phone", "tablet", "peripheral", "server", "network"]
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
          <button type="button" onClick={onClose} className="text-muted-foreground">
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
              ["purchaseDate", "Purchase date"],
              ["warrantyExpirationDate", "Warranty expiration"],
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
