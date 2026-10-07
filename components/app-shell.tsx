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
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar page={page} onNavigate={setPage} />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-6xl justify-end px-6 pt-5 md:px-10">
          <NotificationCenter onNavigate={setPage} />
        </div>
        <div key={page} className="animate-mac-fade-in mx-auto max-w-6xl px-6 py-8 md:px-10">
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
