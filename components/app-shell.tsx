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
import { Boxes, Menu } from "lucide-react"

export function AppShell() {
  const {
    currentUser,
    selectedDeviceForModal,
    setSelectedDeviceForModal,
    selectedUserForModal,
    setSelectedUserForModal,
  } = useStore()

  const [page, setPage] = useState<Page>(() =>
    currentUser?.role === "admin" ? "dashboard" : "inventory"
  )
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Keep role-specific pages inaccessible even if a stale navigation state remains.
  useEffect(() => {
    const adminOnlyPage =
      page === "dashboard" ||
      page === "activity-center" ||
      page === "ai-usage" ||
      page === "tickets" ||
      page === "users" ||
      page === "spending"

    const userOnlyPage = page === "product-finder" || page === "request-device"

    if (adminOnlyPage && currentUser?.role !== "admin") {
      setPage("inventory")
    } else if (userOnlyPage && currentUser?.role === "admin") {
      setPage("dashboard")
    }
  }, [page, currentUser])

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background md:flex-row">
      {/* Responsive Sidebar (Desktop Static + Mobile Slide-over) */}
      <Sidebar
        page={page}
        onNavigate={setPage}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile Top Navigation Bar (Visible only on screens < md) */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-sidebar-border bg-background/80 px-4 backdrop-blur-md md:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex size-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
              aria-label="Open mobile navigation menu"
            >
              <Menu className="size-5" />
            </button>

            <div className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Boxes className="size-4" />
              </div>
              <span className="text-sm font-semibold tracking-tight text-foreground">Asset Management</span>
            </div>
          </div>

          <NotificationCenter onNavigate={setPage} />
        </header>

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto">
          {/* Desktop Notification Header (Visible only on md+) */}
          <div className="mx-auto hidden max-w-6xl justify-end px-6 pt-5 md:flex md:px-10">
            <NotificationCenter onNavigate={setPage} />
          </div>

          {/* Page Container with mobile-optimized padding */}
          <div
            key={page}
            className="animate-mac-fade-in mx-auto max-w-6xl px-3.5 py-4 sm:px-6 sm:py-6 md:px-10 md:py-8"
          >
            {page === "dashboard" && currentUser?.role === "admin" && (
              <AdminDashboard onNavigate={setPage} />
            )}
            {page === "inventory" && <InventoryPage />}
            {page === "activity-center" && currentUser?.role === "admin" && <ActivityCenterPage />}
            {page === "ai-usage" && currentUser?.role === "admin" && <AiUsagePage />}
            {page === "notifications" && <NotificationsPage />}
            {page === "product-finder" && <ProductFinder />}
            {page === "request-device" && <TicketForm />}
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
    </div>
  )
}
