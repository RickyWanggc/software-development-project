"use client"

import { useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import { deviceIcons, deviceTypeLabels, initials, statusMeta } from "@/lib/device-ui"
import type { Device } from "@/lib/types"
import { SearchBar } from "./search-bar"
import { DeviceDetail } from "./device-detail"

export function InventoryPage() {
  const { devices, users, currentUser } = useStore()
  const isAdmin = currentUser?.role === "admin"
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<Device | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const visibleDevices = isAdmin ? devices : devices.filter((d) => d.type === "laptop" || d.type === "peripheral")
    if (!q) return visibleDevices
    return visibleDevices.filter((d) =>
      [d.name, d.model, deviceTypeLabels[d.type], d.status]
        .join(" ")
        .toLowerCase()
        .includes(q),
    )
  }, [devices, query, isAdmin])

  // keep modal in sync with store updates
  const selectedLive = selected ? devices.find((d) => d.id === selected.id) ?? null : null

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Inventory</h1>
        <p className="text-sm text-muted-foreground">
          {isAdmin ? `${devices.length} devices tracked · ${devices.filter((d) => d.status === "available").length} available` : "Browse available workplace essentials and request what you need."}
        </p>
        {!isAdmin && <div className="flex flex-wrap gap-2 pt-2 text-xs font-medium text-muted-foreground"><span className="rounded-full bg-primary/10 px-3 py-1 text-primary">Laptops</span><span className="rounded-full bg-primary/10 px-3 py-1 text-primary">Chargers</span><span className="rounded-full bg-primary/10 px-3 py-1 text-primary">Essentials</span></div>}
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

      {isAdmin && (
        <p className="text-center text-xs text-muted-foreground">
          Tip: open a user in the Users page to drag &amp; drop devices onto their assignment slot.
        </p>
      )}

      {selectedLive && (
        <DeviceDetail device={selectedLive} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}
