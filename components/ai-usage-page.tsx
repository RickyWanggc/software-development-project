"use client"

import { useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import {
  Sparkles,
  Search,
  Calendar,
  User as UserIcon,
  Layers,
  ArrowUpDown,
  Filter,
  X,
  Clock,
  ExternalLink,
} from "lucide-react"

export function AiUsagePage() {
  const { activityLogs, setSelectedUserForModal, users } = useStore()

  const [searchQuery, setSearchQuery] = useState("")
  const [selectedUserFilter, setSelectedUserFilter] = useState("all")
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "week" | "month">("all")

  // Extract all AI_SEARCH logs
  const aiLogs = useMemo(() => {
    return activityLogs.filter((log) => log.actionType === "AI_SEARCH")
  }, [activityLogs])

  const todayStr = new Date().toISOString().slice(0, 10)
  const totalSearches = aiLogs.length
  const searchesToday = aiLogs.filter((l) => l.timestamp.slice(0, 10) === todayStr).length

  // Filtered list
  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const now = new Date()

    return aiLogs.filter((log) => {
      // User filter
      if (selectedUserFilter !== "all") {
        if (log.userId !== selectedUserFilter && log.userName !== selectedUserFilter) {
          return false
        }
      }

      // Date filter
      if (dateFilter !== "all") {
        const logDate = new Date(log.timestamp)
        if (!isNaN(logDate.getTime())) {
          if (dateFilter === "today") {
            if (log.timestamp.slice(0, 10) !== todayStr) return false
          } else if (dateFilter === "week") {
            const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
            if (logDate < sevenDaysAgo) return false
          } else if (dateFilter === "month") {
            const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
            if (logDate < thirtyDaysAgo) return false
          }
        }
      }

      // Query & User search
      if (q) {
        const queryStr = log.details?.query || ""
        const pool = [log.userName, log.userEmail, queryStr].join(" ").toLowerCase()
        if (!pool.includes(q)) return false
      }

      return true
    })
  }, [aiLogs, searchQuery, selectedUserFilter, dateFilter, todayStr])

  // Unique search users count
  const uniqueUsersCount = useMemo(() => {
    const set = new Set(aiLogs.map((l) => l.userId || l.userName))
    return set.size
  }, [aiLogs])

  function formatDateTime(isoString: string) {
    try {
      const date = new Date(isoString)
      return (
        date.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) +
        " · " +
        date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      )
    } catch {
      return "Recently"
    }
  }

  function handleUserClick(userId: string, userName: string) {
    const found = users.find((u) => u.id === userId || u.name.toLowerCase() === userName.toLowerCase())
    if (found) {
      setSelectedUserForModal(found)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">AI Usage & Query Analytics</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 px-2.5 py-0.5 text-xs font-semibold text-violet-600">
              <Sparkles className="size-3.5" />
              AI Product Finder
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor equipment search queries, match results, and team member product lookups.
          </p>
        </div>
      </header>

      {/* Metric Cards */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="mac-shadow flex flex-col gap-1 rounded-2xl border border-border/70 bg-card p-4">
          <span className="text-xs font-medium text-muted-foreground">Total AI Searches</span>
          <p className="mt-1 text-2xl font-bold tracking-tight">{totalSearches}</p>
          <p className="text-[11px] text-muted-foreground">All time queries</p>
        </div>

        <div className="mac-shadow flex flex-col gap-1 rounded-2xl border border-border/70 bg-card p-4">
          <span className="text-xs font-medium text-muted-foreground">Searches Today</span>
          <p className="mt-1 text-2xl font-bold tracking-tight text-violet-600">{searchesToday}</p>
          <p className="text-[11px] text-muted-foreground">Queries in the last 24h</p>
        </div>

        <div className="mac-shadow flex flex-col gap-1 rounded-2xl border border-border/70 bg-card p-4">
          <span className="text-xs font-medium text-muted-foreground">Active AI Users</span>
          <p className="mt-1 text-2xl font-bold tracking-tight text-indigo-600">{uniqueUsersCount}</p>
          <p className="text-[11px] text-muted-foreground">Unique searchers</p>
        </div>

        <div className="mac-shadow flex flex-col gap-1 rounded-2xl border border-border/70 bg-card p-4">
          <span className="text-xs font-medium text-muted-foreground">Filtered Results</span>
          <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">{filteredLogs.length}</p>
          <p className="text-[11px] text-muted-foreground">Matches active query</p>
        </div>
      </section>

      {/* Search and Filters */}
      <section className="mac-shadow flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* Query search */}
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by query string, user name, or email…"
              className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-8 text-sm outline-none transition-all focus:ring-2 focus:ring-primary/30"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          {/* Date range filter */}
          <div>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as any)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="week">Past 7 Days</option>
              <option value="month">Past 30 Days</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-border/50 pt-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Filter className="size-3.5" />
            <span>Filter User:</span>
          </div>

          <select
            value={selectedUserFilter}
            onChange={(e) => setSelectedUserFilter(e.target.value)}
            className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="all">All Users</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>

          {(searchQuery || selectedUserFilter !== "all" || dateFilter !== "all") && (
            <button
              onClick={() => {
                setSearchQuery("")
                setSelectedUserFilter("all")
                setDateFilter("all")
              }}
              className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" />
              Reset
            </button>
          )}
        </div>
      </section>

      {/* Searchable and Filterable Table */}
      <section className="mac-shadow overflow-hidden rounded-3xl border border-border/70 bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="border-b border-border/60 bg-muted/30 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Search Query</th>
                <th className="px-5 py-3.5">Date & Time</th>
                <th className="px-5 py-3.5 text-center">Number of Results</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {filteredLogs.map((log) => {
                const queryText = log.details?.query || log.details?.summary || "Product search"
                const resultCount =
                  typeof log.details?.resultCount === "number" ? log.details.resultCount : 1

                return (
                  <tr key={log.id} className="transition-colors hover:bg-muted/30">
                    {/* User */}
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-7 items-center justify-center rounded-full bg-violet-500/10 text-xs font-semibold text-violet-600">
                          {log.userName ? log.userName.charAt(0).toUpperCase() : "U"}
                        </div>
                        <div>
                          <button
                            onClick={() => handleUserClick(log.userId, log.userName)}
                            className="font-medium text-foreground hover:text-primary hover:underline text-left"
                          >
                            {log.userName}
                          </button>
                          <p className="text-[11px] text-muted-foreground">{log.userEmail}</p>
                        </div>
                      </div>
                    </td>

                    {/* Search Query */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <Sparkles className="size-3.5 text-violet-500 shrink-0" />
                        <span className="font-medium text-foreground">&ldquo;{queryText}&rdquo;</span>
                      </div>
                    </td>

                    {/* Date & Time */}
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-muted-foreground">
                      {formatDateTime(log.timestamp)}
                    </td>

                    {/* Number of Results */}
                    <td className="whitespace-nowrap px-5 py-3.5 text-center">
                      <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                        {resultCount} {resultCount === 1 ? "result" : "results"}
                      </span>
                    </td>
                  </tr>
                )
              })}

              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-16 text-center text-sm text-muted-foreground">
                    No AI search records match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
