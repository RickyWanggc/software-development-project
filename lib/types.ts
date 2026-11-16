export type Role = "admin" | "user"

export type DeviceStatus = "available" | "assigned" | "maintenance" | "retired"

export type DeviceType =
  | "laptop"
  | "desktop"
  | "minipc"
  | "monitor"
  | "tv"
  | "mouse"
  | "keyboard"
  | "accessory"
  | "docking-station"
  | "charger"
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
  roomId?: string // Maps to Office Format room / zone
  notes: string
}

export type RoomType =
  | "conference"
  | "office"
  | "server-room"
  | "hot-desk"
  | "breakout"
  | "reception"
  | "storage"

export interface OfficeRoom {
  id: string
  name: string
  code: string // e.g. "CONF-A", "SRV-01", "DESK-12"
  type: RoomType
  floor?: string
  capacity?: number
  color?: string // Apple aesthetic accent tint
  description?: string
  adminOnly?: boolean
  x?: number // grid col start (1-12)
  y?: number // grid row start (1-8)
  w?: number // grid col span (1-6)
  h?: number // grid row span (1-4)
  createdAt?: string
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

export interface AssignedDeviceInfo {
  id: string
  name: string
  type: DeviceType
  serialNumber: string
  assetTag?: string
  model: string
  status: DeviceStatus
  purchaseDate?: string
  warrantyExpirationDate?: string
  location?: string
  assignedAt?: string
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
  assignedDevices?: AssignedDeviceInfo[]
  assignedDeviceIds?: string[]
  deviceCount?: number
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

export interface TicketMessage {
  id: string
  senderId: string
  senderName: string
  senderRole: Role
  content: string
  createdAt: string
  read?: boolean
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
  approvedDeviceId?: string
  approvedAt?: string
  approvedBy?: string
  messages?: TicketMessage[]
  replyCount?: number
  lastReplyAt?: string
  lastReplyBy?: string
  lastReplyRole?: Role
  lastReplyPreview?: string
  updatedAt?: string
  userLastReadAt?: string
  adminLastReadAt?: string
}

export interface Notification {
  id: string
  role?: Role | "all"
  targetUserId?: string
  ticketId?: string
  deviceId?: string
  title: string
  message: string
  type?: string
  createdAt: string
  read: boolean
}

export interface SpendingRecord {
  year: string
  monthlySpending: number[]
  annualBudget: number
  updatedAt?: string
}

export type ActivityActionType =
  | "DEVICE_CREATED"
  | "DEVICE_UPDATED"
  | "DEVICE_DELETED"
  | "DEVICE_ASSIGNED"
  | "DEVICE_UNASSIGNED"
  | "DEVICE_STATUS_CHANGED"
  | "USER_CREATED"
  | "USER_UPDATED"
  | "USER_ROLE_CHANGED"
  | "ACCOUNT_DISABLED"
  | "ACCOUNT_ENABLED"
  | "LOGIN"
  | "LOGOUT"
  | "AI_SEARCH"
  | "TICKET_CREATED"
  | "TICKET_STATUS_CHANGED"
  | string

export interface ActivityLog {
  id: string
  actionType: ActivityActionType
  entityType: "device" | "user" | "auth" | "ai_search" | string
  entityId: string
  entityName?: string
  userId: string
  userName: string
  userEmail: string
  timestamp: string // ISO string or human string
  details: {
    previousValues?: Record<string, any>
    newValues?: Record<string, any>
    query?: string
    resultCount?: number
    summary?: string
    [key: string]: any
  }
}
