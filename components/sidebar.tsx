"use client"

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
} from "lucide-react"

export type Page =
  | "dashboard"
  | "inventory"
  | "activity-center"
  | "ai-usage"
  | "notifications"
  | "tickets"
  | "spending"
  | "users"
  | "product-finder"
  | "request-device"
  | "profile"

const navItems: { id: Page; label: string; icon: typeof HardDrive; adminOnly?: boolean; userOnly?: boolean }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, adminOnly: true },
  { id: "inventory", label: "Inventory", icon: HardDrive },
  { id: "activity-center", label: "Activity Center", icon: Activity, adminOnly: true },
  { id: "ai-usage", label: "AI Usage", icon: Sparkles, adminOnly: true },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "tickets", label: "Tickets", icon: Ticket, adminOnly: true },
  { id: "spending", label: "Spending", icon: BarChart3, adminOnly: true },
  { id: "users", label: "Team Members", icon: Users, adminOnly: true },
  { id: "product-finder", label: "AI Product Finder", icon: Sparkles, userOnly: true },
  { id: "request-device", label: "Request a Device", icon: ClipboardPlus, userOnly: true },
  { id: "profile", label: "Profile", icon: UserCircle },
]

export function Sidebar({
  page,
  onNavigate,
}: {
  page: Page
  onNavigate: (p: Page) => void
}) {
  const { currentUser, tickets, notifications, theme, toggleTheme, logout } = useStore()
  const isAdmin = currentUser?.role === "admin"
  const openTickets = tickets.filter((t) => t.status === "open").length

  const unreadNotifs = notifications.filter((n) => {
    if (!isAdmin) {
      if (n.role === "admin") return false
      if (n.targetUserId && n.targetUserId !== currentUser?.id) return false
    }
    return !n.read
  }).length

  return (
    <aside className="mac-glass flex w-60 shrink-0 flex-col border-r border-sidebar-border">
      <div className="flex items-center gap-2.5 px-5 pb-4 pt-6">
        <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <Boxes className="size-5" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-sidebar-foreground">Asset Management</p>
          <p className="text-[11px] text-muted-foreground">IT Inventory & Audit</p>
        </div>
      </div>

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
                onClick={() => onNavigate(item.id)}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50"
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

                {item.id === "notifications" && unreadNotifs > 0 && (
                  <span className="flex min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[11px] font-semibold text-white">
                    {unreadNotifs}
                  </span>
                )}
              </button>
            )
          })}
      </nav>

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
          onClick={() => onNavigate("profile")}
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
          onClick={logout}
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <LogOut className="size-4.5 text-muted-foreground" />
          Sign Out
        </button>
      </div>
    </aside>
  )
}
