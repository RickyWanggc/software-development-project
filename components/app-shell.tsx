"use client"

import { useEffect, useState } from "react"
import { useStore } from "@/lib/store"
import { Sidebar, type Page } from "./sidebar"
import { InventoryPage } from "./inventory-page"
import { ProfilePage } from "./profile-page"
import { TicketsPage } from "./tickets-page"
import { ProductFinder } from "./product-finder"
import { TicketForm } from "./ticket-form"
import { UsersPage } from "./users-page"
import { SpendingTracker } from "./spending-tracker"
import { NotificationCenter } from "./notification-center"
import { AdminDashboard } from "./admin-dashboard"
import { ActivityCenterPage } from "./activity-center-page"
import { AiUsagePage } from "./ai-usage-page"
import { NotificationsPage } from "./notifications-page"
import { DeviceDetail } from "./device-detail"
import { UserDetail } from "./user-detail"
import { TicketChatModal } from "./ticket-chat-modal"
import { UserChatPage } from "./user-chat-page"
import { OfficeFormatPage } from "./office-format-page"
import { Boxes, Menu } from "lucide-react"

export function AppShell() {
  const {
    currentUser,
    tickets,
    selectedDeviceForModal,
    setSelectedDeviceForModal,
    selectedUserForModal,
    setSelectedUserForModal,
    selectedTicketForChat,
    setSelectedTicketForChat,
  } = useStore()

  const [page, setPage] = useState<Page>(() =>
    currentUser?.role === "admin" ? "dashboard" : "inventory"
  )
  const [menuOpen, setMenuOpen] = useState(false)

  // Keep role-specific pages inaccessible even if a stale navigation state remains.
  useEffect(() => {
    const adminOnlyPage =
      page === "dashboard" ||
      page === "activity-center" ||
      page === "ai-usage" ||
      page === "tickets" ||
      page === "users" ||
      page === "spending"

    const userOnlyPage = page === "request-device" || page === "chat"

    if (adminOnlyPage && currentUser?.role !== "admin") {
      setPage("inventory")
    } else if (userOnlyPage && currentUser?.role === "admin") {
      setPage("dashboard")
    }
  }, [page, currentUser])

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      {/* Universal Top Header with Menu Button (Visible on ALL screen sizes) */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-sidebar-border bg-background/80 px-3 sm:px-4 backdrop-blur-md z-30">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex size-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95 cursor-pointer"
            aria-label="Open menu"
            title="Open menu"
          >
            <Menu className="size-5" />
          </button>

          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <Boxes className="size-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-foreground">Asset Management</span>
          </div>

          {/* Current Page Pill (Desktop) */}
          <div className="hidden sm:flex items-center gap-1.5 ml-2 pl-3 border-l border-border/60">
            <span className="size-1.5 rounded-full bg-primary" />
            <span className="text-xs font-medium text-muted-foreground capitalize">
              {page === "activity-center"
                ? "Activity Center"
                : page === "ai-usage"
                ? "AI Usage"
                : page === "office-format"
                ? "Office Format"
                : page === "product-finder"
                ? "AI Product Finder"
                : page === "request-device"
                ? "Request a Device"
                : page === "chat"
                ? "Admin Chat"
                : page}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <NotificationCenter onNavigate={setPage} />
        </div>
      </header>

      {/* Main Area: Sidebar + Scrollable Page Body */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          page={page}
          onNavigate={setPage}
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
        />

        <main className="flex-1 overflow-y-auto">
          <div
            key={page}
            className="animate-mac-fade-in mx-auto max-w-6xl px-3.5 py-4 sm:px-6 sm:py-6 md:px-10 md:py-8"
          >
            {page === "dashboard" && currentUser?.role === "admin" && (
              <AdminDashboard onNavigate={setPage} />
            )}
            {page === "inventory" && <InventoryPage />}
            {page === "office-format" && <OfficeFormatPage />}
            {page === "activity-center" && currentUser?.role === "admin" && <ActivityCenterPage />}
            {page === "ai-usage" && currentUser?.role === "admin" && <AiUsagePage />}
            {page === "notifications" && <NotificationsPage />}
            {page === "product-finder" && <ProductFinder />}
            {page === "request-device" && <TicketForm />}
            {page === "chat" && <UserChatPage />}
            {page === "profile" && <ProfilePage />}
            {page === "tickets" && currentUser?.role === "admin" && <TicketsPage />}
            {page === "users" && currentUser?.role === "admin" && <UsersPage />}
            {page === "spending" && currentUser?.role === "admin" && <SpendingTracker />}
          </div>
        </main>
      </div>

      {/* Global Modals triggered from Activity Center or Dashboard */}
      {selectedDeviceForModal && (
        <DeviceDetail
          device={selectedDeviceForModal}
          onClose={() => setSelectedDeviceForModal(null)}
        />
      )}
      {selectedUserForModal && (
        <UserDetail
          user={selectedUserForModal}
          onClose={() => setSelectedUserForModal(null)}
        />
      )}
      {selectedTicketForChat && (
        <TicketChatModal
          ticket={
            tickets.find((t) => t.id === selectedTicketForChat.id) ||
            selectedTicketForChat
          }
          onClose={() => setSelectedTicketForChat(null)}
        />
      )}
    </div>
  )
}
