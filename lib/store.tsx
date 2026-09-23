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
import type { AssignmentEvent, Device, Notification, Ticket, TicketAttachment, TicketPriority, TicketSeverity, TicketStatus, User, Role } from "./types"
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
  setDoc,
  collection,
  onSnapshot,
} from "firebase/firestore"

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
  login: (username: string, password: string) => Promise<boolean>
  logout: () => Promise<void>
  updateDevice: (device: Device) => void
  updateUser: (user: User) => void
  createUser: (user: Omit<User, "id">) => Promise<boolean>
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

  // Listen to Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          // Check both "Users" and "users" in Firestore
          let userDoc = await getDoc(doc(db, "Users", fbUser.uid))
          if (!userDoc.exists()) {
            userDoc = await getDoc(doc(db, "users", fbUser.uid))
          }

          let userData = userDoc.exists() ? userDoc.data() : null

          // Default fallback if not found in Firestore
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
              await setDoc(doc(db, "Users", fbUser.uid), userData)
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
          }
          setCurrentUser(mappedUser)
        } catch (err) {
          console.error("Error loading user profile:", err)
        }
      } else {
        // Only clear if current session is not a mock user (which starts with 'u-')
        setCurrentUser((curr) => (curr && !curr.id.startsWith("u-") ? null : curr))
      }
    })

    return () => unsubscribe()
  }, [])

  // Sync users list with Firestore Users collection
  useEffect(() => {
    const unsubUsers = onSnapshot(
      collection(db, "Users"),
      (snapshot) => {
        if (!snapshot.empty) {
          const firestoreUsers: User[] = snapshot.docs.map((d) => {
            const data = d.data()
            const rawRole = data.role || data.Role || "user"
            const role = (String(rawRole).toLowerCase() === "admin" ? "admin" : "user") as Role
            return {
              id: d.id,
              name: data.name || data.email?.split("@")[0] || "User",
              username: data.username || data.email?.split("@")[0] || "user",
              password: "",
              role,
              status: data.status || "active",
              email: data.email || "",
              department: data.department || "IT",
              title: data.title || (role === "admin" ? "Administrator" : "Staff"),
              location: data.location || "Main Office",
            }
          })

          setUsers((prev) => {
            const merged = [...prev]
            for (const fu of firestoreUsers) {
              const idx = merged.findIndex(
                (u) => u.id === fu.id || (u.email && fu.email && u.email.toLowerCase() === fu.email.toLowerCase())
              )
              if (idx >= 0) {
                merged[idx] = { ...merged[idx], ...fu }
              } else {
                merged.push(fu)
              }
            }
            return merged
          })
        }
      },
      (error) => {
        console.warn("Firestore Users listener note:", error)
      }
    )

    return () => unsubUsers()
  }, [])

  const login = useCallback(
    async (usernameOrEmail: string, password: string): Promise<boolean> => {
      const input = usernameOrEmail.trim()

      // 1. Try Firebase Auth if input contains '@'
      if (input.includes("@")) {
        try {
          await signInWithEmailAndPassword(auth, input, password)
          return true
        } catch (err: any) {
          console.error("Firebase signIn error:", err?.message || err)
          return false
        }
      }

      // 2. Fallback to mock demo accounts (e.g. 'admin'/'admin', 'user'/'user')
      const match = users.find(
        (u) =>
          u.status !== "inactive" &&
          u.username.toLowerCase() === input.toLowerCase() &&
          u.password === password,
      )
      if (match) {
        setCurrentUser(match)
        return true
      }

      // 3. Username mapped to Firestore email
      const matchedWithEmail = users.find(
        (u) => u.username.toLowerCase() === input.toLowerCase() && u.email
      )
      if (matchedWithEmail?.email) {
        try {
          await signInWithEmailAndPassword(auth, matchedWithEmail.email, password)
          return true
        } catch {
          // fallback failed
        }
      }

      return false
    },
    [users],
  )

  const logout = useCallback(async () => {
    try {
      await signOut(auth)
    } catch (err) {
      console.error("Error signing out:", err)
    }
    setCurrentUser(null)
  }, [])

  const createUser = useCallback(
    async (user: Omit<User, "id">): Promise<boolean> => {
      if (currentUser?.role !== "admin") return false
      if (
        users.some(
          (item) =>
            item.username.toLowerCase() === user.username.trim().toLowerCase() ||
            item.email.toLowerCase() === user.email.trim().toLowerCase(),
        )
      ) {
        return false
      }

      try {
        // Use a secondary auth instance so current admin does not get signed out
        const secondaryApp =
          getApps().find((a) => a.name === "SecondaryAuth") ||
          initializeApp(firebaseConfig, "SecondaryAuth")
        const secondaryAuth = getAuth(secondaryApp)

        const tempPass = user.password || "welcome123"
        const cred = await createUserWithEmailAndPassword(secondaryAuth, user.email.trim(), tempPass)
        const newUid = cred.user.uid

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

        await setDoc(doc(db, "Users", newUid), docData)
        await signOut(secondaryAuth)

        setUsers((prev) => [...prev, { ...user, id: newUid, status: user.status ?? "active" }])
        return true
      } catch (err: any) {
        console.warn("Firebase Auth account creation fallback:", err?.message || err)
        setUsers((prev) => [...prev, { ...user, id: `u-${Date.now()}`, status: user.status ?? "active" }])
        return true
      }
    },
    [currentUser, users],
  )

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
