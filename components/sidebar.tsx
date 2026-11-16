"use client"

import { useEffect } from "react"
import { useStore } from "@/lib/store"
import { initials } from "@/lib/device-ui"
import {
  Boxes,
  LayoutDashboard,
  BarChart3,
  HardDrive,
  UserCircle,
  Users,
  Ticket,
  Sparkles,
  ClipboardPlus,
  Activity,
  Bell,
  Moon,
  Sun,
  LogOut,
  Map,
  X,
  MessageSquare,
} from "lucide-react"

export type Page =
  | "dashboard"
  | "inventory"
  | "office-format"
  | "activity-center"
  | "ai-usage"
  | "notifications"
  | "tickets"
  | "spending"
  | "users"
  | "product-finder"
  | "request-device"
  | "profile"
  | "chat"

const navItems: { id: Page; label: string; icon: typeof HardDrive; adminOnly?: boolean; userOnly?: boolean }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, adminOnly: true },
  { id: "inventory", label: "Inventory", icon: HardDrive },
  { id: "office-format", label: "Office Format", icon: Map },
  { id: "activity-center", label: "Activity Center", icon: Activity, adminOnly: true },
  { id: "ai-usage", label: "AI Usage", icon: Sparkles, adminOnly: true },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "tickets", label: "Tickets", icon: Ticket, adminOnly: true },
  { id: "spending", label: "Spending", icon: BarChart3, adminOnly: true },
  { id: "users", label: "Team Members", icon: Users, adminOnly: true },
  { id: "product-finder", label: "AI Product Finder", icon: Sparkles },
  { id: "request-device", label: "Request a Device", icon: ClipboardPlus, userOnly: true },
  { id: "chat", label: "Admin Chat", icon: MessageSquare, userOnly: true },
  { id: "profile", label: "Profile", icon: UserCircle },
]

export function Sidebar({
  page,
  onNavigate,
  open,
  onClose,
}: {
  page: Page
  onNavigate: (p: Page) => void
  open: boolean
  onClose: () => void
}) {
  const { currentUser, tickets, notifications, theme, toggleTheme, logout } = useStore()
  const isAdmin = currentUser?.role === "admin"
  const openTickets = tickets.filter((t) => t.status === "open").length
  const myTickets = tickets.filter((t) => t.userId === currentUser?.id)
  const unreadChatCount = myTickets.reduce((acc, t) => {
    // When a device is approved, its chat is closed out and excluded from unread count
    if (t.status === "approved") return acc
    const unreadInTicket = (t.messages || []).filter((msg) => {
      if (msg.senderRole !== "admin") return false
      if (!t.userLastReadAt) return true
      return new Date(msg.createdAt).getTime() > new Date(t.userLastReadAt).getTime()
    }).length
    return acc + unreadInTicket
  }, 0)

  const unreadNotifs = notifications.filter((n) => {
    if (!isAdmin) {
      if (n.role === "admin") return false
      if (n.targetUserId && n.targetUserId !== currentUser?.id) return false
    }
    return !n.read
  }).length

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && open) {
        onClose()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, onClose])

  function handleNav(id: Page) {
    onNavigate(id)
    onClose()
  }

  const renderContent = (isMobileDrawer: boolean) => (
    <>
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 pb-4 pt-5">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Boxes className="size-5" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-sidebar-foreground">Asset Management</p>
            <p className="text-[11px] text-muted-foreground">IT Inventory & Audit</p>
          </div>
        </div>

        {/* Close Button */}
        {isMobileDrawer && (
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer active:scale-95"
            aria-label="Close menu"
          >
            <X className="size-5" />
          </button>
        )}
      </div>

      {/* Navigation Items */}
      <nav className="flex flex-1 flex-col gap-1 px-3 py-2 overflow-y-auto">
        {navItems
          .filter((item) => {
            if (item.adminOnly) return isAdmin
            if (item.userOnly && isAdmin) return false
            return true
          })
          .map((item) => {
            const active = page === item.id
            const Icon = item.icon
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50 active:scale-[0.99]"
                }`}
              >
                <Icon
                  className={`size-4.5 transition-colors ${
                    active ? "text-primary" : "text-muted-foreground group-hover:text-sidebar-foreground"
                  }`}
                />
                <span className="flex-1 text-left">{item.label}</span>

                {item.id === "tickets" && openTickets > 0 && (
                  <span className="flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                    {openTickets}
                  </span>
                )}

                {item.id === "chat" && unreadChatCount > 0 && (
                  <span className="flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground animate-pulse">
                    {unreadChatCount}
                  </span>
                )}

                {item.id === "notifications" && unreadNotifs > 0 && (
                  <span className="flex min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[11px] font-semibold text-white">
                    {unreadNotifs}
                  </span>
                )}
              </button>
            )
          })}
      </nav>

      {/* Footer controls: Theme, Profile, Sign out */}
      <div className="mt-auto flex flex-col gap-1 border-t border-sidebar-border px-3 py-3">
        <button
          onClick={toggleTheme}
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent/50"
        >
          {theme === "light" ? (
            <Moon className="size-4.5 text-muted-foreground" />
          ) : (
            <Sun className="size-4.5 text-muted-foreground" />
          )}
          {theme === "light" ? "Dark Mode" : "Light Mode"}
        </button>

        <button
          onClick={() => handleNav("profile")}
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-sidebar-accent/50"
        >
          <div className="flex size-8 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
            {currentUser ? initials(currentUser.name) : ""}
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-medium text-sidebar-foreground">
              {currentUser?.name}
            </p>
            <p className="truncate text-xs capitalize text-muted-foreground">
              {currentUser?.role}
            </p>
          </div>
        </button>

        <button
          onClick={() => {
            logout()
            onClose()
          }}
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <LogOut className="size-4.5 text-muted-foreground" />
          Sign Out
        </button>
      </div>
    </>
  )

  return (
    <>
      {/* Desktop Docked Sidebar (Always visible on desktop screens >= 1024px) */}
      <aside
        className="desktop-sidebar mac-glass shrink-0 flex-col border-r border-sidebar-border"
        aria-label="Desktop Navigation Sidebar"
      >
        <div className="flex w-60 h-full flex-col">
          {renderContent(false)}
        </div>
      </aside>

      {/* Universal Backdrop Overlay */}
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs transition-opacity animate-in fade-in duration-200 cursor-pointer"
          aria-hidden="true"
        />
      )}

      {/* Universal Slide-over Drawer (Works on full screen desktop, tablet, and mobile) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-full w-72 sm:w-80 max-w-[85vw] flex-col border-r border-sidebar-border mac-glass-strong shadow-2xl transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "-translate-x-full pointer-events-none"
        }`}
        aria-label="Navigation Drawer"
      >
        {renderContent(true)}
      </aside>
    </>
  )
}
