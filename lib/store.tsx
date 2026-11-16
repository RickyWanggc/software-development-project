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
import { initialActivityLogs, initialDevices, initialRooms, initialSpending, initialTickets, initialUsers } from "./data"
import type {
  ActivityActionType,
  ActivityLog,
  AssignedDeviceInfo,
  AssignmentEvent,
  Device,
  DeviceStatus,
  DeviceType,
  Notification,
  OfficeRoom,
  Role,
  SpendingRecord,
  Ticket,
  TicketAttachment,
  TicketMessage,
  TicketPriority,
  TicketSeverity,
  TicketStatus,
  User,
} from "./types"
import { auth, db, firebaseConfig } from "./firebase"
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  getAuth,
} from "firebase/auth"
import { initializeApp, getApps } from "firebase/app"
import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  collection,
  onSnapshot,
  addDoc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore"

interface StoreValue {
  currentUser: User | null
  users: User[]
  devices: Device[]
  rooms: OfficeRoom[]
  tickets: Ticket[]
  spendingRecords: SpendingRecord[]
  notifications: Notification[]
  activityLogs: ActivityLog[]
  theme: "light" | "dark"
  markNotificationRead: (id: string) => Promise<void>
  markAllNotificationsRead: () => Promise<void>
  toggleTheme: () => void
  login: (username: string, password: string) => Promise<boolean>
  logout: () => Promise<void>
  updateDevice: (device: Device) => Promise<boolean>
  deleteDevice: (deviceId: string) => Promise<boolean>
  updateUser: (user: User) => Promise<boolean>
  createUser: (user: Omit<User, "id">) => Promise<boolean>
  resetPassword: (username: string, email: string) => boolean
  addDevice: (device: Device) => Promise<boolean>
  assignDevice: (deviceId: string, userId: string) => Promise<void>
  unassignDevice: (deviceId: string) => Promise<void>
  assignmentEvents: AssignmentEvent[]
  assignDeviceToRoom: (deviceId: string, roomId: string | null) => Promise<void>
  createRoom: (room: Omit<OfficeRoom, "id">) => Promise<boolean>
  updateRoom: (room: OfficeRoom) => Promise<boolean>
  deleteRoom: (roomId: string) => Promise<boolean>
  deleteFloor: (floor: string) => Promise<boolean>
  addTicket: (
    deviceId: string,
    deviceRequested: string,
    reason: string,
    severity: TicketSeverity,
    priority: TicketPriority,
    attachments?: TicketAttachment[],
    productUrl?: string,
    productSource?: Ticket["productSource"]
  ) => Promise<void>
  setTicketStatus: (ticketId: string, status: TicketStatus) => Promise<void>
  replyToTicket: (ticketId: string, content: string) => Promise<void>
  markTicketMessagesAsRead: (ticketId: string) => Promise<void>
  updateSpending: (year: string, monthlySpending: number[], annualBudget?: number) => Promise<void>
  logActivity: (
    log: Omit<ActivityLog, "id" | "timestamp" | "userId" | "userName" | "userEmail"> & {
      userId?: string
      userName?: string
      userEmail?: string
      timestamp?: string
    }
  ) => Promise<void>
  logAiSearch: (query: string, resultCount: number) => Promise<void>
  addNotification: (notif: {
    title: string
    message: string
    type?: string
    role?: Role | "all"
    targetUserId?: string
    ticketId?: string
  }) => Promise<void>
  syncAllToFirestore: () => Promise<{ success: boolean; message: string }>
  selectedDeviceForModal: Device | null
  setSelectedDeviceForModal: (device: Device | null) => void
  selectedUserForModal: User | null
  setSelectedUserForModal: (user: User | null) => void
  selectedTicketForChat: Ticket | null
  setSelectedTicketForChat: (ticket: Ticket | null) => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function inferDeviceType(name: string, description?: string): DeviceType {
  const text = `${name} ${description || ""}`.toLowerCase()
  if (text.includes("macbook") || text.includes("laptop") || text.includes("thinkpad") || text.includes("notebook") || text.includes("chromebook")) {
    return "laptop"
  }
  if (text.includes("monitor") || text.includes("display") || text.includes("ultrasharp") || text.includes("screen")) {
    return "monitor"
  }
  if (text.includes("keyboard") || text.includes("mx keys") || text.includes("keychron")) {
    return "keyboard"
  }
  if (text.includes("mouse") || text.includes("trackpad") || text.includes("mx master")) {
    return "mouse"
  }
  if (text.includes("iphone") || text.includes("pixel") || text.includes("galaxy") || text.includes("phone")) {
    return "phone"
  }
  if (text.includes("ipad") || text.includes("tablet")) {
    return "tablet"
  }
  if (text.includes("desktop") || text.includes("mac mini") || text.includes("optiplex") || text.includes("workstation") || text.includes("tower")) {
    return "desktop"
  }
  if (text.includes("server") || text.includes("poweredge") || text.includes("rack")) {
    return "server"
  }
  if (text.includes("switch") || text.includes("router") || text.includes("firewall") || text.includes("catalyst") || text.includes("network")) {
    return "network"
  }
  if (text.includes("dock") || text.includes("hub") || text.includes("caldigit") || text.includes("thunderbolt")) {
    return "docking-station"
  }
  if (text.includes("charger") || text.includes("magsafe") || text.includes("power adapter")) {
    return "charger"
  }
  if (text.includes("tv") || text.includes("television")) {
    return "tv"
  }
  if (text.includes("headset") || text.includes("headphones") || text.includes("airpods") || text.includes("webcam") || text.includes("camera") || text.includes("mic")) {
    return "peripheral"
  }
  return "accessory"
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [users, setUsers] = useState<User[]>(initialUsers)
  const [devices, setDevices] = useState<Device[]>(initialDevices)
  const [rooms, setRooms] = useState<OfficeRoom[]>(initialRooms)
  const [tickets, setTickets] = useState<Ticket[]>(initialTickets)
  const [spendingRecords, setSpendingRecords] = useState<SpendingRecord[]>(initialSpending)
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(initialActivityLogs)
  const [assignmentEvents, setAssignmentEvents] = useState<AssignmentEvent[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: "n-chat-1",
      role: "admin",
      title: "New Reply from Jordan Lee",
      message: 'Jordan Lee: "Hi Alex, wondering if there are any UltraSharp 27-inch monitors available for design work?"',
      createdAt: "Today, 10:15 AM",
      type: "ticket_reply",
      ticketId: "t-4",
      read: false,
    },
    {
      id: "n-chat-2",
      role: "admin",
      title: "New Reply from Marcus Chen",
      message: 'Marcus Chen: "Hi Alex, following up on this request. Is there an iPhone 15 Pro available before my client trips next week?"',
      createdAt: "Yesterday, 2:30 PM",
      type: "ticket_reply",
      ticketId: "t-2",
      read: false,
    },
    {
      id: "n-1",
      role: "admin",
      title: "New ticket submitted",
      message: "Studio Display requested by Priya Nair.",
      createdAt: "Today, 9:42 AM",
      type: "ticket_created",
      ticketId: "t-1",
      read: false,
    },
    {
      id: "n-2",
      role: "admin",
      title: "Device assigned",
      message: 'MacBook Pro 16" assigned to Jordan Lee.',
      createdAt: "Yesterday",
      type: "device_assigned",
      read: true,
    },
    {
      id: "n-3",
      role: "user",
      title: "Request approved",
      message: "Your MacBook Pro request was approved.",
      createdAt: "Today, 8:15 AM",
      type: "ticket_approved",
      ticketId: "t-3",
      read: false,
    },
    {
      id: "n-4",
      role: "user",
      title: "Device assigned",
      message: "A device has been assigned to your account.",
      createdAt: "Aug 28",
      type: "device_assigned",
      read: true,
    },
  ])
  const [theme, setTheme] = useState<"light" | "dark">("light")
  const [selectedDeviceForModal, setSelectedDeviceForModal] = useState<Device | null>(null)
  const [selectedUserForModal, setSelectedUserForModal] = useState<User | null>(null)
  const [selectedTicketForChat, setSelectedTicketForChat] = useState<Ticket | null>(null)

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove("light", "dark")
    root.classList.add(theme)
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === "light" ? "dark" : "light"))
  }, [])

  // -------------------------------------------------------------
  // Activity Logging Helper
  // -------------------------------------------------------------
  const logActivity = useCallback(
    async (
      log: Omit<ActivityLog, "id" | "timestamp" | "userId" | "userName" | "userEmail"> & {
        userId?: string
        userName?: string
        userEmail?: string
        timestamp?: string
      }
    ): Promise<void> => {
      const actUserId = log.userId || currentUser?.id || "system"
      const actUserName = log.userName || currentUser?.name || "System"
      const actUserEmail = log.userEmail || currentUser?.email || "system@inventory.app"
      const nowIso = log.timestamp || new Date().toISOString()

      const newLogItem: ActivityLog = {
        id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        actionType: log.actionType,
        entityType: log.entityType,
        entityId: log.entityId,
        entityName: log.entityName || "",
        userId: actUserId,
        userName: actUserName,
        userEmail: actUserEmail,
        timestamp: nowIso,
        details: log.details || {},
      }

      // Optimistic local state update
      setActivityLogs((prev) => [newLogItem, ...prev.filter((item) => item.id !== newLogItem.id)])

      // Firestore persistence in 'activityLogs' collection
      try {
        await addDoc(collection(db, "activityLogs"), {
          actionType: log.actionType,
          entityType: log.entityType,
          entityId: log.entityId,
          entityName: log.entityName || "",
          userId: actUserId,
          userName: actUserName,
          userEmail: actUserEmail,
          timestamp: serverTimestamp(),
          timestampIso: nowIso,
          details: log.details || {},
        })
      } catch (err) {
        console.warn("Firestore activityLogs addDoc note:", err)
      }
    },
    [currentUser]
  )

  // -------------------------------------------------------------
  // Notification Creation Helper
  // -------------------------------------------------------------
  const addNotification = useCallback(
    async (notif: {
      title: string
      message: string
      type?: string
      role?: Role | "all"
      targetUserId?: string
      ticketId?: string
      deviceId?: string
    }): Promise<void> => {
      const newNotifItem: Notification = {
        id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        title: notif.title,
        message: notif.message,
        type: notif.type || "info",
        read: false,
        role: notif.role || "all",
        targetUserId: notif.targetUserId,
        ticketId: notif.ticketId,
        deviceId: notif.deviceId,
        createdAt: "Just now",
      }

      setNotifications((prev) => [newNotifItem, ...prev])

      try {
        await addDoc(collection(db, "notifications"), {
          title: notif.title,
          message: notif.message,
          type: notif.type || "info",
          read: false,
          role: notif.role || "all",
          targetUserId: notif.targetUserId || null,
          ticketId: notif.ticketId || null,
          deviceId: notif.deviceId || null,
          createdAt:
            new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) +
            " · " +
            new Date().toLocaleDateString(),
          timestamp: serverTimestamp(),
        })
      } catch (err) {
        console.warn("Firestore notifications addDoc note:", err)
      }
    },
    []
  )

  const markNotificationRead = useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((notification) =>
        notification.id === id ? { ...notification, read: true } : notification
      )
    )
    try {
      await setDoc(doc(db, "notifications", id), { read: true }, { merge: true })
    } catch {
      // ignore
    }
  }, [])

  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((notification) => ({ ...notification, read: true })))
    try {
      const unread = notifications.filter((n) => !n.read)
      await Promise.all(
        unread.map((n) => setDoc(doc(db, "notifications", n.id), { read: true }, { merge: true }))
      )
    } catch (err) {
      console.warn("Firestore markAllNotificationsRead note:", err)
    }
  }, [notifications])

  // -------------------------------------------------------------
  // AI Search Logger
  // -------------------------------------------------------------
  const logAiSearch = useCallback(
    async (query: string, resultCount: number): Promise<void> => {
      await logActivity({
        actionType: "AI_SEARCH",
        entityType: "ai_search",
        entityId: `search-${Date.now()}`,
        entityName: "AI Product Finder",
        details: {
          query,
          resultCount,
          summary: `${currentUser?.name || "User"} searched: "${query}" (${resultCount} result${resultCount === 1 ? "" : "s"})`,
        },
      })
    },
    [currentUser, logActivity]
  )

  // -------------------------------------------------------------
  // Listen to Firebase Auth state changes
  // -------------------------------------------------------------
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const userDoc = await getDoc(doc(db, "users", fbUser.uid))
          let userData = userDoc.exists() ? userDoc.data() : null

          if (!userData) {
            const isAdmin = fbUser.email?.toLowerCase() === "rwang1@ggc.edu"
            userData = {
              name: fbUser.displayName || (isAdmin ? "Ricky Wang" : fbUser.email?.split("@")[0] || "User"),
              email: fbUser.email || "",
              role: isAdmin ? "admin" : "user",
              department: isAdmin ? "IT" : "General",
              title: isAdmin ? "IT Administrator" : "Staff",
              location: "Main Office",
              status: "active",
            }
            try {
              await setDoc(doc(db, "users", fbUser.uid), userData)
            } catch (e) {
              console.warn("Initial Firestore write note:", e)
            }
          }

          const rawRole = userData.role || userData.Role || "user"
          const role = (String(rawRole).toLowerCase() === "admin" ? "admin" : "user") as Role

          const mappedUser: User = {
            id: fbUser.uid,
            name: userData.name || fbUser.displayName || fbUser.email?.split("@")[0] || "User",
            username: userData.username || fbUser.email?.split("@")[0] || "user",
            password: "",
            email: fbUser.email || userData.email || "",
            role,
            status: userData.status || "active",
            department: userData.department || "IT",
            title: userData.title || (role === "admin" ? "IT Administrator" : "Staff"),
            location: userData.location || "Main Office",
            assignedDevices: userData.assignedDevices || [],
            assignedDeviceIds: userData.assignedDeviceIds || [],
            deviceCount: typeof userData.deviceCount === "number" ? userData.deviceCount : (userData.assignedDevices?.length || 0),
          }
          setCurrentUser(mappedUser)
        } catch (err) {
          console.error("Error loading user profile:", err)
        }
      } else {
        setCurrentUser((curr) => (curr && !curr.id.startsWith("u-") ? null : curr))
      }
    })

    return () => unsubscribe()
  }, [])

  // -------------------------------------------------------------
  // Firestore User-Device Synchronization
  // -------------------------------------------------------------
  const syncUserDevicesInFirestore = useCallback(
    async (targetUserId: string, allDevices: Device[]): Promise<void> => {
      if (!targetUserId || targetUserId === "unassigned") return

      const userDevices = allDevices.filter((d) => d.assignedTo === targetUserId)
      const assignedDevicesData: AssignedDeviceInfo[] = userDevices.map((d) => ({
        id: d.id,
        name: d.name,
        type: d.type,
        serialNumber: d.serialNumber,
        assetTag: d.assetTag || "",
        model: d.model,
        status: d.status,
        purchaseDate: d.purchaseDate || "",
        warrantyExpirationDate: d.warrantyExpirationDate || "",
        location: d.location || "",
        assignedAt: new Date().toISOString(),
      }))

      const defaultUser = initialUsers.find((u) => u.id === targetUserId)

      const payload: Record<string, any> = {
        id: targetUserId,
        assignedDevices: assignedDevicesData,
        assignedDeviceIds: userDevices.map((d) => d.id),
        deviceCount: userDevices.length,
        updatedAt: new Date().toISOString(),
      }

      if (defaultUser) {
        payload.name = defaultUser.name
        payload.username = defaultUser.username
        payload.email = defaultUser.email
        payload.role = defaultUser.role
        payload.department = defaultUser.department || "General"
        payload.title = defaultUser.title || (defaultUser.role === "admin" ? "IT Administrator" : "Staff")
        payload.location = defaultUser.location || "Main Office"
        payload.status = defaultUser.status || "active"
      }

      // 1. Update the user document in canonical Firestore "users"
      try {
        await setDoc(doc(db, "users", targetUserId), payload, { merge: true })
      } catch (err) {
        console.warn(`Firestore users doc update error for ${targetUserId}:`, err)
      }

      // 2. Maintain subcollection users/{userId}/devices
      try {
        for (const dev of assignedDevicesData) {
          await setDoc(doc(db, "users", targetUserId, "devices", dev.id), dev, { merge: true })
        }
      } catch (err) {
        console.warn("Subcollection sync note:", err)
      }

      // 3. Update in-memory user state
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id === targetUserId) {
            return {
              ...u,
              assignedDevices: assignedDevicesData,
              assignedDeviceIds: userDevices.map((d) => d.id),
              deviceCount: userDevices.length,
            }
          }
          return u
        })
      )
    },
    []
  )

  const removeDeviceFromUserSubcollection = useCallback(
    async (userId: string, deviceId: string): Promise<void> => {
      if (!userId || userId === "unassigned" || !deviceId) return
      try {
        await deleteDoc(doc(db, "users", userId, "devices", deviceId))
      } catch {
        // ignore
      }
    },
    []
  )

  // -------------------------------------------------------------
  // Real-time Firestore Sync: Users & users collections
  // -------------------------------------------------------------
  useEffect(() => {
    // Seed initial users into Firestore with full profile fields
    const seedInitialUsers = async () => {
      try {
        for (const u of initialUsers) {
          const uDoc = {
            id: u.id,
            name: u.name,
            username: u.username,
            email: u.email,
            role: u.role,
            department: u.department,
            title: u.title,
            location: u.location,
            status: u.status || "active",
            assignedDevices: u.assignedDevices || [],
            assignedDeviceIds: u.assignedDeviceIds || [],
            deviceCount: u.deviceCount || (u.assignedDevices?.length ?? 0),
            updatedAt: new Date().toISOString(),
          }
          await setDoc(doc(db, "users", u.id), uDoc, { merge: true })
        }
      } catch (err) {
        console.warn("Initial users seed note:", err)
      }
    }

    const handleSnapshot = (snapshot: any) => {
      if (!snapshot.empty) {
        const firestoreUsers: User[] = snapshot.docs.map((d: any) => {
          const data = d.data()
          const rawRole = data.role || data.Role || "user"
          const role = (String(rawRole).toLowerCase() === "admin" ? "admin" : "user") as Role
          const initialMatch = initialUsers.find(
            (iu) =>
              iu.id === d.id ||
              (iu.email && data.email && iu.email.toLowerCase() === data.email.toLowerCase())
          )

          const resolvedName = data.name || initialMatch?.name || (data.email ? data.email.split("@")[0] : "User")
          const resolvedEmail = data.email || initialMatch?.email || ""
          const resolvedUsername = data.username || initialMatch?.username || (resolvedEmail ? resolvedEmail.split("@")[0] : "user")
          const resolvedDept = data.department || initialMatch?.department || "General"
          const resolvedTitle = data.title || initialMatch?.title || (role === "admin" ? "IT Administrator" : "Staff")
          const resolvedLocation = data.location || initialMatch?.location || "Main Office"

          // Self-heal: If document in Firestore lacks name or email, write it back with full profile
          if ((!data.name || !data.email) && initialMatch) {
            const healedDoc = {
              id: d.id,
              name: resolvedName,
              username: resolvedUsername,
              email: resolvedEmail,
              role: (data.role || initialMatch.role) as Role,
              department: resolvedDept,
              title: resolvedTitle,
              location: resolvedLocation,
              status: data.status || initialMatch.status || "active",
              updatedAt: new Date().toISOString(),
            }
            setDoc(doc(db, "users", d.id), healedDoc, { merge: true }).catch(() => {})
          }

          return {
            id: d.id,
            name: resolvedName,
            username: resolvedUsername,
            password: "",
            role: (data.role || initialMatch?.role || role) as Role,
            status: data.status || initialMatch?.status || "active",
            email: resolvedEmail,
            department: resolvedDept,
            title: resolvedTitle,
            location: resolvedLocation,
            assignedDevices: data.assignedDevices || initialMatch?.assignedDevices || [],
            assignedDeviceIds: data.assignedDeviceIds || initialMatch?.assignedDeviceIds || [],
            deviceCount:
              typeof data.deviceCount === "number"
                ? data.deviceCount
                : data.assignedDevices?.length || 0,
          }
        })

        // Also ensure any initial user missing entirely from snapshot is seeded
        for (const initU of initialUsers) {
          const exists = snapshot.docs.some(
            (d: any) =>
              d.id === initU.id ||
              (d.data().email && d.data().email.toLowerCase() === initU.email.toLowerCase())
          )
          if (!exists) {
            const newDoc = {
              ...initU,
              updatedAt: new Date().toISOString(),
            }
            setDoc(doc(db, "users", initU.id), newDoc, { merge: true }).catch(() => {})
          }
        }

        setUsers((prev) => {
          const merged = [...prev]
          for (const fu of firestoreUsers) {
            const idx = merged.findIndex(
              (u) =>
                u.id === fu.id ||
                (u.email && fu.email && u.email.toLowerCase() === fu.email.toLowerCase())
            )
            if (idx >= 0) {
              merged[idx] = { ...merged[idx], ...fu }
            } else {
              merged.push(fu)
            }
          }
          return merged
        })
      } else {
        seedInitialUsers()
      }
    }

    const unsubUsers = onSnapshot(
      collection(db, "users"),
      handleSnapshot,
      (error) => console.warn("Firestore users listener note:", error)
    )

    return () => {
      unsubUsers()
    }
  }, [])

  // -------------------------------------------------------------
  // Real-time Firestore Sync: devices collection
  // -------------------------------------------------------------
  useEffect(() => {
    const unsubDevices = onSnapshot(
      collection(db, "devices"),
      async (snapshot) => {
        if (!snapshot.empty) {
          const firestoreDevices: Device[] = snapshot.docs.map((d) => {
            const data = d.data() as Device
            return {
              ...data,
              id: d.id,
            }
          })
          setDevices(firestoreDevices)

          // Auto-sync assigned device info into Users collection in Firestore
          const assignedUserIds = Array.from(
            new Set(firestoreDevices.filter((d) => d.assignedTo).map((d) => d.assignedTo as string))
          )
          for (const uid of assignedUserIds) {
            syncUserDevicesInFirestore(uid, firestoreDevices).catch(() => {})
          }
        } else {
          // Seed devices if collection is brand new
          try {
            for (const d of initialDevices) {
              await setDoc(doc(db, "devices", d.id), d)
            }
            const assignedUserIds = Array.from(
              new Set(initialDevices.filter((d) => d.assignedTo).map((d) => d.assignedTo as string))
            )
            for (const uid of assignedUserIds) {
              syncUserDevicesInFirestore(uid, initialDevices).catch(() => {})
            }
          } catch (e) {
            console.warn("Could not seed initial devices:", e)
          }
        }
      },
      (error) => {
        console.warn("Firestore Devices listener note:", error)
      }
    )
    return () => unsubDevices()
  }, [syncUserDevicesInFirestore])

  // -------------------------------------------------------------
  // Real-time Firestore Sync: activityLogs collection
  // -------------------------------------------------------------
  useEffect(() => {
    const unsubLogs = onSnapshot(
      collection(db, "activityLogs"),
      async (snapshot) => {
        if (!snapshot.empty) {
          const logs: ActivityLog[] = snapshot.docs.map((docSnap) => {
            const data = docSnap.data()
            let ts = data.timestamp
            if (ts?.toDate) {
              ts = ts.toDate().toISOString()
            } else if (data.timestampIso) {
              ts = data.timestampIso
            } else if (typeof ts !== "string") {
              ts = new Date().toISOString()
            }
            return {
              id: docSnap.id,
              actionType: data.actionType || "INFO",
              entityType: data.entityType || "general",
              entityId: data.entityId || "",
              entityName: data.entityName || "",
              userId: data.userId || "",
              userName: data.userName || "System",
              userEmail: data.userEmail || "",
              timestamp: ts,
              details: data.details || {},
            }
          })
          logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
          setActivityLogs(logs)
        } else {
          try {
            for (const l of initialActivityLogs) {
              await setDoc(doc(db, "activityLogs", l.id), {
                ...l,
                timestamp: serverTimestamp(),
                timestampIso: l.timestamp,
              })
            }
          } catch (e) {
            console.warn("Could not seed activity logs:", e)
          }
        }
      },
      (error) => {
        console.warn("Firestore activityLogs listener note:", error)
      }
    )
    return () => unsubLogs()
  }, [])

  // -------------------------------------------------------------
  // Real-time Firestore Sync: notifications collection
  // -------------------------------------------------------------
  useEffect(() => {
    const unsubNotifs = onSnapshot(
      collection(db, "notifications"),
      async (snapshot) => {
        if (!snapshot.empty) {
          const notifs: Notification[] = snapshot.docs.map((docSnap) => {
            const data = docSnap.data()
            return {
              id: docSnap.id,
              title: data.title || "Notification",
              message: data.message || "",
              type: data.type || "info",
              read: Boolean(data.read),
              createdAt: data.createdAt || "Recently",
              role: data.role || "all",
              targetUserId: data.targetUserId,
              ticketId: data.ticketId,
              deviceId: data.deviceId,
            }
          })
          setNotifications(notifs)
        } else {
          try {
            const initialNotifsSeed = [
              {
                id: "n-1",
                role: "admin",
                title: "New ticket submitted",
                message: "Studio Display requested by Priya Nair.",
                createdAt: "Today, 9:42 AM",
                read: false,
                timestamp: serverTimestamp(),
              },
              {
                id: "n-2",
                role: "admin",
                title: "Device assigned",
                message: 'MacBook Pro 16" assigned to Jordan Lee.',
                createdAt: "Yesterday",
                read: true,
                timestamp: serverTimestamp(),
              },
              {
                id: "n-3",
                role: "user",
                title: "Request approved",
                message: "Your MacBook Air request was approved.",
                createdAt: "Today, 8:15 AM",
                read: false,
                timestamp: serverTimestamp(),
              },
              {
                id: "n-4",
                role: "user",
                title: "Device assigned",
                message: "A device has been assigned to your account.",
                createdAt: "Aug 28",
                read: true,
                timestamp: serverTimestamp(),
              },
            ]
            for (const item of initialNotifsSeed) {
              await setDoc(doc(db, "notifications", item.id), item)
            }
          } catch (e) {
            console.warn("Could not seed initial notifications:", e)
          }
        }
      },
      (error) => {
        console.warn("Firestore notifications listener note:", error)
      }
    )
    return () => unsubNotifs()
  }, [])

  // -------------------------------------------------------------
  // Real-time Firestore Sync: tickets collection
  // -------------------------------------------------------------
  useEffect(() => {
    const unsubTickets = onSnapshot(
      collection(db, "tickets"),
      async (snapshot) => {
        if (!snapshot.empty) {
          const firestoreTickets: Ticket[] = snapshot.docs.map((d) => {
            const data = d.data() as Ticket
            return {
              ...data,
              id: d.id,
            }
          })
          firestoreTickets.sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
          setTickets(firestoreTickets)
        } else {
          try {
            for (const t of initialTickets) {
              await setDoc(doc(db, "tickets", t.id), t)
            }
          } catch (e) {
            console.warn("Could not seed initial tickets:", e)
          }
        }
      },
      (error) => {
        console.warn("Firestore tickets listener note:", error)
      }
    )
    return () => unsubTickets()
  }, [])

  // -------------------------------------------------------------
  // Real-time Firestore Sync: officeFormat collection
  // -------------------------------------------------------------
  useEffect(() => {
    let hasInitializedRooms = false
    const unsubOfficeFormat = onSnapshot(
      collection(db, "officeFormat"),
      async (snapshot) => {
        if (!snapshot.empty) {
          hasInitializedRooms = true
          const firestoreRooms: OfficeRoom[] = snapshot.docs.map((d) => ({
            ...(d.data() as OfficeRoom),
            id: d.id,
          }))

          // Deduplicate by id and code
          const seenIds = new Set<string>()
          const seenCodes = new Set<string>()
          const uniqueRooms: OfficeRoom[] = []

          for (const rm of firestoreRooms) {
            const codeUpper = (rm.code || "").toUpperCase()
            if (!seenIds.has(rm.id) && (!codeUpper || !seenCodes.has(codeUpper))) {
              seenIds.add(rm.id)
              if (codeUpper) seenCodes.add(codeUpper)
              uniqueRooms.push(rm)
            }
          }

          // Sort rooms: initial standard rooms (room-1..room-5) first, then newly placed rooms chronologically
          const getRoomSortKey = (r: OfficeRoom) => {
            const match = r.id.match(/^room-(\d+)$/)
            if (match) {
              return parseInt(match[1], 10)
            }
            return 9999999999999
          }
          uniqueRooms.sort((a, b) => getRoomSortKey(a) - getRoomSortKey(b))

          setRooms(uniqueRooms)
        } else if (!hasInitializedRooms) {
          hasInitializedRooms = true
          try {
            for (const r of initialRooms) {
              await setDoc(doc(db, "officeFormat", r.id), r, { merge: true })
            }
          } catch (e) {
            console.warn("Could not seed initial office format rooms:", e)
          }
        } else {
          setRooms([])
        }
      },
      (error) => {
        console.warn("Firestore officeFormat listener note:", error)
      }
    )

    return () => {
      unsubOfficeFormat()
    }
  }, [])

  // -------------------------------------------------------------
  // Real-time Firestore Sync: spending collection
  // -------------------------------------------------------------
  useEffect(() => {
    const unsubSpending = onSnapshot(
      collection(db, "spending"),
      async (snapshot) => {
        if (!snapshot.empty) {
          const records: SpendingRecord[] = snapshot.docs.map((d) => {
            const data = d.data()
            return {
              year: d.id,
              monthlySpending: data.monthlySpending || [],
              annualBudget: data.annualBudget || 84000,
              updatedAt: data.updatedAt,
            }
          })
          setSpendingRecords(records)
        } else {
          try {
            for (const s of initialSpending) {
              await setDoc(doc(db, "spending", s.year), s)
            }
          } catch (e) {
            console.warn("Could not seed initial spending:", e)
          }
        }
      },
      (error) => {
        console.warn("Firestore spending listener note:", error)
      }
    )
    return () => unsubSpending()
  }, [])

  // -------------------------------------------------------------
  // Auth Operations with Logging
  // -------------------------------------------------------------
  const login = useCallback(
    async (usernameOrEmail: string, password: string): Promise<boolean> => {
      const input = usernameOrEmail.trim()
      let loggedUser: User | null = null

      if (input.includes("@")) {
        try {
          const cred = await signInWithEmailAndPassword(auth, input, password)
          const userDoc = await getDoc(doc(db, "users", cred.user.uid))
          const udata = userDoc.exists() ? userDoc.data() : null
          const rawRole = udata?.role || udata?.Role || "user"
          const role = (String(rawRole).toLowerCase() === "admin" ? "admin" : "user") as Role
          loggedUser = {
            id: cred.user.uid,
            name: udata?.name || cred.user.displayName || input.split("@")[0],
            username: udata?.username || input.split("@")[0],
            password: "",
            email: cred.user.email || input,
            role,
            status: udata?.status || "active",
            department: udata?.department || "IT",
            title: udata?.title || (role === "admin" ? "IT Administrator" : "Staff"),
            location: udata?.location || "Main Office",
          }
        } catch (err: any) {
          console.error("Firebase signIn error:", err?.message || err)
        }
      }

      if (!loggedUser) {
        const match = users.find(
          (u) =>
            u.status !== "inactive" &&
            (u.username.toLowerCase() === input.toLowerCase() ||
              u.email.toLowerCase() === input.toLowerCase() ||
              (input.toLowerCase() === "admin" && u.role === "admin") ||
              (input.toLowerCase() === "user" && u.role === "user")) &&
            (u.password === password ||
              (input.toLowerCase() === "admin" && password === "admin") ||
              (input.toLowerCase() === "user" && password === "user") ||
              password === "welcome123")
        )
        if (match) {
          loggedUser = match
        }
      }

      if (!loggedUser) {
        const matchedWithEmail = users.find(
          (u) => u.username.toLowerCase() === input.toLowerCase() && u.email
        )
        if (matchedWithEmail?.email) {
          try {
            await signInWithEmailAndPassword(auth, matchedWithEmail.email, password)
            loggedUser = matchedWithEmail
          } catch {
            // fallback failed
          }
        }
      }

      if (loggedUser) {
        setCurrentUser(loggedUser)
        // Log authentication event
        await logActivity({
          actionType: "LOGIN",
          entityType: "auth",
          entityId: loggedUser.id,
          entityName: loggedUser.name,
          userId: loggedUser.id,
          userName: loggedUser.name,
          userEmail: loggedUser.email,
          details: {
            summary: `${loggedUser.name} logged into the system`,
          },
        })
        return true
      }

      return false
    },
    [users, logActivity]
  )

  const logout = useCallback(async () => {
    if (currentUser) {
      await logActivity({
        actionType: "LOGOUT",
        entityType: "auth",
        entityId: currentUser.id,
        entityName: currentUser.name,
        details: {
          summary: `${currentUser.name} logged out`,
        },
      })
    }
    try {
      await signOut(auth)
    } catch (err) {
      console.error("Error signing out:", err)
    }
    setCurrentUser(null)
  }, [currentUser, logActivity])

  // -------------------------------------------------------------
  // User Management with Firestore & Logging
  // -------------------------------------------------------------
  const createUser = useCallback(
    async (user: Omit<User, "id">): Promise<boolean> => {
      if (currentUser?.role !== "admin") return false
      if (
        users.some(
          (item) =>
            item.username.toLowerCase() === user.username.trim().toLowerCase() ||
            item.email.toLowerCase() === user.email.trim().toLowerCase()
        )
      ) {
        return false
      }

      let newUid = `u-${Date.now()}`
      const docData = {
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
        department: user.department,
        title: user.title,
        location: user.location,
        status: user.status ?? "active",
      }

      try {
        const secondaryApp =
          getApps().find((a) => a.name === "SecondaryAuth") ||
          initializeApp(firebaseConfig, "SecondaryAuth")
        const secondaryAuth = getAuth(secondaryApp)

        const tempPass = user.password || "welcome123"
        const cred = await createUserWithEmailAndPassword(secondaryAuth, user.email.trim(), tempPass)
        newUid = cred.user.uid

        await setDoc(doc(db, "users", newUid), docData, { merge: true })
        await signOut(secondaryAuth)
      } catch (err: any) {
        console.warn("Firebase Auth account creation note:", err?.message || err)
        try {
          await setDoc(doc(db, "users", newUid), docData, { merge: true })
        } catch (e) {
          console.warn("Direct Firestore users write note:", e)
        }
      }

      const createdUser: User = { ...user, id: newUid, status: user.status ?? "active" }
      setUsers((prev) => [...prev, createdUser])

      // 1. Log USER_CREATED in activityLogs
      await logActivity({
        actionType: "USER_CREATED",
        entityType: "user",
        entityId: newUid,
        entityName: user.name,
        details: {
          newValues: docData,
          summary: `${currentUser?.name || "Admin"} created user ${user.name} (${user.role})`,
        },
      })

      // 2. Notification: "New User Created"
      await addNotification({
        title: "New User Created",
        message: `New User Created: ${user.name} (${user.role})`,
        type: "user_created",
        role: "admin",
      })

      return true
    },
    [currentUser, users, logActivity, addNotification]
  )

  const updateUser = useCallback(
    async (user: User): Promise<boolean> => {
      const prevUser = users.find((u) => u.id === user.id)
      if (!prevUser) return false

      let actionType: ActivityActionType = "USER_UPDATED"
      let actionSummary = `${currentUser?.name || "Admin"} updated profile for ${user.name}`

      if (prevUser.role !== user.role) {
        actionType = "USER_ROLE_CHANGED"
        actionSummary = `${currentUser?.name || "Admin"} changed role of ${user.name} from ${prevUser.role} to ${user.role}`
      } else if (prevUser.status !== user.status) {
        if (user.status === "inactive") {
          actionType = "ACCOUNT_DISABLED"
          actionSummary = `${currentUser?.name || "Admin"} disabled account for ${user.name}`
        } else {
          actionType = "ACCOUNT_ENABLED"
          actionSummary = `${currentUser?.name || "Admin"} enabled account for ${user.name}`
        }
      }

      // Update Firestore in "users" collection
      try {
        await setDoc(doc(db, "users", user.id), user, { merge: true })
      } catch (err) {
        console.warn("Error updating user in Firestore:", err)
      }

      setUsers((prev) => prev.map((u) => (u.id === user.id ? user : u)))
      setCurrentUser((current) => (current?.id === user.id ? user : current))

      // Create activity log
      await logActivity({
        actionType,
        entityType: "user",
        entityId: user.id,
        entityName: user.name,
        details: {
          previousValues: prevUser,
          newValues: user,
          summary: actionSummary,
        },
      })

      // Update notification
      await addNotification({
        title: "User Updated",
        message: actionSummary,
        type: "user_updated",
        role: "admin",
      })

      return true
    },
    [currentUser, users, logActivity, addNotification]
  )

  const resetPassword = useCallback((username: string, email: string) => {
    const match = users.find(
      (user) =>
        user.username.toLowerCase() === username.trim().toLowerCase() &&
        user.email.toLowerCase() === email.trim().toLowerCase()
    )
    if (!match) return false
    setUsers((prev) =>
      prev.map((user) => (user.id === match.id ? { ...user, password: "welcome123" } : user))
    )
    return true
  }, [users])

  // -------------------------------------------------------------
  // Device Management with Firestore & Activity Logging
  // -------------------------------------------------------------
  const addDevice = useCallback(
    async (device: Device): Promise<boolean> => {
      if (currentUser?.role !== "admin") return false
      if (
        devices.some(
          (item) =>
            item.serialNumber === device.serialNumber ||
            (device.assetTag && item.assetTag === device.assetTag)
        )
      ) {
        return false
      }

      const assignedUser = device.assignedTo && device.assignedTo !== "unassigned" ? device.assignedTo : null
      const newDevice: Device = {
        ...device,
        status: assignedUser ? "assigned" : (device.status || "available"),
        assignedTo: assignedUser,
      }

      // 1. Save to Firestore
      try {
        await setDoc(doc(db, "devices", newDevice.id), newDevice)
      } catch (err) {
        console.warn("Error saving device to Firestore:", err)
      }

      // 2. Update local state
      const nextDevices = [newDevice, ...devices.filter((d) => d.id !== newDevice.id)]
      setDevices(nextDevices)

      // 3. Track device in user in Firestore if assigned
      if (assignedUser) {
        await syncUserDevicesInFirestore(assignedUser, nextDevices)
      }

      // 4. Activity log
      await logActivity({
        actionType: "DEVICE_CREATED",
        entityType: "device",
        entityId: newDevice.id,
        entityName: newDevice.name,
        details: {
          newValues: newDevice,
          summary: `${currentUser?.name || "Admin"} created device ${newDevice.name} (${newDevice.model})`,
        },
      })

      // 5. Notification
      await addNotification({
        title: "Device Created",
        message: `Device ${newDevice.name} added to inventory`,
        type: "device_created",
        role: "admin",
      })

      return true
    },
    [currentUser, devices, logActivity, addNotification, syncUserDevicesInFirestore]
  )

  const updateDevice = useCallback(
    async (device: Device): Promise<boolean> => {
      const existing = devices.find((d) => d.id === device.id)
      if (!existing) return false

      const isStatusChange = existing.status !== device.status
      const actionType: ActivityActionType = isStatusChange
        ? "DEVICE_STATUS_CHANGED"
        : "DEVICE_UPDATED"

      const summary = isStatusChange
        ? `${currentUser?.name || "Admin"} changed status of ${device.name} from ${existing.status} to ${device.status}`
        : `${currentUser?.name || "Admin"} updated ${device.name}`

      // 1. Update Firestore
      try {
        await setDoc(doc(db, "devices", device.id), device, { merge: true })
      } catch (err) {
        console.warn("Error updating device in Firestore:", err)
      }

      // 2. Local state
      const nextDevices = devices.map((d) => (d.id === device.id ? device : d))
      setDevices(nextDevices)

      // 3. Track in User documents in Firestore
      if (existing.assignedTo !== device.assignedTo) {
        if (existing.assignedTo) {
          await syncUserDevicesInFirestore(existing.assignedTo, nextDevices)
          await removeDeviceFromUserSubcollection(existing.assignedTo, device.id)
        }
        if (device.assignedTo && device.assignedTo !== "unassigned") {
          await syncUserDevicesInFirestore(device.assignedTo, nextDevices)
        }
      } else if (device.assignedTo && device.assignedTo !== "unassigned") {
        await syncUserDevicesInFirestore(device.assignedTo, nextDevices)
      }

      // 4. Activity log with previous & new values
      await logActivity({
        actionType,
        entityType: "device",
        entityId: device.id,
        entityName: device.name,
        details: {
          previousValues: existing,
          newValues: device,
          summary,
        },
      })

      // 5. Notification
      if (isStatusChange && device.status === "available") {
        await addNotification({
          title: "Device Available",
          message: `Device ${device.name} became Available`,
          type: "device_available",
          role: "all",
        })
      } else {
        await addNotification({
          title: "Device Updated",
          message: `Device ${device.name} was updated`,
          type: "device_updated",
          role: "admin",
        })
      }

      return true
    },
    [currentUser, devices, logActivity, addNotification, syncUserDevicesInFirestore, removeDeviceFromUserSubcollection]
  )

  const deleteDevice = useCallback(
    async (deviceId: string): Promise<boolean> => {
      if (currentUser?.role !== "admin") return false
      const existing = devices.find((d) => d.id === deviceId)
      if (!existing) return false

      // 1. Delete from Firestore
      try {
        await deleteDoc(doc(db, "devices", deviceId))
      } catch (err) {
        console.warn("Error deleting device from Firestore:", err)
      }

      // 2. Local state
      const nextDevices = devices.filter((d) => d.id !== deviceId)
      setDevices(nextDevices)

      // 3. Remove from user in Firestore if assigned
      if (existing.assignedTo) {
        await syncUserDevicesInFirestore(existing.assignedTo, nextDevices)
        await removeDeviceFromUserSubcollection(existing.assignedTo, deviceId)
      }

      // 4. Activity log
      await logActivity({
        actionType: "DEVICE_DELETED",
        entityType: "device",
        entityId: deviceId,
        entityName: existing.name,
        details: {
          previousValues: existing,
          summary: `${currentUser?.name || "Admin"} deleted device ${existing.name}`,
        },
      })

      // 5. Notification
      await addNotification({
        title: "Device Deleted",
        message: `Device ${existing.name} was removed from inventory`,
        type: "device_deleted",
        role: "admin",
      })

      return true
    },
    [currentUser, devices, logActivity, addNotification, syncUserDevicesInFirestore, removeDeviceFromUserSubcollection]
  )

  const assignDevice = useCallback(
    async (deviceId: string, userId: string): Promise<void> => {
      const device = devices.find((d) => d.id === deviceId)
      const targetUser = users.find((u) => u.id === userId)
      if (!device || !targetUser) return

      const prevUserId = device.assignedTo
      const prevValues = { assignedTo: device.assignedTo, status: device.status }
      const newValues = { assignedTo: userId, status: "assigned" as DeviceStatus }
      const updatedDevice = { ...device, ...newValues }
      const nextDevices = devices.map((d) => (d.id === deviceId ? updatedDevice : d))

      // 1. Update Firestore
      try {
        await setDoc(doc(db, "devices", deviceId), updatedDevice, { merge: true })
      } catch (err) {
        console.warn("Error assigning device in Firestore:", err)
      }

      // 2. Update local state
      setDevices(nextDevices)

      // 3. Track device in User document in Firestore
      await syncUserDevicesInFirestore(userId, nextDevices)

      // 4. If device was previously assigned to someone else, update that user in Firestore
      if (prevUserId && prevUserId !== userId) {
        await syncUserDevicesInFirestore(prevUserId, nextDevices)
        await removeDeviceFromUserSubcollection(prevUserId, deviceId)
      }

      const summary = `${currentUser?.name || "Admin"} assigned ${device.name} to ${targetUser.name}`

      // 5. Activity log
      await logActivity({
        actionType: "DEVICE_ASSIGNED",
        entityType: "device",
        entityId: deviceId,
        entityName: device.name,
        details: {
          previousValues: prevValues,
          newValues: { ...newValues, assignedUserName: targetUser.name },
          summary,
        },
      })

      // 6. Notification: "Device [Name] assigned to [User]"
      await addNotification({
        title: "Device Assigned",
        message: `Device ${device.name} assigned to ${targetUser.name}`,
        type: "device_assigned",
        role: "all",
        targetUserId: userId,
      })
    },
    [currentUser, devices, users, logActivity, addNotification, syncUserDevicesInFirestore, removeDeviceFromUserSubcollection]
  )

  const unassignDevice = useCallback(
    async (deviceId: string): Promise<void> => {
      const device = devices.find((item) => item.id === deviceId)
      if (!device || currentUser?.role !== "admin") return
      const affectedUserId = device.assignedTo
      const affectedUser = affectedUserId
        ? users.find((user) => user.id === affectedUserId)
        : null

      const prevValues = { assignedTo: device.assignedTo, status: device.status }
      const newValues = { assignedTo: null, status: "available" as DeviceStatus }
      const updatedDevice = { ...device, ...newValues }
      const nextDevices = devices.map((item) => (item.id === deviceId ? updatedDevice : item))

      // 1. Update Firestore
      try {
        await setDoc(doc(db, "devices", deviceId), updatedDevice, { merge: true })
      } catch (err) {
        console.warn("Error unassigning device in Firestore:", err)
      }

      // 2. Local state
      setDevices(nextDevices)

      // 3. Remove device from User document in Firestore
      if (affectedUserId) {
        await syncUserDevicesInFirestore(affectedUserId, nextDevices)
        await removeDeviceFromUserSubcollection(affectedUserId, deviceId)
      }

      const summary = affectedUser
        ? `${currentUser.name} unassigned ${device.name} from ${affectedUser.name}`
        : `${currentUser.name} unassigned ${device.name}`

      // 4. Activity log
      await logActivity({
        actionType: "DEVICE_UNASSIGNED",
        entityType: "device",
        entityId: deviceId,
        entityName: device.name,
        details: {
          previousValues: { ...prevValues, unassignedUserName: affectedUser?.name },
          newValues,
          summary,
        },
      })

      // 5. Notification: "Device [Name] became Available"
      await addNotification({
        title: "Device Unassigned",
        message: `Device ${device.name} became Available`,
        type: "device_available",
        role: "all",
        targetUserId: affectedUser?.id,
      })
    },
    [currentUser, devices, users, logActivity, addNotification, syncUserDevicesInFirestore, removeDeviceFromUserSubcollection]
  )

  // -------------------------------------------------------------
  // Office Format / Room Assignment
  // -------------------------------------------------------------
  const assignDeviceToRoom = useCallback(
    async (deviceId: string, roomId: string | null): Promise<void> => {
      const device = devices.find((d) => d.id === deviceId)
      if (!device || currentUser?.role !== "admin") return

      const prevRoomId = device.roomId || null
      const targetRoom = roomId ? rooms.find((r) => r.id === roomId) : null
      const updatedDevice: Device = {
        ...device,
        roomId: roomId || "",
        location: targetRoom ? `${targetRoom.name} (${targetRoom.code})` : "Unassigned Area",
      }

      // 1. Update Firestore device
      try {
        await setDoc(doc(db, "devices", deviceId), updatedDevice, { merge: true })
      } catch (err) {
        console.warn("Error updating device room in Firestore:", err)
      }

      // 2. Sync target room in officeFormat
      if (roomId) {
        const roomDevices = devices
          .filter((d) => d.id !== deviceId && d.roomId === roomId)
          .concat(updatedDevice)
        const roomPayload = {
          deviceCount: roomDevices.length,
          assignedDeviceIds: roomDevices.map((d) => d.id),
          updatedAt: new Date().toISOString(),
        }
        setDoc(doc(db, "officeFormat", roomId), roomPayload, { merge: true }).catch(() => {})
        setDoc(doc(db, "officeFormat", roomId, "devices", deviceId), updatedDevice, { merge: true }).catch(() => {})
      }

      // 3. Remove from previous room in officeFormat if any
      if (prevRoomId && prevRoomId !== roomId) {
        const prevRoomDevices = devices.filter((d) => d.id !== deviceId && d.roomId === prevRoomId)
        const prevPayload = {
          deviceCount: prevRoomDevices.length,
          assignedDeviceIds: prevRoomDevices.map((d) => d.id),
          updatedAt: new Date().toISOString(),
        }
        setDoc(doc(db, "officeFormat", prevRoomId), prevPayload, { merge: true }).catch(() => {})
        deleteDoc(doc(db, "officeFormat", prevRoomId, "devices", deviceId)).catch(() => {})
      }

      // 4. Optimistic local update
      setDevices((prev) => prev.map((d) => (d.id === deviceId ? updatedDevice : d)))

      // 5. Activity Log
      await logActivity({
        actionType: "DEVICE_UPDATED",
        entityType: "device",
        entityId: device.id,
        entityName: device.name,
        details: {
          action: "ROOM_MAPPED",
          room: targetRoom?.name || "Unassigned",
          summary: `${currentUser.name} relocated ${device.name} to ${targetRoom ? targetRoom.name : "Unassigned Zone"}`,
        },
      })
    },
    [currentUser, devices, rooms, logActivity]
  )

  const createRoom = useCallback(
    async (room: Omit<OfficeRoom, "id">): Promise<boolean> => {
      if (currentUser?.role !== "admin") return false

      const trimmedCode = (room.code || "").trim().toUpperCase()
      // Guard against duplicate room codes
      if (rooms.some((r) => (r.code || "").toUpperCase() === trimmedCode)) {
        console.warn(`Room code ${trimmedCode} already exists`)
        return false
      }

      const newId = `room-${Date.now()}`
      const newRoom: OfficeRoom = {
        ...room,
        code: trimmedCode,
        id: newId,
        createdAt: new Date().toISOString(),
      }

      // 1. Deduplicated optimistic local update - instant 0ms UI responsiveness
      setRooms((prev) => {
        if (prev.some((r) => r.id === newId || (r.code && r.code.toUpperCase() === trimmedCode))) {
          return prev
        }
        return [...prev, newRoom]
      })

      // 2. Persist to Firestore in the background without blocking UI
      setDoc(doc(db, "officeFormat", newId), newRoom).catch((err) => {
        console.warn("Error creating room in Firestore:", err)
        // Rollback optimistic addition if Firestore write failed
        setRooms((prev) => prev.filter((r) => r.id !== newId))
      })

      // 3. Log activity in background
      logActivity({
        actionType: "DEVICE_CREATED",
        entityType: "system",
        entityId: newId,
        entityName: newRoom.name,
        details: {
          summary: `${currentUser.name} created office room ${newRoom.name} (${newRoom.code})`,
        },
      }).catch(() => {})

      return true
    },
    [currentUser, rooms, logActivity]
  )

  const updateRoom = useCallback(
    async (room: OfficeRoom): Promise<boolean> => {
      if (currentUser?.role !== "admin") return false

      try {
        await setDoc(doc(db, "officeFormat", room.id), room, { merge: true })
      } catch (err) {
        console.warn("Error updating room in Firestore:", err)
      }

      setRooms((prev) => prev.map((r) => (r.id === room.id ? room : r)))
      return true
    },
    [currentUser]
  )

  const deleteRoom = useCallback(
    async (roomId: string): Promise<boolean> => {
      if (currentUser?.role !== "admin") return false

      try {
        // 1. Delete all subcollection device documents under officeFormat/{roomId}/devices
        const subSnap = await getDocs(collection(db, "officeFormat", roomId, "devices"))
        for (const subDoc of subSnap.docs) {
          await deleteDoc(subDoc.ref)
        }

        // 2. Delete parent room document from officeFormat
        await deleteDoc(doc(db, "officeFormat", roomId))
      } catch (err) {
        console.warn("Error deleting room in Firestore:", err)
      }

      // 3. Unlink devices in Firestore
      const unlinkedDevices = devices.filter((d) => d.roomId === roomId)
      for (const dev of unlinkedDevices) {
        setDoc(
          doc(db, "devices", dev.id),
          { roomId: null, location: "Unassigned Area" },
          { merge: true }
        ).catch(() => {})
      }

      // 4. Update local state
      setRooms((prev) => prev.filter((r) => r.id !== roomId))
      setDevices((prev) =>
        prev.map((d) =>
          d.roomId === roomId ? { ...d, roomId: undefined, location: "Unassigned Area" } : d
        )
      )

      logActivity({
        actionType: "DEVICE_DELETED",
        entityType: "system",
        entityId: roomId,
        entityName: roomId,
        details: {
          summary: `${currentUser.name} deleted room ${roomId}`,
        },
      }).catch(() => {})

      return true
    },
    [currentUser, devices, logActivity]
  )

  const deleteFloor = useCallback(
    async (floor: string): Promise<boolean> => {
      if (currentUser?.role !== "admin") return false

      const roomsOnFloor = rooms.filter((r) => (r.floor || "Floor 1") === floor)
      const roomIdsOnFloor = new Set(roomsOnFloor.map((r) => r.id))

      try {
        for (const room of roomsOnFloor) {
          try {
            const subSnap = await getDocs(collection(db, "officeFormat", room.id, "devices"))
            for (const subDoc of subSnap.docs) {
              await deleteDoc(subDoc.ref)
            }
            await deleteDoc(doc(db, "officeFormat", room.id))
          } catch (err) {
            console.warn(`Error deleting room ${room.id} in Firestore:`, err)
          }
        }
      } catch (err) {
        console.warn(`Error deleting floor ${floor} in Firestore:`, err)
      }

      // Unlink devices in Firestore
      const unlinkedDevices = devices.filter((d) => d.roomId && roomIdsOnFloor.has(d.roomId))
      for (const dev of unlinkedDevices) {
        setDoc(
          doc(db, "devices", dev.id),
          { roomId: null, location: "Unassigned Area" },
          { merge: true }
        ).catch(() => {})
      }

      // Update local state
      setRooms((prev) => prev.filter((r) => (r.floor || "Floor 1") !== floor))
      setDevices((prev) =>
        prev.map((d) =>
          d.roomId && roomIdsOnFloor.has(d.roomId)
            ? { ...d, roomId: undefined, location: "Unassigned Area" }
            : d
        )
      )

      logActivity({
        actionType: "DEVICE_DELETED",
        entityType: "system",
        entityId: floor,
        entityName: floor,
        details: {
          summary: `${currentUser.name} deleted floor "${floor}" and demolished ${roomsOnFloor.length} rooms`,
        },
      }).catch(() => {})

      return true
    },
    [currentUser, rooms, devices, logActivity]
  )

  // -------------------------------------------------------------
  // Tickets
  // -------------------------------------------------------------
  const addTicket = useCallback(
    async (
      deviceId: string,
      deviceRequested: string,
      reason: string,
      severity: TicketSeverity,
      priority: TicketPriority,
      attachments?: TicketAttachment[],
      productUrl?: string,
      productSource?: Ticket["productSource"]
    ): Promise<void> => {
      if (!currentUser) return
      const newTicketId = `t-${Date.now()}`
      const newTicket: Ticket = {
        id: newTicketId,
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
      }

      // 1. Save to Firestore
      try {
        await setDoc(doc(db, "tickets", newTicketId), newTicket)
      } catch (err) {
        console.warn("Error saving ticket to Firestore:", err)
      }

      // 2. Optimistic local state update
      setTickets((prev) => [newTicket, ...prev.filter((t) => t.id !== newTicketId)])

      // 3. Activity Log
      await logActivity({
        actionType: "TICKET_CREATED",
        entityType: "ticket",
        entityId: newTicketId,
        entityName: deviceRequested,
        details: {
          summary: `${currentUser.name} submitted request for ${deviceRequested} (${severity} severity)`,
          reason,
          priority,
          productSource,
        },
      })

      // 4. Notification for Admins
      await addNotification({
        title: "New Ticket Submitted",
        message: `${deviceRequested} requested by ${currentUser.name}`,
        type: "ticket_created",
        role: "admin",
      })
    },
    [currentUser, logActivity, addNotification]
  )

  const setTicketStatus = useCallback(
    async (ticketId: string, status: TicketStatus): Promise<void> => {
      const ticket = tickets.find((t) => t.id === ticketId)
      if (!ticket) return

      let provisionedDeviceId = ticket.approvedDeviceId || ticket.deviceId

      // If Admin is approving the ticket, ensure the requested equipment is provisioned in Inventory & assigned to requester
      if (status === "approved") {
        const requester = users.find((u) => u.id === ticket.userId)
        const requesterLocation = requester?.location || "Main Office"

        // Check if device is already provisioned in inventory for this user
        const alreadyProvisioned =
          (ticket.approvedDeviceId && devices.some((d) => d.id === ticket.approvedDeviceId)) ||
          devices.some(
            (d) =>
              d.name.toLowerCase() === ticket.deviceRequested.toLowerCase() &&
              d.assignedTo === ticket.userId
          )

        if (!alreadyProvisioned) {
          // Check if an existing unassigned inventory item matches
          const existingUnassigned = devices.find(
            (d) =>
              d.name.toLowerCase() === ticket.deviceRequested.toLowerCase() &&
              (!d.assignedTo || d.assignedTo === "unassigned")
          )

          if (existingUnassigned) {
            provisionedDeviceId = existingUnassigned.id
            await assignDevice(existingUnassigned.id, ticket.userId)
          } else {
            // Provision brand new hardware in inventory
            const newDevId = `d-${Date.now()}`
            const devType = inferDeviceType(ticket.deviceRequested, ticket.reason)
            const newDevice: Device = {
              id: newDevId,
              name: ticket.deviceRequested,
              model: ticket.deviceRequested.slice(0, 40),
              type: devType,
              serialNumber: `SN-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
              assetTag: `TAG-${Math.floor(1000 + Math.random() * 9000)}`,
              status: "assigned",
              assignedTo: ticket.userId,
              purchaseDate: new Date().toISOString().slice(0, 10),
              warrantyExpirationDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
              location: requesterLocation,
              notes: `Approved via Ticket #${ticket.id}. ${ticket.productUrl ? `Product URL: ${ticket.productUrl}` : ""}`,
            }

            // 1. Save to Firestore 'devices' collection
            try {
              await setDoc(doc(db, "devices", newDevId), newDevice)
            } catch (err) {
              console.warn("Error saving approved device to Firestore:", err)
            }

            // 2. Update local devices state
            const nextDevices = [newDevice, ...devices.filter((d) => d.id !== newDevId)]
            setDevices(nextDevices)

            // 3. Track device in User document & subcollection in Firestore and local state
            await syncUserDevicesInFirestore(ticket.userId, nextDevices)

            provisionedDeviceId = newDevId

            // 4. Log Device Created activity
            await logActivity({
              actionType: "DEVICE_CREATED",
              entityType: "device",
              entityId: newDevId,
              entityName: newDevice.name,
              details: {
                summary: `${currentUser?.name || "Admin"} approved ticket #${ticket.id} and provisioned ${newDevice.name} into inventory for ${requester?.name || "User"}`,
                ticketId: ticket.id,
              },
            })
          }
        }
      }

      // 1. Update Firestore ticket document
      try {
        const ticketPayload: Record<string, any> = {
          status,
          updatedAt: new Date().toISOString(),
        }
        if (status === "approved" && provisionedDeviceId) {
          ticketPayload.approvedDeviceId = provisionedDeviceId
          ticketPayload.approvedAt = new Date().toISOString()
          ticketPayload.approvedBy = currentUser?.name || "Admin"
        }
        await updateDoc(doc(db, "tickets", ticketId), ticketPayload)
      } catch (err) {
        console.warn("Error updating ticket status in Firestore:", err)
      }

      // 2. Optimistic local state update
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status,
                approvedDeviceId: provisionedDeviceId || t.approvedDeviceId,
              }
            : t
        )
      )

      // 3. Activity Log
      await logActivity({
        actionType: "TICKET_STATUS_CHANGED",
        entityType: "ticket",
        entityId: ticketId,
        entityName: ticket.deviceRequested,
        details: {
          previousStatus: ticket.status,
          newStatus: status,
          summary: `${currentUser?.name || "Admin"} marked ticket for ${ticket.deviceRequested} as ${status.toUpperCase()}`,
        },
      })

      // 4. Notification to user
      await addNotification({
        title: status === "approved" ? "Request Approved & Added to Inventory" : "Request Updated",
        message:
          status === "approved"
            ? `Your request for ${ticket.deviceRequested} was approved and added to your assigned equipment in Inventory.`
            : `Your request for ${ticket.deviceRequested} was marked as ${status}.`,
        type: status === "approved" ? "ticket_approved" : "ticket_status",
        role: "user",
        targetUserId: ticket.userId,
      })
    },
    [currentUser, tickets, devices, users, assignDevice, syncUserDevicesInFirestore, logActivity, addNotification]
  )

  const replyToTicket = useCallback(
    async (ticketId: string, content: string): Promise<void> => {
      if (!currentUser || !content.trim()) return
      const ticket = tickets.find((t) => t.id === ticketId)
      if (!ticket) return

      const newMessage: TicketMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderRole: currentUser.role,
        content: content.trim(),
        createdAt: new Date().toISOString(),
      }

      const isSenderAdmin = currentUser.role === "admin"
      const updatedMessages = [...(ticket.messages || []), newMessage]
      const updatedTicketData: Ticket = {
        ...ticket,
        messages: updatedMessages,
        replyCount: updatedMessages.length,
        lastReplyAt: newMessage.createdAt,
        lastReplyBy: currentUser.name,
        lastReplyRole: currentUser.role,
        lastReplyPreview: content.length > 80 ? `${content.slice(0, 77)}...` : content,
        updatedAt: new Date().toISOString(),
        ...(isSenderAdmin
          ? { adminLastReadAt: newMessage.createdAt }
          : { userLastReadAt: newMessage.createdAt }),
      }

      // 1. Update Firestore ticket document in "tickets" collection
      try {
        await setDoc(doc(db, "tickets", ticketId), updatedTicketData, { merge: true })
      } catch (err) {
        console.warn("Error saving ticket reply in Firestore:", err)
      }

      // 2. Also persist individual reply into subcollection tickets/{ticketId}/messages
      try {
        await setDoc(doc(db, "tickets", ticketId, "messages", newMessage.id), newMessage, { merge: true })
      } catch (err) {
        console.warn("Error saving ticket reply in subcollection:", err)
      }

      // 3. Optimistic local state update
      setTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? updatedTicketData : t))
      )

      // 4. Activity Log: "TICKET_REPLIED"
      await logActivity({
        actionType: "TICKET_REPLIED",
        entityType: "ticket",
        entityId: ticketId,
        entityName: ticket.deviceRequested,
        details: {
          replyId: newMessage.id,
          replyBy: currentUser.name,
          role: currentUser.role,
          messagePreview: content.length > 60 ? `${content.slice(0, 60)}...` : content,
          summary: `${currentUser.name} (${currentUser.role}) replied to ticket #${ticketId} for ${ticket.deviceRequested}`,
          replyCount: updatedMessages.length,
          lastReplyAt: newMessage.createdAt,
        },
      })

      // 5. Notification to target party
      await addNotification({
        title: isSenderAdmin ? "New Reply from Admin" : "New Reply on Ticket",
        message: `${currentUser.name}: ${content.length > 50 ? content.slice(0, 47) + "..." : content}`,
        type: "ticket_reply",
        role: isSenderAdmin ? "user" : "admin",
        targetUserId: isSenderAdmin ? ticket.userId : undefined,
        ticketId: ticket.id,
      })
    },
    [currentUser, tickets, logActivity, addNotification]
  )

  const markTicketMessagesAsRead = useCallback(
    async (ticketId: string): Promise<void> => {
      if (!currentUser) return
      const ticket = tickets.find((t) => t.id === ticketId)
      if (!ticket) return

      const now = new Date().toISOString()
      const isAdmin = currentUser.role === "admin"
      const readField = isAdmin ? "adminLastReadAt" : "userLastReadAt"

      // Check if already up-to-date
      const currentReadTime = isAdmin ? ticket.adminLastReadAt : ticket.userLastReadAt
      const latestMsgFromList = ticket.messages?.length
        ? ticket.messages[ticket.messages.length - 1].createdAt
        : undefined
      const lastMsgTime = latestMsgFromList || ticket.lastReplyAt || ticket.createdAt
      if (currentReadTime && new Date(currentReadTime) >= new Date(lastMsgTime)) {
        return // Already read
      }

      // 1. Update Firestore ticket document in backend
      try {
        await setDoc(doc(db, "tickets", ticketId), { [readField]: now }, { merge: true })
      } catch (err) {
        console.warn("Error marking ticket messages as read in Firestore:", err)
      }

      // 2. Optimistic local state update
      setTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? { ...t, [readField]: now } : t))
      )

      // 3. Also mark matching notifications as read
      const unreadTicketNotifs = notifications.filter(
        (n) =>
          n.ticketId === ticketId &&
          !n.read &&
          (isAdmin ? n.role === "admin" : n.targetUserId === currentUser.id)
      )
      for (const notif of unreadTicketNotifs) {
        markNotificationRead(notif.id).catch(() => {})
      }
    },
    [currentUser, tickets, notifications, markNotificationRead]
  )

  // -------------------------------------------------------------
  // Spending Management
  // -------------------------------------------------------------
  const updateSpending = useCallback(
    async (year: string, monthlySpending: number[], annualBudget?: number): Promise<void> => {
      const existing = spendingRecords.find((s) => s.year === year)
      const updated: SpendingRecord = {
        year,
        monthlySpending,
        annualBudget: annualBudget !== undefined ? annualBudget : (existing?.annualBudget ?? 84000),
        updatedAt: new Date().toISOString(),
      }

      try {
        await setDoc(doc(db, "spending", year), updated, { merge: true })
      } catch (err) {
        console.warn("Error saving spending to Firestore:", err)
      }

      setSpendingRecords((prev) => {
        const idx = prev.findIndex((s) => s.year === year)
        if (idx >= 0) {
          const next = [...prev]
          next[idx] = updated
          return next
        }
        return [...prev, updated]
      })
    },
    [spendingRecords]
  )

  // -------------------------------------------------------------
  // Manual Full Sync Trigger (Pushes Users, Rooms, Devices to Firebase)
  // -------------------------------------------------------------
  const syncAllToFirestore = useCallback(async (): Promise<{ success: boolean; message: string }> => {
    try {
      // 1. Sync all users & subcollections to both "Users" and "users"
      for (const u of users) {
        const uDoc = {
          id: u.id,
          name: u.name,
          username: u.username,
          email: u.email,
          role: u.role,
          department: u.department,
          title: u.title,
          location: u.location,
          status: u.status || "active",
          assignedDevices: u.assignedDevices || [],
          assignedDeviceIds: u.assignedDeviceIds || [],
          deviceCount: u.deviceCount || (u.assignedDevices?.length ?? 0),
          updatedAt: new Date().toISOString(),
        }
        await setDoc(doc(db, "users", u.id), uDoc, { merge: true })

        if (u.assignedDevices?.length) {
          for (const dev of u.assignedDevices) {
            await setDoc(doc(db, "users", u.id, "devices", dev.id), dev, { merge: true })
          }
        }
      }

      // 2. Sync all office rooms to "officeFormat"
      for (const r of rooms) {
        await setDoc(doc(db, "officeFormat", r.id), r, { merge: true })
      }

      // 3. Sync all devices
      for (const d of devices) {
        await setDoc(doc(db, "devices", d.id), d, { merge: true })
      }

      // 4. Sync all tickets with replies and messages subcollection
      for (const t of tickets) {
        await setDoc(doc(db, "tickets", t.id), t, { merge: true })
        if (t.messages?.length) {
          for (const msg of t.messages) {
            await setDoc(doc(db, "tickets", t.id, "messages", msg.id), msg, { merge: true })
          }
        }
      }

      // 5. Sync initial/current spending records
      for (const s of spendingRecords) {
        await setDoc(doc(db, "spending", s.year), s, { merge: true })
      }

      return {
        success: true,
        message: `Successfully synchronized ${users.length} users, ${rooms.length} office format rooms, ${tickets.length} tickets, and ${devices.length} devices to Firebase!`,
      }
    } catch (err: any) {
      console.error("Manual Firestore sync failed:", err)
      return {
        success: false,
        message: err?.message || "Failed to push data to Firebase. Please verify Firestore rules.",
      }
    }
  }, [users, rooms, devices, tickets, spendingRecords])

  const value = useMemo<StoreValue>(
    () => ({
      currentUser,
      users,
      devices,
      rooms,
      tickets,
      spendingRecords,
      notifications,
      activityLogs,
      theme,
      markNotificationRead,
      markAllNotificationsRead,
      toggleTheme,
      login,
      logout,
      updateDevice,
      deleteDevice,
      updateUser,
      createUser,
      resetPassword,
      addDevice,
      assignDevice,
      unassignDevice,
      assignmentEvents,
      assignDeviceToRoom,
      createRoom,
      updateRoom,
      deleteRoom,
      deleteFloor,
      addTicket,
      setTicketStatus,
      replyToTicket,
      markTicketMessagesAsRead,
      updateSpending,
      logActivity,
      logAiSearch,
      addNotification,
      syncAllToFirestore,
      selectedDeviceForModal,
      setSelectedDeviceForModal,
      selectedUserForModal,
      setSelectedUserForModal,
      selectedTicketForChat,
      setSelectedTicketForChat,
    }),
    [
      currentUser,
      users,
      devices,
      rooms,
      tickets,
      spendingRecords,
      notifications,
      activityLogs,
      theme,
      markNotificationRead,
      markAllNotificationsRead,
      toggleTheme,
      login,
      logout,
      updateDevice,
      deleteDevice,
      updateUser,
      createUser,
      resetPassword,
      addDevice,
      assignDevice,
      unassignDevice,
      assignmentEvents,
      assignDeviceToRoom,
      createRoom,
      updateRoom,
      deleteRoom,
      deleteFloor,
      addTicket,
      setTicketStatus,
      replyToTicket,
      markTicketMessagesAsRead,
      updateSpending,
      logActivity,
      logAiSearch,
      addNotification,
      syncAllToFirestore,
      selectedDeviceForModal,
      selectedUserForModal,
      selectedTicketForChat,
    ]
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error("useStore must be used within StoreProvider")
  return ctx
}
