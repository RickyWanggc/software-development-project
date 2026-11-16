"use client"

import { useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import { adminOnlyDeviceTypes, deviceIcons, deviceTypeLabels, initials } from "@/lib/device-ui"
import type { Device, OfficeRoom, RoomType } from "@/lib/types"
import {
  Map,
  Plus,
  Trash2,
  Building,
  Monitor,
  HardDrive,
  Lock,
  Search,
  Layers,
  ChevronRight,
  Info,
  X,
  Sparkles,
  Move,
  Maximize2,
  Grid,
  ShieldAlert,
  Users2,
  Package,
} from "lucide-react"
import { AppleSelect, type AppleSelectOption } from "./apple-select"

// Sims / Apple architectural floor styling for room block types
const roomTypeStyles: Record<
  RoomType,
  {
    label: string
    floorPattern: string
    wallBorder: string
    accentColor: string
    icon: string
    furnitureLabel: string
  }
> = {
  conference: {
    label: "Conference Room",
    floorPattern: "bg-[#f5efe6] dark:bg-[#22201d]",
    wallBorder: "border-[#b89f82] dark:border-[#524436]",
    accentColor: "text-blue-600 dark:text-blue-400 bg-blue-500/10",
    icon: "🏢",
    furnitureLabel: "Boardroom Table · Presentation Display",
  },
  office: {
    label: "Open Workstation",
    floorPattern: "bg-[#f4f7f6] dark:bg-[#1a2120]",
    wallBorder: "border-[#96b3aa] dark:border-[#38534b]",
    accentColor: "text-indigo-600 dark:text-indigo-400 bg-indigo-500/10",
    icon: "💻",
    furnitureLabel: "Workstations · Quad Desks · Task Chairs",
  },
  "server-room": {
    label: "Server / Infrastructure",
    floorPattern: "bg-[#282729] dark:bg-[#151417]",
    wallBorder: "border-amber-500/70 dark:border-amber-600/70",
    accentColor: "text-amber-500 dark:text-amber-400 bg-amber-500/20",
    icon: "⚡",
    furnitureLabel: "Server Racks · Patch Panels · UPS Units",
  },
  "hot-desk": {
    label: "Hot Desk Zone",
    floorPattern: "bg-[#fdfaf3] dark:bg-[#24211a]",
    wallBorder: "border-[#cfba88] dark:border-[#57492c]",
    accentColor: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
    icon: "☕",
    furnitureLabel: "Flex Seating · Power Hubs",
  },
  breakout: {
    label: "Creative Lab / Lounge",
    floorPattern: "bg-[#faf5fa] dark:bg-[#251e26]",
    wallBorder: "border-[#b88fb8] dark:border-[#593959]",
    accentColor: "text-violet-600 dark:text-violet-400 bg-violet-500/10",
    icon: "🎨",
    furnitureLabel: "Lounge Sofas · Brainstorm Whiteboard",
  },
  reception: {
    label: "Reception / Lobby",
    floorPattern: "bg-[#fcf8f6] dark:bg-[#261f1c]",
    wallBorder: "border-[#cca797] dark:border-[#5c3e34]",
    accentColor: "text-rose-600 dark:text-rose-400 bg-rose-500/10",
    icon: "🛋️",
    furnitureLabel: "Welcome Desk · Guest Seating",
  },
  storage: {
    label: "Depot / Staging",
    floorPattern: "bg-[#eef1f4] dark:bg-[#1e2226]",
    wallBorder: "border-[#94a1b0] dark:border-[#3d4854]",
    accentColor: "text-slate-600 dark:text-slate-400 bg-slate-500/10",
    icon: "📦",
    furnitureLabel: "Metal Storage Shelves · Tool Bench",
  },
}

interface AddRoomModalProps {
  isOpen: boolean
  onClose: () => void
  existingCodes: string[]
  onCreateRoom: (room: Omit<OfficeRoom, "id">) => Promise<boolean>
}

function AddRoomModal({ isOpen, onClose, existingCodes, onCreateRoom }: AddRoomModalProps) {
  const [name, setName] = useState("")
  const [code, setCode] = useState("")
  const [type, setType] = useState<RoomType>("office")
  const [floor, setFloor] = useState("Floor 2")
  const [capacity, setCapacity] = useState(8)
  const [desc, setDesc] = useState("")
  const [adminOnly, setAdminOnly] = useState(false)
  const [width, setWidth] = useState(4)
  const [height, setHeight] = useState(2)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return

    const trimmedName = name.trim()
    const trimmedCode = code.trim().toUpperCase()
    if (!trimmedName || !trimmedCode) return

    if (existingCodes.includes(trimmedCode)) {
      setFormError(`A room with code "${trimmedCode}" already exists. Please choose a different identifier.`)
      return
    }

    setFormError(null)
    setIsSubmitting(true)

    try {
      const ok = await onCreateRoom({
        name: trimmedName,
        code: trimmedCode,
        type,
        floor,
        capacity: Number(capacity) || 4,
        description: desc.trim(),
        adminOnly,
        w: Number(width) || 4,
        h: Number(height) || 2,
      })

      if (ok) {
        setName("")
        setCode("")
        setDesc("")
        onClose()
      } else {
        setFormError("Could not create room block. Check permissions or duplicate identifier.")
      }
    } catch (err: any) {
      setFormError(err?.message || "Failed to create room.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="animate-mac-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onMouseDown={(e) => e.stopPropagation()}
        className="animate-mac-scale-in mac-glass-strong mac-shadow-lg flex max-h-[90vh] w-full max-w-lg flex-col overflow-y-auto rounded-3xl border border-white/20 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-border/60 pb-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Place Office Room Block</h2>
            <p className="text-xs text-muted-foreground">
              Build and construct a new room or zone on the architectural floor plan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-secondary p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        {formError && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <ShieldAlert className="size-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 font-medium text-muted-foreground">
              Room Name
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Dining Room / Rec Room"
                className="rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
            </label>
            <label className="flex flex-col gap-1 font-medium text-muted-foreground">
              Identifier Code
              <input
                required
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. REC-01"
                className="rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground outline-none uppercase focus:ring-2 focus:ring-primary/30"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <AppleSelect<RoomType>
              label="Room Block Style"
              value={type}
              onChange={(val) => setType(val)}
              options={[
                { value: "office", label: "Open Workstation", icon: <span>💻</span> },
                { value: "conference", label: "Conference Room", icon: <span>🏢</span> },
                { value: "breakout", label: "Creative Lab / Rec Room", icon: <span>🎨</span> },
                { value: "server-room", label: "Server Infrastructure", icon: <span>⚡</span> },
                { value: "hot-desk", label: "Hot Desk Zone", icon: <span>☕</span> },
                { value: "reception", label: "Reception / Lobby", icon: <span>🛋️</span> },
                { value: "storage", label: "Depot / IT Staging", icon: <span>📦</span> },
              ]}
            />

            <AppleSelect<string>
              label="Floor"
              value={floor}
              onChange={(val) => setFloor(val)}
              options={[
                { value: "Floor 1", label: "Floor 1" },
                { value: "Floor 2", label: "Floor 2" },
                { value: "Floor 3", label: "Floor 3" },
                { value: "Basement Depot", label: "Basement Depot" },
              ]}
            />
          </div>

          <label className="flex flex-col gap-1 font-medium text-muted-foreground">
            Description / Interior Details
            <textarea
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Furniture layout, displays, whiteboard, conference equipment…"
              className="rounded-xl border border-border bg-background p-2.5 text-xs text-foreground outline-none focus:ring-2 focus:ring-primary/30"
            />
          </label>

          <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={adminOnly}
              onChange={(e) => setAdminOnly(e.target.checked)}
              className="size-4 rounded border-border text-primary focus:ring-primary/30"
            />
            <span>Private Infrastructure Zone (Admin only visibility for servers & networking)</span>
          </label>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2 border-t border-border/60 pt-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2 text-xs font-medium text-muted-foreground hover:bg-muted disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow hover:bg-primary/90 disabled:opacity-50 flex items-center gap-1.5"
          >
            {isSubmitting ? "Placing Room…" : "Place Room on Blueprint"}
          </button>
        </div>
      </form>
    </div>
  )
}

export function OfficeFormatPage() {
  const {
    currentUser,
    devices,
    rooms,
    assignDeviceToRoom,
    createRoom,
    updateRoom,
    deleteRoom,
    deleteFloor,
    setSelectedDeviceForModal,
  } = useStore()
  const isAdmin = currentUser?.role === "admin"

  const [activeFloor, setActiveFloor] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null)
  const [showAddRoom, setShowAddRoom] = useState(false)
  const [draggedDeviceId, setDraggedDeviceId] = useState<string | null>(null)
  const [dragHoverRoomId, setDragHoverRoomId] = useState<string | null>(null)

  // Builder Blueprint Mode (Sims block placer)
  const [isBuilderMode, setIsBuilderMode] = useState(false)

  const existingCodes = useMemo(
    () => rooms.map((r) => (r.code || "").toUpperCase()),
    [rooms]
  )

  // Filter rooms based on admin status
  const visibleRooms = useMemo(() => {
    const list = rooms.filter((r) => {
      if (!isAdmin && r.adminOnly) return false
      if (activeFloor !== "all" && r.floor && r.floor !== activeFloor) return false
      return true
    })

    // Strict deduplication by room id to prevent duplicate card rendering
    const seen = new Set<string>()
    return list.filter((r) => {
      if (seen.has(r.id)) return false
      seen.add(r.id)
      return true
    })
  }, [rooms, isAdmin, activeFloor])

  const selectedRoom = useMemo(() => {
    return visibleRooms.find((r) => r.id === selectedRoomId) || null
  }, [visibleRooms, selectedRoomId])

  // Get distinct floor list
  const floors = useMemo(() => {
    const list = Array.from(new Set(rooms.map((r) => r.floor || "Floor 1"))).sort()
    return ["all", ...list]
  }, [rooms])

  // Unplaced / unassigned devices tray
  const unplacedDevices = useMemo(() => {
    return devices.filter((d) => {
      if (!isAdmin && adminOnlyDeviceTypes.includes(d.type)) return false
      if (d.roomId) return false
      const q = searchQuery.toLowerCase().trim()
      if (!q) return true
      return (
        d.name.toLowerCase().includes(q) ||
        d.model.toLowerCase().includes(q) ||
        (deviceTypeLabels[d.type] || "").toLowerCase().includes(q)
      )
    })
  }, [devices, isAdmin, searchQuery])

  // Handle Drag & Drop to Room Block
  const handleDragStart = (e: React.DragEvent, deviceId: string) => {
    if (!isAdmin) return
    e.dataTransfer.setData("text/device-id", deviceId)
    e.dataTransfer.effectAllowed = "move"
    setDraggedDeviceId(deviceId)
  }

  const handleDragOver = (e: React.DragEvent, roomId: string | null) => {
    if (!isAdmin) return
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    if (dragHoverRoomId !== roomId) {
      setDragHoverRoomId(roomId)
    }
  }

  const handleDragLeave = () => {
    setDragHoverRoomId(null)
  }

  const handleDrop = async (e: React.DragEvent, roomId: string | null) => {
    if (!isAdmin) return
    e.preventDefault()
    const deviceId = e.dataTransfer.getData("text/device-id") || draggedDeviceId
    setDragHoverRoomId(null)
    setDraggedDeviceId(null)
    if (deviceId) {
      await assignDeviceToRoom(deviceId, roomId)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Top Header Bar */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-xs">
              <Map className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                  Office Format
                </h1>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  Interactive Floorplan
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Architectural blueprint layout. Drag devices to assign them to physical rooms and desks.
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setIsBuilderMode((prev) => !prev)}
                className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 ${
                  isBuilderMode
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-border/80 bg-card text-foreground hover:bg-secondary/70"
                }`}
              >
                <Grid className="size-4" />
                {isBuilderMode ? "Exit Builder Mode" : "Builder Mode"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowAddRoom(true)
                }}
                className="flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-95"
              >
                <Plus className="size-4" />
                Place New Room
              </button>
            </>
          )}
        </div>
      </header>

      {/* Control Ribbon: Floors + Info */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-secondary/60 p-1.5 backdrop-blur-md">
          {floors.map((fl) => (
            <button
              key={fl}
              onClick={() => {
                setActiveFloor(fl)
                setSelectedRoomId(null)
              }}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-medium capitalize transition-all ${
                activeFloor === fl
                  ? "bg-card text-foreground shadow-xs font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {fl === "all" ? "All Floors" : fl}
            </button>
          ))}
          {isAdmin && activeFloor !== "all" && (
            <button
              type="button"
              onClick={async () => {
                if (window.confirm(`Are you sure you want to delete "${activeFloor}" and all rooms located on it? Any assigned devices will be unlinked.`)) {
                  await deleteFloor(activeFloor)
                  setActiveFloor("all")
                  setSelectedRoomId(null)
                }
              }}
              className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/10 transition-colors ml-1"
              title={`Delete all rooms on ${activeFloor}`}
            >
              <Trash2 className="size-3.5" />
              <span>Delete {activeFloor}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="flex size-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>
            {isAdmin
              ? "Drag and drop any equipment card into a room to assign its physical location."
              : "Click any room block on the map to inspect installed equipment."}
          </span>
        </div>
      </div>

      {/* THE ARCHITECTURAL FLOORPLAN CONTAINER */}
      <div className="relative rounded-3xl border-2 border-border/80 bg-neutral-100/70 p-4 shadow-xl backdrop-blur-md dark:bg-neutral-900/60 sm:p-6">
        {/* Architectural subtle blueprint background grid */}
        <div
          className="absolute inset-0 rounded-3xl opacity-20 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle, currentColor 1px, transparent 1px)`,
            backgroundSize: "24px 24px",
          }}
        />

        {/* Top-down Sims-style Room Blocks Layout */}
        <div className="relative z-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visibleRooms.map((room) => {
            const style = roomTypeStyles[room.type] || roomTypeStyles.office
            const isHovered = dragHoverRoomId === room.id
            const isSelected = selectedRoomId === room.id
            const roomDevices = devices.filter((d) => {
              if (!isAdmin && adminOnlyDeviceTypes.includes(d.type)) return false
              return d.roomId === room.id
            })

            return (
              <div
                key={room.id}
                onDragOver={(e) => handleDragOver(e, room.id)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, room.id)}
                onClick={() => setSelectedRoomId(room.id)}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border-4 transition-all duration-300 cursor-pointer ${
                  style.wallBorder
                } ${style.floorPattern} ${
                  isHovered
                    ? "scale-[1.02] shadow-2xl ring-4 ring-primary/40 brightness-105"
                    : isSelected
                    ? "ring-2 ring-primary shadow-xl -translate-y-1"
                    : "shadow-md hover:shadow-lg hover:-translate-y-0.5"
                }`}
                style={{ minHeight: "260px" }}
              >
                {/* Architectural Wall Depth Header */}
                <div className="flex items-center justify-between border-b border-black/10 bg-black/5 px-4 py-2.5 backdrop-blur-sm dark:border-white/10 dark:bg-white/5">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{style.icon}</span>
                    <span className="font-mono text-xs font-bold text-foreground bg-white/70 dark:bg-black/50 px-2 py-0.5 rounded-md border border-border/60 shadow-2xs">
                      {room.code}
                    </span>
                    <h3 className="font-semibold text-foreground text-sm tracking-tight truncate max-w-[130px] sm:max-w-[170px]">
                      {room.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {room.adminOnly && (
                      <span className="flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                        <Lock className="size-2.5" />
                        Admin
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${style.accentColor}`}
                    >
                      {room.floor || "F1"}
                    </span>
                  </div>
                </div>

                {/* Simulated Floor Interior (Sims top-down view) */}
                <div className="flex-1 p-3.5 flex flex-col justify-between">
                  {/* Furniture Blueprint Schematic Tag */}
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground/80 mb-2">
                    <span className="truncate max-w-[200px]">{style.furnitureLabel}</span>
                    <span className="font-medium text-foreground bg-white/60 dark:bg-black/40 px-2 py-0.5 rounded-full border border-border/40 shadow-2xs">
                      {roomDevices.length} Device{roomDevices.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  {/* Device Placement Grid Slot */}
                  <div
                    className={`flex-1 rounded-xl border-2 border-dashed transition-all p-2.5 flex flex-col justify-center ${
                      roomDevices.length === 0
                        ? "border-muted-foreground/30 bg-black/[0.02] dark:bg-white/[0.02]"
                        : "border-border/60 bg-white/40 dark:bg-black/30"
                    }`}
                  >
                    {roomDevices.length === 0 ? (
                      <div className="flex flex-col items-center justify-center text-center text-xs text-muted-foreground/60 py-4">
                        <Move className="size-5 mb-1 opacity-40" />
                        <span className="text-[11px] font-medium">Room empty</span>
                        {isAdmin && (
                          <span className="text-[10px] text-primary/80 mt-0.5">
                            Drag equipment block here
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {roomDevices.map((device) => {
                          const Icon = deviceIcons[device.type] || deviceIcons.peripheral
                          return (
                            <div
                              key={device.id}
                              draggable={isAdmin}
                              onDragStart={(e) => handleDragStart(e, device.id)}
                              onClick={(e) => {
                                e.stopPropagation()
                                setSelectedDeviceForModal(device)
                              }}
                              className="group flex items-center gap-1.5 rounded-lg border border-border/80 bg-card/95 px-2 py-1 text-xs shadow-xs hover:border-primary/60 hover:bg-card active:scale-95 transition-all cursor-pointer backdrop-blur-md"
                              title={`${device.name} (${device.model}) - Click for details, or drag to reassign`}
                            >
                              <span className="flex size-4.5 items-center justify-center rounded bg-primary/10 text-primary">
                                <Icon className="size-3" />
                              </span>
                              <span className="font-medium text-foreground max-w-[110px] truncate text-[11px]">
                                {device.name}
                              </span>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    assignDeviceToRoom(device.id, null)
                                  }}
                                  className="text-muted-foreground hover:text-destructive transition-colors ml-0.5"
                                  title="Remove from room"
                                >
                                  <X className="size-3" />
                                </button>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Room Blueprint Footer Controls */}
                <div className="flex items-center justify-between border-t border-black/10 bg-black/5 px-4 py-2 text-[11px] text-muted-foreground dark:border-white/10 dark:bg-white/5">
                  <span className="truncate">{room.description || style.label}</span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        if (window.confirm(`Delete room "${room.name}" (${room.code})? Any assigned devices will be unassigned.`)) {
                          deleteRoom(room.id)
                          if (selectedRoomId === room.id) setSelectedRoomId(null)
                        }
                      }}
                      className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-destructive transition-colors ml-2"
                      title="Demolish room block"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* LOWER TRAY: STAGING INVENTORY & ROOM DETAILS */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Unassigned Equipment Staging Tray (Sims inventory palette) */}
        <div
          onDragOver={(e) => handleDragOver(e, null)}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDrop(e, null)}
          className={`mac-shadow rounded-3xl border border-border/80 bg-card p-5 transition-all lg:col-span-2 ${
            dragHoverRoomId === null && draggedDeviceId
              ? "ring-2 ring-primary border-primary bg-primary/[0.04]"
              : ""
          }`}
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center border-b border-border/60 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Package className="size-4 text-primary" />
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  Staging Depot & Unassigned Hardware
                </h2>
                <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                  {unplacedDevices.length}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Drag any of these hardware blocks directly onto the office rooms above to place them down.
              </p>
            </div>

            <div className="w-full sm:w-64">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search equipment…"
                className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>

          {/* Draggable Equipment Blocks */}
          <div className="mt-4 flex flex-wrap gap-2.5 max-h-56 overflow-y-auto pr-1">
            {unplacedDevices.map((device) => {
              const Icon = deviceIcons[device.type] || deviceIcons.peripheral
              return (
                <div
                  key={device.id}
                  draggable={isAdmin}
                  onDragStart={(e) => handleDragStart(e, device.id)}
                  onClick={() => setSelectedDeviceForModal(device)}
                  className="group flex cursor-grab items-center gap-2.5 rounded-2xl border border-border/80 bg-secondary/60 px-3 py-2 text-xs transition-all hover:border-primary/50 hover:bg-secondary/90 active:cursor-grabbing active:scale-95 shadow-2xs"
                  title="Drag onto any room block above"
                >
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-card text-primary shadow-xs">
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground truncate max-w-36">{device.name}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{device.model}</p>
                  </div>
                  <span className="rounded-md bg-card px-1.5 py-0.5 text-[9px] font-mono text-muted-foreground border border-border/50">
                    {deviceTypeLabels[device.type] || device.type}
                  </span>
                </div>
              )
            })}

            {unplacedDevices.length === 0 && (
              <div className="w-full py-8 text-center text-xs text-muted-foreground">
                All inventory items are currently assigned to rooms on the map!
              </div>
            )}
          </div>
        </div>

        {/* Selected Room Inspector Panel */}
        <div className="mac-shadow rounded-3xl border border-border/80 bg-card p-5 lg:col-span-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="text-base font-semibold tracking-tight text-foreground">
                Room Inspector
              </h3>
              {selectedRoom && (
                <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                  {selectedRoom.code}
                </span>
              )}
            </div>

            {selectedRoom ? (
              <div className="mt-3 flex flex-col gap-2.5 text-xs">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Room Name</p>
                  <p className="text-sm font-semibold text-foreground">{selectedRoom.name}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground">Floor</p>
                    <p className="font-medium text-foreground">{selectedRoom.floor || "Floor 1"}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground">Capacity</p>
                    <p className="font-medium text-foreground">{selectedRoom.capacity || "N/A"} people</p>
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Description</p>
                  <p className="text-muted-foreground leading-relaxed">
                    {selectedRoom.description || "No specific instructions provided."}
                  </p>
                </div>

                <div className="mt-2 border-t border-border/50 pt-2">
                  <p className="text-[11px] font-semibold text-foreground mb-1.5">
                    Hardware In This Room:
                  </p>
                  <div className="flex flex-col gap-1 max-h-32 overflow-y-auto">
                    {devices
                      .filter((d) => d.roomId === selectedRoom.id)
                      .map((d) => (
                        <div
                          key={d.id}
                          onClick={() => setSelectedDeviceForModal(d)}
                          className="flex items-center justify-between rounded-lg bg-secondary/60 px-2 py-1 text-[11px] hover:bg-secondary cursor-pointer"
                        >
                          <span className="font-medium truncate">{d.name}</span>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {d.serialNumber}
                          </span>
                        </div>
                      ))}
                    {devices.filter((d) => d.roomId === selectedRoom.id).length === 0 && (
                      <p className="text-[11px] text-muted-foreground italic">No devices currently in this room.</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-muted-foreground">
                <Info className="size-6 mx-auto mb-2 opacity-50" />
                Click on any room block on the map above to inspect its details, capacity, and equipment.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Place New Room Modal (Sims Construction Dialog) */}
      <AddRoomModal
        isOpen={showAddRoom}
        onClose={() => setShowAddRoom(false)}
        existingCodes={existingCodes}
        onCreateRoom={createRoom}
      />
    </div>
  )
}
