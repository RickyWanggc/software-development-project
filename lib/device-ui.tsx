import {
  Laptop,
  Monitor,
  Smartphone,
  Tablet,
  Mouse,
  Server,
  Network,
  HardDrive,
  type LucideIcon,
} from "lucide-react"
import type { DeviceStatus, DeviceType } from "./types"

export const deviceIcons: Record<DeviceType, LucideIcon> = {
  laptop: Laptop,
  desktop: HardDrive,
  monitor: Monitor,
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
  monitor: "Monitor",
  phone: "Phone",
  tablet: "Tablet",
  peripheral: "Peripheral",
  server: "Server",
  network: "Network",
}

export function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}
