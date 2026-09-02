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

export function AppShell() {
  const { currentUser } = useStore()
  const [page, setPage] = useState<Page>("inventory")

  // Keep role-specific pages inaccessible even if a stale navigation state remains.
  useEffect(() => {
    const adminOnlyPage = page === "tickets" || page === "users"
    const userOnlyPage = page === "product-finder" || page === "request-device"
    if ((adminOnlyPage && currentUser?.role !== "admin") || (userOnlyPage && currentUser?.role === "admin")) {
      setPage("inventory")
    }
  }, [page, currentUser])

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar page={page} onNavigate={setPage} />
      <main className="flex-1 overflow-y-auto">
        <div key={page} className="animate-mac-fade-in mx-auto max-w-5xl px-6 py-8 md:px-10">
          {page === "inventory" && <InventoryPage />}
          {page === "product-finder" && <ProductFinder />}
          {page === "request-device" && <TicketForm />}
          {page === "profile" && <ProfilePage />}
          {page === "tickets" && currentUser?.role === "admin" && <TicketsPage />}
          {page === "users" && currentUser?.role === "admin" && <UsersPage />}
        </div>
      </main>
    </div>
  )
}
