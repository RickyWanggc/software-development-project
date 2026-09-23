"use client"

import { useState } from "react"
import { useStore } from "@/lib/store"
import { Boxes, Lock, User2, ArrowRight, KeyRound, Loader2 } from "lucide-react"
import { auth } from "@/lib/firebase"
import { sendPasswordResetEmail } from "firebase/auth"

export function LoginScreen() {
  const { login, resetPassword } = useStore()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)
  const [recoveryOpen, setRecoveryOpen] = useState(false)
  const [recovery, setRecovery] = useState({ username: "", email: "" })
  const [recoveryMessage, setRecoveryMessage] = useState("")

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(false)
    try {
      const ok = await login(username, password)
      if (!ok) setError(true)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  function quickFill(u: string, p: string) {
    setUsername(u)
    setPassword(p)
    setError(false)
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      {/* macOS-style gradient wallpaper */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(120% 120% at 15% 10%, oklch(0.7 0.16 255 / 0.55), transparent 55%), radial-gradient(120% 120% at 85% 90%, oklch(0.72 0.15 320 / 0.45), transparent 55%), linear-gradient(160deg, oklch(0.85 0.05 250), oklch(0.78 0.06 280))",
        }}
      />

      <div className="animate-mac-scale-in mac-glass-strong mac-shadow-lg w-full max-w-sm rounded-[1.6rem] border border-white/40 p-8">
        <div className="flex flex-col items-center text-center">
          <div className="mac-shadow flex size-16 items-center justify-center rounded-[1.1rem] bg-primary text-primary-foreground">
            <Boxes className="size-8" />
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-foreground">
            IT Inventory Tracker
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in to manage your organization&apos;s devices.
          </p>
        </div>

        <form onSubmit={submit} className="mt-7 flex flex-col gap-3">
          <label className="flex items-center gap-2.5 rounded-xl border border-border bg-card/70 px-3.5 py-3 transition-shadow focus-within:ring-2 focus-within:ring-ring">
            <User2 className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={username}
              onChange={(e) => {
                setUsername(e.target.value)
                setError(false)
              }}
              placeholder="Email or Username"
              autoComplete="username email"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </label>

          <label className="flex items-center gap-2.5 rounded-xl border border-border bg-card/70 px-3.5 py-3 transition-shadow focus-within:ring-2 focus-within:ring-ring">
            <Lock className="size-4 shrink-0 text-muted-foreground" />
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setError(false)
              }}
              placeholder="Password"
              autoComplete="current-password"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </label>

          {error && (
            <p className="text-center text-sm text-destructive">
              Incorrect email, username, or password.
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mac-shadow group mt-1 flex items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-medium text-primary-foreground transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Signing In...
              </>
            ) : (
              <>
                Sign In
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        </form>

        <button type="button" onClick={() => { setRecoveryOpen(!recoveryOpen); setRecoveryMessage("") }} className="mt-4 w-full text-center text-xs font-medium text-primary hover:underline"><KeyRound className="mr-1 inline size-3.5" />Forgot password?</button>

        {recoveryOpen && (
          <form
            onSubmit={async (event) => {
              event.preventDefault()
              if (recovery.email.includes("@")) {
                try {
                  await sendPasswordResetEmail(auth, recovery.email.trim())
                  setRecoveryMessage("Password reset email sent! Check your inbox.")
                  return
                } catch {
                  // Fall back to local reset
                }
              }
              const ok = resetPassword(recovery.username, recovery.email)
              setRecoveryMessage(ok ? "Password reset. Use temporary password: welcome123" : "Could not find an account with that email/username.")
            }}
            className="mt-4 flex flex-col gap-2 rounded-2xl border border-border bg-card/60 p-3"
          >
            <p className="text-xs font-medium">Account recovery</p>
            <input placeholder="Username (optional)" value={recovery.username} onChange={(event) => setRecovery({ ...recovery, username: event.target.value })} className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none" />
            <input required type="email" placeholder="Email address" value={recovery.email} onChange={(event) => setRecovery({ ...recovery, email: event.target.value })} className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none" />
            <button className="rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground">Send Reset Link</button>
            {recoveryMessage && <p className="text-xs text-muted-foreground">{recoveryMessage}</p>}
          </form>
        )}

        <div className="mt-6 border-t border-border/60 pt-4">
          <p className="mb-2 text-center text-xs text-muted-foreground">
            Quick accounts — tap to fill
          </p>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => quickFill("rwang1@ggc.edu", "")}
              className="rounded-lg border border-primary/20 bg-primary/10 px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
            >
              Ricky (Admin) - rwang1@ggc.edu
            </button>
            <div className="flex gap-2">
              <button
                onClick={() => quickFill("admin", "admin")}
                className="flex-1 rounded-lg bg-card/70 px-3 py-2 text-xs font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                Demo Admin
              </button>
              <button
                onClick={() => quickFill("user", "user")}
                className="flex-1 rounded-lg bg-card/70 px-3 py-2 text-xs font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                Demo User
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
