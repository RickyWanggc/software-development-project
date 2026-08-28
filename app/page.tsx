"use client"

import { StoreProvider, useStore } from "@/lib/store"
import { LoginScreen } from "@/components/login-screen"
import { AppShell } from "@/components/app-shell"

function Root() {
  const { currentUser } = useStore()
  return currentUser ? <AppShell /> : <LoginScreen />
}

export default function Home() {
  return (
    <StoreProvider>
      <Root />
    </StoreProvider>
  )
}
