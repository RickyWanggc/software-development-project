"use client"

import { useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import { initials } from "@/lib/device-ui"
import type { User } from "@/lib/types"
import { SearchBar } from "./search-bar"
import { UserDetail } from "./user-detail"
import { ChevronRight, Laptop } from "lucide-react"

export function UsersPage() {
  const { users, devices } = useStore()
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<User | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return users
    return users.filter((u) =>
      [u.name, u.email, u.department, u.title, u.role]
        .join(" ")
        .toLowerCase()
        .includes(q),
    )
  }, [users, query])

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
        <p className="text-sm text-muted-foreground">
          {users.length} people · open a profile to view and assign devices
        </p>
      </header>

      <div className="max-w-md">
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Search users by name, email, department…"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {filtered.map((user, i) => {
          const count = devices.filter((d) => d.assignedTo === user.id).length
          return (
            <button
              key={user.id}
              onClick={() => setSelected(user)}
              style={{ animationDelay: `${Math.min(i * 30, 300)}ms` }}
              className="animate-mac-fade-in mac-shadow group flex items-center gap-3.5 rounded-2xl border border-border/70 bg-card p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.99]"
            >
              <div className="flex size-12 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary">
                {initials(user.name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="truncate font-medium">{user.name}</h3>
                  <span className="shrink-0 rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-medium capitalize text-secondary-foreground">
                    {user.role}
                  </span>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {user.title} · {user.department}
                </p>
                <span className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Laptop className="size-3.5" />
                  {count} device{count === 1 ? "" : "s"}
                </span>
              </div>
              <ChevronRight className="size-4.5 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5" />
            </button>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
          No users match &ldquo;{query}&rdquo;.
        </div>
      )}

      {selected && <UserDetail user={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
