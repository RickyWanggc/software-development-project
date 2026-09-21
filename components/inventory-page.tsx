"use client"

import { useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import { deviceIcons, deviceTypeLabels, initials, statusMeta } from "@/lib/device-ui"
import type { Device } from "@/lib/types"
import { SearchBar } from "./search-bar"
import { DeviceDetail } from "./device-detail"
import { AddDeviceForm } from "./add-device-form"

export function InventoryPage() {
  const { devices, users, currentUser } = useStore()
  const isAdmin = currentUser?.role === "admin"
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<Device | null>(null)
  const [category, setCategory] = useState<"all" | "laptops" | "chargers" | "essentials">("all")
  const [addingDevice, setAddingDevice] = useState(false)

  const categoryTypes: Record<Exclude<typeof category, "all">, Device["type"][]> = {
    laptops: ["laptop"],
    chargers: ["peripheral"],
    essentials: ["monitor", "desktop", "phone", "tablet", "network", "server"],
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const visibleDevices = isAdmin ? devices : devices.filter((d) => d.type === "laptop" || d.type === "peripheral")
    const categoryDevices = category === "all" ? visibleDevices : visibleDevices.filter((d) => categoryTypes[category].includes(d.type))
    if (!q) return categoryDevices
    return categoryDevices.filter((d) =>
      [d.name, d.model, deviceTypeLabels[d.type], d.status]
        .join(" ")
        .toLowerCase()
        .includes(q),
    )
  }, [devices, query, isAdmin, category])

  // keep modal in sync with store updates
  const selectedLive = selected ? devices.find((d) => d.id === selected.id) ?? null : null

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Inventory</h1>
        <div className="flex items-start justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {isAdmin ? `${devices.length} devices tracked · ${devices.filter((d) => d.status === "available").length} available` : "Browse available workplace essentials and request what you need."}
          </p>
          {isAdmin && <button type="button" onClick={() => setAddingDevice(true)} className="rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90">Add device</button>}
        </div>
        <div className="flex flex-wrap gap-2 pt-3" aria-label="Inventory categories">
          {([
            ["all", "All inventory"],
            ["laptops", "Laptops"],
            ["chargers", "Chargers"],
            ["essentials", "Essentials"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setCategory(value)}
              aria-pressed={category === value}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                category === value
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <div className="max-w-md">
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder={isAdmin ? "Search by name, serial, model, type…" : "Search by name, model, or type…"}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((device, i) => {
          const Icon = deviceIcons[device.type]
          const meta = statusMeta[device.status]
          const assignee = users.find((u) => u.id === device.assignedTo)
          return (
            <button
              key={device.id}
              onClick={() => setSelected(device)}
              style={{ animationDelay: `${Math.min(i * 30, 300)}ms` }}
              className="animate-mac-fade-in mac-shadow group flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.99]"
            >
              <div className="flex items-start justify-between">
                <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-5.5" />
                </div>
                <div className="flex items-center gap-1">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${meta.chip}`}
                  >
                    <span className={`size-1.5 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                </div>
              </div>

              <div className="min-w-0">
                <h3 className="truncate font-medium">{device.name}</h3>
                <p className="truncate text-xs text-muted-foreground">
                  {deviceTypeLabels[device.type]} · {device.model}
                </p>
              </div>

              <div className="mt-auto flex items-center justify-between border-t border-border/50 pt-2.5">
                <span className="font-mono text-[11px] text-muted-foreground">
                  {isAdmin ? device.serialNumber : "Available to request"}
                </span>
                {isAdmin && (assignee ? (
                  <span className="flex items-center gap-1.5 text-xs">
                    <span className="flex size-5 items-center justify-center rounded-full bg-primary/15 text-[9px] font-semibold text-primary">
                      {initials(assignee.name)}
                    </span>
                    <span className="max-w-24 truncate text-muted-foreground">{assignee.name}</span>
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground/70">Unassigned</span>
                ))}
              </div>
            </button>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
          No devices match &ldquo;{query}&rdquo;.
        </div>
      )}

      {selectedLive && (
        <DeviceDetail device={selectedLive} onClose={() => setSelected(null)} />
      )}
      {addingDevice && <AddDeviceForm onClose={() => setAddingDevice(false)} />}
    </div>
  )
}
