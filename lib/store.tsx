"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { initialDevices, initialTickets, initialUsers } from "./data"
import type { AssignmentEvent, Device, Notification, Ticket, TicketAttachment, TicketPriority, TicketSeverity, TicketStatus, User } from "./types"

interface StoreValue {
  currentUser: User | null
  users: User[]
  devices: Device[]
  tickets: Ticket[]
  notifications: Notification[]
  theme: "light" | "dark"
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void
  toggleTheme: () => void
  login: (username: string, password: string) => boolean
  logout: () => void
  updateDevice: (device: Device) => void
  updateUser: (user: User) => void
  createUser: (user: Omit<User, "id">) => boolean
  resetPassword: (username: string, email: string) => boolean
  addDevice: (device: Device) => boolean
  assignDevice: (deviceId: string, userId: string) => void
  unassignDevice: (deviceId: string) => void
  assignmentEvents: AssignmentEvent[]
  addTicket: (deviceId: string, deviceRequested: string, reason: string, severity: TicketSeverity, priority: TicketPriority, attachments?: TicketAttachment[], productUrl?: string, productSource?: Ticket["productSource"]) => void
  setTicketStatus: (ticketId: string, status: TicketStatus) => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [users, setUsers] = useState<User[]>(initialUsers)
  const [devices, setDevices] = useState<Device[]>(initialDevices)
  const [tickets, setTickets] = useState<Ticket[]>(initialTickets)
  const [assignmentEvents, setAssignmentEvents] = useState<AssignmentEvent[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([
    { id: "n-1", role: "admin", title: "New ticket submitted", message: "Studio Display requested by Priya Nair.", createdAt: "Today, 9:42 AM", read: false },
    { id: "n-2", role: "admin", title: "Device assigned", message: "MacBook Pro 16\" assigned to Jordan Lee.", createdAt: "Yesterday", read: true },
    { id: "n-3", role: "user", title: "Request approved", message: "Your MacBook Air request was approved.", createdAt: "Today, 8:15 AM", read: false },
    { id: "n-4", role: "user", title: "Device assigned", message: "A device has been assigned to your account.", createdAt: "Aug 28", read: true },
  ])
  const [theme, setTheme] = useState<"light" | "dark">("light")

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((notification) => notification.id === id ? { ...notification, read: true } : notification))
  }, [])
  const markAllNotificationsRead = useCallback(() => setNotifications((prev) => prev.map((notification) => ({ ...notification, read: true }))), [])

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove("light", "dark")
    root.classList.add(theme)
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === "light" ? "dark" : "light"))
  }, [])

  const login = useCallback(
    (username: string, password: string) => {
      const match = users.find(
        (u) => u.status !== "inactive" && u.username.toLowerCase() === username.trim().toLowerCase() && u.password === password,
      )
      if (match) {
        setCurrentUser(match)
        return true
      }
      return false
    },
    [users],
  )

  const logout = useCallback(() => setCurrentUser(null), [])

  const createUser = useCallback((user: Omit<User, "id">) => {
    if (currentUser?.role !== "admin") return false
    if (users.some((item) => item.username.toLowerCase() === user.username.trim().toLowerCase() || item.email.toLowerCase() === user.email.trim().toLowerCase())) return false
    setUsers((prev) => [...prev, { ...user, id: `u-${Date.now()}`, status: user.status ?? "active" }])
    return true
  }, [currentUser, users])

  const resetPassword = useCallback((username: string, email: string) => {
    const match = users.find((user) => user.username.toLowerCase() === username.trim().toLowerCase() && user.email.toLowerCase() === email.trim().toLowerCase())
    if (!match) return false
    setUsers((prev) => prev.map((user) => user.id === match.id ? { ...user, password: "welcome123" } : user))
    return true
  }, [users])

  const addDevice = useCallback((device: Device) => {
    if (currentUser?.role !== "admin") return false
    if (devices.some((item) => item.serialNumber === device.serialNumber || (device.assetTag && item.assetTag === device.assetTag))) return false
    setDevices((prev) => [{ ...device, status: device.status || "available", assignedTo: null }, ...prev])
    return true
  }, [currentUser, devices])

  const updateDevice = useCallback((device: Device) => {
    setDevices((prev) => prev.map((d) => (d.id === device.id ? device : d)))
  }, [])

  const updateUser = useCallback((user: User) => {
    setUsers((prev) => prev.map((u) => (u.id === user.id ? user : u)))
    setCurrentUser((current) => current?.id === user.id ? user : current)
  }, [])

  const assignDevice = useCallback((deviceId: string, userId: string) => {
    setDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId ? { ...d, assignedTo: userId, status: "assigned" } : d,
      ),
    )
  }, [])

  const unassignDevice = useCallback((deviceId: string) => {
    const device = devices.find((item) => item.id === deviceId)
    if (!device || currentUser?.role !== "admin") return
    const affectedUser = device.assignedTo ? users.find((user) => user.id === device.assignedTo) : null
    setDevices((prev) => prev.map((item) => item.id === deviceId ? { ...item, assignedTo: null, status: "available" } : item))
    setAssignmentEvents((prev) => [{ id: `assignment-${Date.now()}`, deviceId, deviceName: device.name, userId: affectedUser?.id ?? "", userName: affectedUser?.name ?? "", action: "unassigned", performedBy: currentUser.name, createdAt: new Date().toISOString() }, ...prev])
    if (affectedUser) setNotifications((prev) => [{ id: `notification-${Date.now()}`, role: "user", title: "Device unassigned", message: `${device.name} is now available in inventory.`, createdAt: "Just now", read: false }, ...prev])
  }, [currentUser, devices, users])

  const addTicket = useCallback(
    (deviceId: string, deviceRequested: string, reason: string, severity: TicketSeverity, priority: TicketPriority, attachments?: TicketAttachment[], productUrl?: string, productSource?: Ticket["productSource"]) => {
      if (!currentUser) return
      setTickets((prev) => [
        {
          id: `t-${Date.now()}`,
          userId: currentUser.id,
          deviceId,
          deviceRequested,
          reason,
          severity,
          priority,
          ...(attachments?.length ? { attachments } : {}),
          ...(productUrl ? { productUrl } : {}),
          ...(productSource ? { productSource } : {}),
          status: "open",
          createdAt: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ])
    },
    [currentUser],
  )

  const setTicketStatus = useCallback((ticketId: string, status: TicketStatus) => {
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, status } : t)))
  }, [])

  const value = useMemo<StoreValue>(
    () => ({
      currentUser,
      users,
      devices,
      tickets,
      notifications,
      theme,
      markNotificationRead,
      markAllNotificationsRead,
      toggleTheme,
      login,
      logout,
      updateDevice,
      updateUser,
      createUser,
      resetPassword,
      addDevice,
      assignDevice,
      unassignDevice,
      assignmentEvents,
      addTicket,
      setTicketStatus,
    }),
    [
      currentUser,
      users,
      devices,
      tickets,
      notifications,
      theme,
      markNotificationRead,
      markAllNotificationsRead,
      toggleTheme,
      login,
      logout,
      updateDevice,
      updateUser,
      createUser,
      resetPassword,
      addDevice,
      assignDevice,
      unassignDevice,
      assignmentEvents,
      addTicket,
      setTicketStatus,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error("useStore must be used within StoreProvider")
  return ctx
}
