import {
  Laptop,
  Monitor,
  Smartphone,
  Tablet,
  Mouse,
  Keyboard,
  Server,
  Network,
  HardDrive,
  Tv,
  Cpu,
  Zap,
  Cable,
  Package,
  type LucideIcon,
} from "lucide-react"
import type { DeviceStatus, DeviceType } from "./types"

export const deviceIcons: Record<DeviceType, LucideIcon> = {
  laptop: Laptop,
  desktop: HardDrive,
  minipc: Cpu,
  monitor: Monitor,
  tv: Tv,
  mouse: Mouse,
  keyboard: Keyboard,
  accessory: Package,
  "docking-station": Cable,
  charger: Zap,
  phone: Smartphone,
  tablet: Tablet,
  peripheral: Mouse,
  server: Server,
  network: Network,
}

export const statusMeta: Record<
  DeviceStatus,
  { label: string; dot: string; chip: string }
> = {
  available: {
    label: "Available",
    dot: "bg-emerald-500",
    chip: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  },
  assigned: {
    label: "Assigned",
    dot: "bg-primary",
    chip: "bg-primary/12 text-primary",
  },
  maintenance: {
    label: "Maintenance",
    dot: "bg-amber-500",
    chip: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
  },
  retired: {
    label: "Retired",
    dot: "bg-muted-foreground",
    chip: "bg-muted-foreground/15 text-muted-foreground",
  },
}

export const deviceTypeLabels: Record<DeviceType, string> = {
  laptop: "Laptop",
  desktop: "Desktop",
  minipc: "Mini PC",
  monitor: "Monitor",
  tv: "TV / Display",
  mouse: "Mouse",
  keyboard: "Keyboard",
  accessory: "Accessory",
  "docking-station": "Docking Station",
  charger: "Charger",
  phone: "Phone",
  tablet: "Tablet",
  peripheral: "Peripheral",
  server: "Server (Admin Only)",
  network: "Network / Router / Switch (Admin Only)",
}

/**
 * Restricted device types containing sensitive/private infrastructure info (e.g. servers, routers, switches)
 * These should ONLY be visible to and manageable by administrators.
 */
export const adminOnlyDeviceTypes: DeviceType[] = ["server", "network"]

export function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}
