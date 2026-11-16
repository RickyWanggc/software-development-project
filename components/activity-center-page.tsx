"use client"

import { useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import type { ActivityLog } from "@/lib/types"
import {
  Search,
  Filter,
  Calendar,
  Layers,
  List,
  GitCommit,
  User as UserIcon,
  HardDrive,
  Clock,
  ChevronDown,
  X,
  ExternalLink,
  Eye,
  ArrowUpDown,
  Sparkles,
  Info,
  MessageSquare,
  Reply,
} from "lucide-react"
import { AppleSelect, type AppleSelectOption } from "./apple-select"

export function ActivityCenterPage() {
  const {
    activityLogs,
    devices,
    users,
    tickets,
    setSelectedDeviceForModal,
    setSelectedUserForModal,
    setSelectedTicketForChat,
    markTicketMessagesAsRead,
  } = useStore()

  const [viewMode, setViewMode] = useState<"table" | "timeline">("table")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedUserFilter, setSelectedUserFilter] = useState("all")
  const [selectedDeviceFilter, setSelectedDeviceFilter] = useState("all")
  const [selectedActionFilter, setSelectedActionFilter] = useState("all")
  const [dateRangeFilter, setDateRangeFilter] = useState<"all" | "today" | "week" | "month">("all")
  const [inspectLog, setInspectLog] = useState<ActivityLog | null>(null)

  // Filtering logs
  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const now = new Date()

    return activityLogs.filter((log) => {
      // 1. User filter
      if (selectedUserFilter !== "all") {
        if (log.userId !== selectedUserFilter && log.userName !== selectedUserFilter) {
          return false
        }
      }

      // 2. Device filter
      if (selectedDeviceFilter !== "all") {
        const matchesEntity = log.entityId === selectedDeviceFilter || log.entityName === selectedDeviceFilter
        const matchesDetails =
          log.details?.deviceId === selectedDeviceFilter ||
          log.details?.previousValues?.id === selectedDeviceFilter ||
          log.details?.newValues?.id === selectedDeviceFilter
        if (!matchesEntity && !matchesDetails) return false
      }

      // 3. Action type filter
      if (selectedActionFilter !== "all") {
        if (selectedActionFilter === "device") {
          if (!log.actionType.startsWith("DEVICE_")) return false
        } else if (selectedActionFilter === "user") {
          if (!log.actionType.startsWith("USER_") && !log.actionType.startsWith("ACCOUNT_")) return false
        } else if (selectedActionFilter === "auth") {
          if (log.actionType !== "LOGIN" && log.actionType !== "LOGOUT") return false
        } else if (selectedActionFilter === "ai") {
          if (log.actionType !== "AI_SEARCH") return false
        } else if (selectedActionFilter === "chat") {
          if (!log.actionType.startsWith("TICKET_") && log.entityType !== "ticket") return false
        } else if (log.actionType !== selectedActionFilter) {
          return false
        }
      }

      // 4. Date Range filter
      if (dateRangeFilter !== "all") {
        const logDate = new Date(log.timestamp)
        if (isNaN(logDate.getTime())) return true

        if (dateRangeFilter === "today") {
          if (log.timestamp.slice(0, 10) !== now.toISOString().slice(0, 10)) return false
        } else if (dateRangeFilter === "week") {
          const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          if (logDate < sevenDaysAgo) return false
        } else if (dateRangeFilter === "month") {
          const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          if (logDate < thirtyDaysAgo) return false
        }
      }

      // 5. Search box: Device Names, User Names, Emails, Serial Numbers, Queries
      if (q) {
        const serialFromDetails =
          log.details?.newValues?.serialNumber ||
          log.details?.previousValues?.serialNumber ||
          ""
        const queryFromDetails = log.details?.query || ""
        const summary = log.details?.summary || ""

        const searchPool = [
          log.entityName || "",
          log.entityType || "",
          log.userName || "",
          log.userEmail || "",
          log.actionType || "",
          serialFromDetails,
          queryFromDetails,
          summary,
        ]
          .join(" ")
          .toLowerCase()

        if (!searchPool.includes(q)) return false
      }

      return true
    })
  }, [
    activityLogs,
    searchQuery,
    selectedUserFilter,
    selectedDeviceFilter,
    selectedActionFilter,
    dateRangeFilter,
  ])

  function handleEntityClick(log: ActivityLog) {
    if (log.entityType === "device") {
      const dev = devices.find(
        (d) => d.id === log.entityId || d.name.toLowerCase() === (log.entityName || "").toLowerCase()
      )
      if (dev) setSelectedDeviceForModal(dev)
    } else if (log.entityType === "user" || log.actionType.startsWith("USER_")) {
      const u = users.find(
        (user) => user.id === log.entityId || user.name.toLowerCase() === (log.entityName || "").toLowerCase()
      )
      if (u) setSelectedUserForModal(u)
    }
  }

  function getActionBadge(actionType: string) {
    switch (actionType) {
      case "DEVICE_CREATED":
        return { label: "Device Created", color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" }
      case "DEVICE_UPDATED":
        return { label: "Device Updated", color: "bg-blue-500/10 text-blue-600 border-blue-500/20" }
      case "DEVICE_ASSIGNED":
        return { label: "Device Assigned", color: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20" }
      case "DEVICE_UNASSIGNED":
        return { label: "Device Unassigned", color: "bg-amber-500/10 text-amber-600 border-amber-500/20" }
      case "DEVICE_STATUS_CHANGED":
        return { label: "Status Changed", color: "bg-purple-500/10 text-purple-600 border-purple-500/20" }
      case "DEVICE_DELETED":
        return { label: "Device Deleted", color: "bg-rose-500/10 text-rose-600 border-rose-500/20" }
      case "USER_CREATED":
        return { label: "User Created", color: "bg-teal-500/10 text-teal-600 border-teal-500/20" }
      case "USER_UPDATED":
        return { label: "User Updated", color: "bg-sky-500/10 text-sky-600 border-sky-500/20" }
      case "USER_ROLE_CHANGED":
        return { label: "Role Changed", color: "bg-orange-500/10 text-orange-600 border-orange-500/20" }
      case "ACCOUNT_DISABLED":
        return { label: "Account Disabled", color: "bg-red-500/10 text-red-600 border-red-500/20" }
      case "ACCOUNT_ENABLED":
        return { label: "Account Enabled", color: "bg-green-500/10 text-green-600 border-green-500/20" }
      case "LOGIN":
        return { label: "Login", color: "bg-slate-500/10 text-slate-600 border-slate-500/20" }
      case "LOGOUT":
        return { label: "Logout", color: "bg-zinc-500/10 text-zinc-600 border-zinc-500/20" }
      case "AI_SEARCH":
        return { label: "AI Search", color: "bg-violet-500/10 text-violet-600 border-violet-500/20" }
      default:
        return { label: actionType.replace(/_/g, " "), color: "bg-muted text-muted-foreground border-border" }
    }
  }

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

  function formatTimeOnly(isoString: string) {
    try {
      const date = new Date(isoString)
      return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    } catch {
      return ""
    }
  }

  function formatTimelineDate(isoString: string) {
    try {
      const date = new Date(isoString)
      const today = new Date().toISOString().slice(0, 10)
      if (isoString.slice(0, 10) === today) return "Today"
      return date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })
    } catch {
      return "Date"
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Activity Center</h1>
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
              {filteredLogs.length} Records
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Complete real-time audit trail and event ledger stored in Firebase Firestore.
          </p>
        </div>

        {/* View Switcher: Table vs Timeline */}
        <div className="flex items-center gap-1 rounded-2xl border border-border bg-card p-1 shadow-sm">
          <button
            onClick={() => setViewMode("table")}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
              viewMode === "table"
                ? "bg-primary text-primary-foreground shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <List className="size-4" />
            Table View
          </button>
          <button
            onClick={() => setViewMode("timeline")}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
              viewMode === "timeline"
                ? "bg-primary text-primary-foreground shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <GitCommit className="size-4" />
            Timeline View
          </button>
        </div>
      </header>

      {/* Filter and Search Bar */}
      <section className="mac-shadow flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          {/* Search Box */}
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by device names, user names, emails, serial numbers…"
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

          {/* Action Type Filter */}
          <div className="w-full sm:w-56">
            <AppleSelect<string>
              value={selectedActionFilter}
              onChange={setSelectedActionFilter}
              options={[
                { value: "all", label: "All Action Types" },
                { value: "chat", label: "Chat & Ticket Activity" },
                { value: "device", label: "Device Actions" },
                { value: "user", label: "User Actions" },
                { value: "auth", label: "Auth (Login/Logout)" },
                { value: "ai", label: "AI Searches" },
                { value: "DEVICE_CREATED", label: "Device Created" },
                { value: "DEVICE_ASSIGNED", label: "Device Assigned" },
                { value: "DEVICE_UNASSIGNED", label: "Device Unassigned" },
                { value: "DEVICE_UPDATED", label: "Device Updated" },
                { value: "DEVICE_STATUS_CHANGED", label: "Status Changed" },
                { value: "DEVICE_DELETED", label: "Device Deleted" },
              ]}
            />
          </div>

          {/* Date Range Filter */}
          <div className="w-full sm:w-44">
            <AppleSelect<string>
              value={dateRangeFilter}
              onChange={(val) => setDateRangeFilter(val as any)}
              options={[
                { value: "all", label: "All Time" },
                { value: "today", label: "Today" },
                { value: "week", label: "Past 7 Days" },
                { value: "month", label: "Past 30 Days" },
              ]}
            />
          </div>
        </div>

        {/* Secondary filters: User & Device */}
        <div className="flex flex-wrap items-center gap-3 border-t border-border/50 pt-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Filter className="size-3.5" />
            <span>Filter by:</span>
          </div>

          {/* User selector */}
          <div className="min-w-36">
            <AppleSelect<string>
              value={selectedUserFilter}
              onChange={setSelectedUserFilter}
              options={[
                { value: "all", label: "All Users" },
                ...users.map((u) => ({
                  value: u.id,
                  label: `${u.name} (${u.role})`,
                })),
              ]}
            />
          </div>

          {/* Device selector */}
          <div className="min-w-36">
            <AppleSelect<string>
              value={selectedDeviceFilter}
              onChange={setSelectedDeviceFilter}
              options={[
                { value: "all", label: "All Devices" },
                ...devices.map((d) => ({
                  value: d.id,
                  label: `${d.name} (${d.serialNumber})`,
                })),
              ]}
            />
          </div>

          {(selectedUserFilter !== "all" ||
            selectedDeviceFilter !== "all" ||
            selectedActionFilter !== "all" ||
            dateRangeFilter !== "all" ||
            searchQuery) && (
            <button
              onClick={() => {
                setSearchQuery("")
                setSelectedUserFilter("all")
                setSelectedDeviceFilter("all")
                setSelectedActionFilter("all")
                setDateRangeFilter("all")
              }}
              className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" />
              Reset Filters
            </button>
          )}
        </div>
      </section>

      {/* Main Content: Table View vs Timeline View */}
      {viewMode === "table" ? (
        <section className="mac-shadow overflow-hidden rounded-3xl border border-border/70 bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-border/60 bg-muted/30 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-5 py-3.5">Date & Time</th>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-5 py-3.5">Action</th>
                  <th className="px-5 py-3.5">Entity Type</th>
                  <th className="px-5 py-3.5">Entity Name</th>
                  <th className="px-5 py-3.5">Details</th>
                  <th className="px-5 py-3.5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filteredLogs.map((log) => {
                  const badge = getActionBadge(log.actionType)
                  const summary = log.details?.summary || log.actionType.replace(/_/g, " ")

                  return (
                    <tr
                      key={log.id}
                      className="group transition-colors hover:bg-muted/30"
                    >
                      {/* Date & Time */}
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-muted-foreground">
                        {formatDateTime(log.timestamp)}
                      </td>

                      {/* User */}
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                            {log.userName ? log.userName.charAt(0).toUpperCase() : "U"}
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{log.userName}</p>
                            <p className="text-[11px] text-muted-foreground">{log.userEmail}</p>
                          </div>
                        </div>
                      </td>

                      {/* Action */}
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.color}`}
                        >
                          {badge.label}
                        </span>
                      </td>

                      {/* Entity Type */}
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span className="capitalize text-muted-foreground">
                          {log.entityType || "general"}
                        </span>
                      </td>

                      {/* Entity Name (Clickable) */}
                      <td className="whitespace-nowrap px-5 py-3.5">
                        {log.entityName ? (
                          <button
                            onClick={() => handleEntityClick(log)}
                            className="inline-flex items-center gap-1 font-medium text-foreground hover:text-primary hover:underline"
                          >
                            <span>{log.entityName}</span>
                            <ExternalLink className="size-3 text-muted-foreground" />
                          </button>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      {/* Details summary */}
                      <td className="max-w-xs truncate px-5 py-3.5 text-xs text-muted-foreground">
                        {summary}
                      </td>

                      {/* Inspect & Reply buttons */}
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {(() => {
                            const linkedId = log.details?.ticketId || (log.entityType === "ticket" ? log.entityId : undefined)
                            const targetTicket = linkedId ? tickets.find((t) => t.id === linkedId) : null
                            if (!targetTicket) return null
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  markTicketMessagesAsRead(targetTicket.id)
                                  setSelectedTicketForChat(targetTicket)
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground shadow-2xs transition-all active:scale-95 cursor-pointer"
                                title="Reply to message"
                              >
                                <Reply className="size-3" />
                                Reply
                              </button>
                            )
                          })()}
                          <button
                            onClick={() => setInspectLog(log)}
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium hover:bg-muted hover:text-foreground cursor-pointer"
                          >
                            <Eye className="size-3.5" />
                            Inspect
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}

                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-sm text-muted-foreground">
                      No activity logs match the selected filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        /* Timeline View */
        <section className="mac-shadow rounded-3xl border border-border/70 bg-card p-6">
          <div className="relative border-l border-border/80 pl-6 space-y-8 ml-4">
            {filteredLogs.map((log, i) => {
              const badge = getActionBadge(log.actionType)
              const summary =
                log.details?.summary ||
                `${log.userName} performed ${badge.label} on ${log.entityName || log.entityType}`

              return (
                <div key={log.id} className="relative group">
                  {/* Timeline dot */}
                  <div className="absolute -left-[31px] top-1 flex size-5 items-center justify-center rounded-full bg-background border-2 border-primary shadow-sm">
                    <div className="size-1.5 rounded-full bg-primary" />
                  </div>

                  <div className="flex flex-col gap-1.5 rounded-2xl border border-border/60 bg-background/50 p-4 transition-all hover:border-primary/40 hover:bg-background">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-medium text-primary">
                          {formatTimeOnly(log.timestamp)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatTimelineDate(log.timestamp)}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.color}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {(() => {
                          const linkedId = log.details?.ticketId || (log.entityType === "ticket" ? log.entityId : undefined)
                          const targetTicket = linkedId ? tickets.find((t) => t.id === linkedId) : null
                          if (!targetTicket) return null
                          return (
                            <button
                              type="button"
                              onClick={() => {
                                markTicketMessagesAsRead(targetTicket.id)
                                setSelectedTicketForChat(targetTicket)
                              }}
                              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Reply className="size-3" />
                              Reply
                            </button>
                          )
                        })()}
                        <button
                          onClick={() => setInspectLog(log)}
                          className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="size-3" />
                          Details
                        </button>
                      </div>
                    </div>

                    <p className="text-sm font-medium text-foreground">{summary}</p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-1">
                      <span className="inline-flex items-center gap-1">
                        <UserIcon className="size-3" />
                        {log.userName} ({log.userEmail})
                      </span>
                      {log.entityName && (
                        <>
                          <span>·</span>
                          <button
                            onClick={() => handleEntityClick(log)}
                            className="inline-flex items-center gap-1 font-mono hover:text-primary hover:underline"
                          >
                            <HardDrive className="size-3" />
                            {log.entityName}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}

            {filteredLogs.length === 0 && (
              <div className="py-12 text-center text-sm text-muted-foreground">
                No timeline events to display.
              </div>
            )}
          </div>
        </section>
      )}

      {/* Inspect Log Modal */}
      {inspectLog && (
        <div
          className="animate-mac-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm"
          onMouseDown={() => setInspectLog(null)}
        >
          <div
            className="animate-mac-scale-in mac-glass-strong mac-shadow-lg w-full max-w-xl overflow-hidden rounded-3xl border border-white/30"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border/60 p-5">
              <div>
                <h2 className="text-base font-semibold">Audit Event Payload</h2>
                <p className="text-xs text-muted-foreground">Log ID: {inspectLog.id}</p>
              </div>
              <button
                onClick={() => setInspectLog(null)}
                className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="max-h-[75vh] overflow-y-auto p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-secondary/30 p-3">
                  <p className="font-semibold text-muted-foreground uppercase text-[10px]">Action Type</p>
                  <p className="font-mono mt-1 text-sm font-medium">{inspectLog.actionType}</p>
                </div>
                <div className="rounded-xl border border-border bg-secondary/30 p-3">
                  <p className="font-semibold text-muted-foreground uppercase text-[10px]">Timestamp</p>
                  <p className="mt-1 text-sm font-medium">{formatDateTime(inspectLog.timestamp)}</p>
                </div>
                <div className="rounded-xl border border-border bg-secondary/30 p-3">
                  <p className="font-semibold text-muted-foreground uppercase text-[10px]">Initiator</p>
                  <p className="mt-1 text-sm font-medium">{inspectLog.userName}</p>
                  <p className="text-muted-foreground">{inspectLog.userEmail}</p>
                </div>
                <div className="rounded-xl border border-border bg-secondary/30 p-3">
                  <p className="font-semibold text-muted-foreground uppercase text-[10px]">Entity</p>
                  <p className="mt-1 text-sm font-medium">{inspectLog.entityName || inspectLog.entityId}</p>
                  <p className="text-muted-foreground capitalize">{inspectLog.entityType}</p>
                </div>
              </div>

              {/* Previous vs New Values Diff */}
              {inspectLog.details?.previousValues && (
                <div>
                  <h3 className="font-semibold text-muted-foreground uppercase text-[10px] mb-1">
                    Previous Values
                  </h3>
                  <pre className="rounded-xl border border-border bg-background p-3 font-mono text-[11px] overflow-x-auto text-amber-600 dark:text-amber-400">
                    {JSON.stringify(inspectLog.details.previousValues, null, 2)}
                  </pre>
                </div>
              )}

              {inspectLog.details?.newValues && (
                <div>
                  <h3 className="font-semibold text-muted-foreground uppercase text-[10px] mb-1">
                    New Values
                  </h3>
                  <pre className="rounded-xl border border-border bg-background p-3 font-mono text-[11px] overflow-x-auto text-emerald-600 dark:text-emerald-400">
                    {JSON.stringify(inspectLog.details.newValues, null, 2)}
                  </pre>
                </div>
              )}

              {/* Complete Raw Details */}
              <div>
                <h3 className="font-semibold text-muted-foreground uppercase text-[10px] mb-1">
                  Full Details Payload
                </h3>
                <pre className="rounded-xl border border-border bg-muted/40 p-3 font-mono text-[11px] overflow-x-auto">
                  {JSON.stringify(inspectLog.details, null, 2)}
                </pre>
              </div>
            </div>

            <div className="border-t border-border/60 p-4 flex items-center justify-between">
              <div>
                {(() => {
                  const linkedId = inspectLog.details?.ticketId || (inspectLog.entityType === "ticket" ? inspectLog.entityId : undefined)
                  const targetTicket = linkedId ? tickets.find((t) => t.id === linkedId) : null
                  if (!targetTicket) return null
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        markTicketMessagesAsRead(targetTicket.id)
                        setSelectedTicketForChat(targetTicket)
                        setInspectLog(null)
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 transition-all cursor-pointer"
                    >
                      <Reply className="size-3.5" />
                      Reply to Ticket #{targetTicket.id}
                    </button>
                  )
                })()}
              </div>

              <button
                onClick={() => setInspectLog(null)}
                className="rounded-xl border border-border px-4 py-2 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
