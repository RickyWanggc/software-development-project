export type Role = "admin" | "user"

export type DeviceStatus = "available" | "assigned" | "maintenance" | "retired"

export type DeviceType =
  | "laptop"
  | "desktop"
  | "monitor"
  | "phone"
  | "tablet"
  | "peripheral"
  | "server"
  | "network"

export interface Device {
  id: string
  name: string
  type: DeviceType
  serialNumber: string
  status: DeviceStatus
  assignedTo: string | null // user id
  model: string
  purchaseDate: string
  notes: string
}

export interface User {
  id: string
  name: string
  username: string
  password: string
  role: Role
  email: string
  department: string
  title: string
  location: string
}

export type TicketStatus = "open" | "approved" | "denied"

export interface Ticket {
  id: string
  userId: string
  deviceRequested: string
  reason: string
  productUrl?: string
  productSource?: "ai-finder" | "inventory"
  status: TicketStatus
  createdAt: string
}

export interface Notification {
  id: string
  role: Role
  title: string
  message: string
  createdAt: string
  read: boolean
}
