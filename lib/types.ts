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
  assetTag?: string
  manufacturer?: string
  status: DeviceStatus
  assignedTo: string | null // user id
  model: string
  purchaseDate: string
  warrantyExpirationDate?: string
  location?: string
  notes: string
}

export interface AssignmentEvent {
  id: string
  deviceId: string
  deviceName: string
  userId: string
  userName: string
  action: "assigned" | "unassigned"
  performedBy: string
  createdAt: string
}

export interface User {
  id: string
  name: string
  username: string
  password: string
  role: Role
  status?: "active" | "inactive"
  email: string
  department: string
  title: string
  location: string
}

export type TicketStatus = "open" | "approved" | "denied"

export type TicketSeverity = "low" | "medium" | "high" | "critical"
export type TicketPriority = "low" | "medium" | "high" | "urgent"

export interface TicketAttachment {
  id: string
  name: string
  size: number
  type: string
  dataUrl: string
}

export interface Ticket {
  id: string
  userId: string
  deviceId: string
  deviceRequested: string
  reason: string
  severity: TicketSeverity
  priority: TicketPriority
  attachments?: TicketAttachment[]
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
