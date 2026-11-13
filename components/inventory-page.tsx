"use client"

import { useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import { adminOnlyDeviceTypes, deviceIcons, deviceTypeLabels, initials, statusMeta } from "@/lib/device-ui"
import type { Device, DeviceType } from "@/lib/types"
import { SearchBar } from "./search-bar"
import { DeviceDetail } from "./device-detail"
import { AddDeviceForm } from "./add-device-form"
import { Lock, Shield } from "lucide-react"

type InventoryCategory =
  | "all"
  | "laptops"
  | "desktops"
  | "minipcs"
  | "monitors"
  | "tvs"
  | "mice"
  | "keyboards"
  | "accessories"
  | "chargers"
  | "docking-stations"
  | "servers"
  | "network"

export function InventoryPage() {
  const { devices, users, currentUser } = useStore()
  const isAdmin = currentUser?.role === "admin"
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<Device | null>(null)
  const [category, setCategory] = useState<InventoryCategory>("all")
  const [addingDevice, setAddingDevice] = useState(false)

  const categoryTypes: Record<Exclude<InventoryCategory, "all">, DeviceType[]> = {
    laptops: ["laptop"],
    desktops: ["desktop"],
    minipcs: ["minipc"],
    monitors: ["monitor"],
    tvs: ["tv"],
    mice: ["mouse"],
    keyboards: ["keyboard"],
    accessories: ["accessory", "peripheral"],
    chargers: ["charger"],
    "docking-stations": ["docking-station"],
    servers: ["server"],
    network: ["network"],
  }

  // Filter out private / admin-only items (servers, switches, routers) for non-admin users
  const visibleDevices = useMemo(() => {
    if (isAdmin) return devices
    return devices.filter((d) => !adminOnlyDeviceTypes.includes(d.type))
  }, [devices, isAdmin])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const categoryDevices =
      category === "all"
        ? visibleDevices
        : visibleDevices.filter((d) => categoryTypes[category]?.includes(d.type))
    if (!q) return categoryDevices
    return categoryDevices.filter((d) =>
      [d.name, d.model, deviceTypeLabels[d.type], d.status, d.serialNumber || ""]
        .join(" ")
        .toLowerCase()
        .includes(q),
    )
  }, [visibleDevices, query, category])

  // Available category pills (servers and network are only presented to admins)
  const categories: { id: InventoryCategory; label: string; adminOnly?: boolean }[] = [
    { id: "all", label: "All Items" },
    { id: "laptops", label: "Laptops" },
    { id: "desktops", label: "Desktops" },
    { id: "minipcs", label: "Mini PCs" },
    { id: "monitors", label: "Monitors" },
    { id: "tvs", label: "TVs & Displays" },
    { id: "mice", label: "Mice" },
    { id: "keyboards", label: "Keyboards" },
    { id: "accessories", label: "Accessories" },
    { id: "chargers", label: "Chargers" },
    { id: "docking-stations", label: "Docking Stations" },
    { id: "servers", label: "Servers", adminOnly: true },
    { id: "network", label: "Routers & Switches", adminOnly: true },
  ]

  const availableCategories = categories.filter((c) => !c.adminOnly || isAdmin)

  // keep modal in sync with store updates
  const selectedLive = selected ? devices.find((d) => d.id === selected.id) ?? null : null

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Inventory</h1>
        <div className="flex items-start justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {isAdmin
              ? `${devices.length} total assets tracked · ${devices.filter((d) => d.status === "available").length} available · Complete infrastructure control`
              : "Browse available workplace hardware, computers, and accessories."}
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setAddingDevice(true)}
              className="rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 active:scale-95 transition-all"
            >
              Add device
            </button>
          )}
        </div>

        {/* Categories Carousel/Pill Row */}
        <div className="flex flex-wrap gap-1.5 pt-3" aria-label="Inventory categories">
          {availableCategories.map(({ id, label, adminOnly }) => (
            <button
              key={id}
              type="button"
              onClick={() => setCategory(id)}
              aria-pressed={category === id}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all active:scale-95 ${
                category === id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {adminOnly && <Lock className="size-3 text-amber-500/90" />}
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
          const Icon = deviceIcons[device.type] || deviceIcons.peripheral
          const meta = statusMeta[device.status]
          const assignee = users.find((u) => u.id === device.assignedTo)
          const isRestricted = adminOnlyDeviceTypes.includes(device.type)

          return (
            <button
              key={device.id}
              onClick={() => setSelected(device)}
              style={{ animationDelay: `${Math.min(i * 30, 240)}ms` }}
              className="animate-mac-fade-in mac-shadow group relative flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-md active:scale-[0.99]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary/80 text-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                  <Icon className="size-5" />
                </div>
                <div className="flex items-center gap-1.5">
                  {isAdmin && isRestricted && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                      <Lock className="size-2.5" />
                      Admin Private
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${meta.chip}`}
                  >
                    <span className={`size-1.5 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                </div>
              </div>

              <div className="mt-4">
                <p className="font-medium text-card-foreground group-hover:text-primary transition-colors">
                  {device.name}
                </p>
                <p className="text-xs text-muted-foreground">{device.model}</p>
                <p className="mt-1 text-[11px] font-medium text-muted-foreground/75">
                  {deviceTypeLabels[device.type] || device.type}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border/40 pt-3 text-[11px] text-muted-foreground">
                <span className="font-mono">{device.serialNumber}</span>
                {assignee ? (
                  <span className="flex items-center gap-1 font-medium text-foreground">
                    <span className="flex size-4 items-center justify-center rounded-full bg-primary/20 text-[9px] font-semibold text-primary">
                      {initials(assignee.name)}
                    </span>
                    {assignee.name}
                  </span>
                ) : (
                  <span>Unassigned</span>
                )}
              </div>
            </button>
          )
        })}

        {filtered.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
            No equipment found matching &ldquo;{query}&rdquo;.
          </div>
        )}
      </div>

      {selectedLive && (
        <DeviceDetail device={selectedLive} onClose={() => setSelected(null)} />
      )}

      {addingDevice && (
        <AddDeviceForm onClose={() => setAddingDevice(false)} />
      )}
    </div>
  )
}
