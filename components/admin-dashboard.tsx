"use client"

import { useMemo, useState } from "react"
import { useStore } from "@/lib/store"
import {
  HardDrive,
  Laptop,
  CheckCircle2,
  Users,
  Activity,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Clock,
  User,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  Database,
  Check,
  Loader2,
} from "lucide-react"
import type { ActivityLog } from "@/lib/types"

interface AdminDashboardProps {
  onNavigate: (page: any) => void
}

export function AdminDashboard({ onNavigate }: AdminDashboardProps) {
  const {
    devices,
    users,
    activityLogs,
    setSelectedDeviceForModal,
    setSelectedUserForModal,
    syncAllToFirestore,
  } = useStore()

  const [syncing, setSyncing] = useState(false)
  const [syncStatus, setSyncStatus] = useState<string | null>(null)

  const handleManualSync = async () => {
    setSyncing(true)
    setSyncStatus(null)
    try {
      const res = await syncAllToFirestore()
      setSyncStatus(res.message)
      setTimeout(() => setSyncStatus(null), 5000)
    } finally {
      setSyncing(false)
    }
  }

  // Real-time metric calculations from Firestore collections
  const totalDevices = devices.length
  const assignedDevices = devices.filter((d) => d.status === "assigned").length
  const availableDevices = devices.filter((d) => d.status === "available").length
  const totalUsers = users.length
  const activeUsers = users.filter((u) => u.status !== "inactive").length

  const todayStr = new Date().toISOString().slice(0, 10)

  const activityToday = useMemo(() => {
    return activityLogs.filter((log) => {
      const logDate = log.timestamp ? log.timestamp.slice(0, 10) : ""
      return logDate === todayStr
    }).length
  }, [activityLogs, todayStr])

  const aiSearchesToday = useMemo(() => {
    return activityLogs.filter((log) => {
      const isAi = log.actionType === "AI_SEARCH"
      const logDate = log.timestamp ? log.timestamp.slice(0, 10) : ""
      return isAi && logDate === todayStr
    }).length
  }, [activityLogs, todayStr])

  // Latest 10 activities for the Recent Activity Widget
  const recentActivities = useMemo(() => {
    return activityLogs.slice(0, 10)
  }, [activityLogs])

  function handleActivityClick(log: ActivityLog) {
    if (log.entityType === "device") {
      const targetDevice = devices.find(
        (d) => d.id === log.entityId || d.name.toLowerCase() === (log.entityName || "").toLowerCase()
      )
      if (targetDevice) {
        setSelectedDeviceForModal(targetDevice)
        return
      }
    }

    if (log.entityType === "user" || log.actionType.startsWith("USER_")) {
      const targetUser = users.find(
        (u) => u.id === log.entityId || u.id === log.userId || u.name.toLowerCase() === (log.entityName || "").toLowerCase()
      )
      if (targetUser) {
        setSelectedUserForModal(targetUser)
        return
      }
    }

    // If device was referenced in details
    if (log.details?.deviceId) {
      const targetDevice = devices.find((d) => d.id === log.details.deviceId)
      if (targetDevice) {
        setSelectedDeviceForModal(targetDevice)
        return
      }
    }
  }

  function formatTime(isoString: string) {
    try {
      const date = new Date(isoString)
      const isToday = isoString.slice(0, 10) === todayStr
      if (isToday) {
        return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      }
      return (
        date.toLocaleDateString([], { month: "short", day: "numeric" }) +
        ", " +
        date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      )
    } catch {
      return "Recently"
    }
  }

  function getActionBadge(actionType: string) {
    switch (actionType) {
      case "DEVICE_CREATED":
        return { label: "Device Added", color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" }
      case "DEVICE_UPDATED":
        return { label: "Device Edited", color: "bg-blue-500/10 text-blue-600 border-blue-500/20" }
      case "DEVICE_ASSIGNED":
        return { label: "Assigned", color: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20" }
      case "DEVICE_UNASSIGNED":
        return { label: "Unassigned", color: "bg-amber-500/10 text-amber-600 border-amber-500/20" }
      case "DEVICE_STATUS_CHANGED":
        return { label: "Status Changed", color: "bg-purple-500/10 text-purple-600 border-purple-500/20" }
      case "DEVICE_DELETED":
        return { label: "Device Removed", color: "bg-rose-500/10 text-rose-600 border-rose-500/20" }
      case "USER_CREATED":
        return { label: "User Created", color: "bg-teal-500/10 text-teal-600 border-teal-500/20" }
      case "USER_UPDATED":
        return { label: "User Updated", color: "bg-sky-500/10 text-sky-600 border-sky-500/20" }
      case "USER_ROLE_CHANGED":
        return { label: "Role Changed", color: "bg-orange-500/10 text-orange-600 border-orange-500/20" }
      case "ACCOUNT_DISABLED":
        return { label: "Disabled", color: "bg-red-500/10 text-red-600 border-red-500/20" }
      case "ACCOUNT_ENABLED":
        return { label: "Enabled", color: "bg-green-500/10 text-green-600 border-green-500/20" }
      case "LOGIN":
        return { label: "Login", color: "bg-slate-500/10 text-slate-600 border-slate-500/20" }
      case "LOGOUT":
        return { label: "Logout", color: "bg-zinc-500/10 text-zinc-600 border-zinc-500/20" }
      case "AI_SEARCH":
        return { label: "AI Search", color: "bg-violet-500/10 text-violet-600 border-violet-500/20" }
      default:
        return { label: actionType.replace(/_/g, " "), color: "bg-muted text-muted-foreground" }
    }
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600">
              <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
              Live Firestore Sync
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Real-time asset telemetry, live audit trail, and activity analytics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleManualSync}
            disabled={syncing}
            className="inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2 text-sm font-semibold text-primary shadow-sm transition-all hover:bg-primary/20 active:scale-[0.98] disabled:opacity-50"
            title="Force push all local and in-memory Users, Office Rooms, and Devices directly into Firestore"
          >
            {syncing ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Syncing to Firebase…
              </>
            ) : (
              <>
                <Database className="size-4" />
                Push All to Firebase
              </>
            )}
          </button>
          <button
            onClick={() => onNavigate("activity-center")}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-sm font-medium shadow-sm transition-all hover:bg-muted active:scale-[0.98]"
          >
            <Activity className="size-4 text-primary" />
            Activity Center
          </button>
          <button
            onClick={() => onNavigate("ai-usage")}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-sm font-medium shadow-sm transition-all hover:bg-muted active:scale-[0.98]"
          >
            <Sparkles className="size-4 text-primary" />
            AI Usage
          </button>
        </div>
      </header>

      {syncStatus && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-700 dark:text-emerald-300 animate-mac-fade-in">
          <Check className="size-4 shrink-0 text-emerald-600" />
          <span>{syncStatus}</span>
        </div>
      )}

      {/* Real-time KPI Metric Cards */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="mac-shadow flex flex-col gap-1 rounded-2xl border border-border/70 bg-card p-4 transition-all hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Devices</span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <HardDrive className="size-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight">{totalDevices}</p>
          <p className="text-[11px] text-muted-foreground">Registered in inventory</p>
        </div>

        <div className="mac-shadow flex flex-col gap-1 rounded-2xl border border-border/70 bg-card p-4 transition-all hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Assigned</span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600">
              <Laptop className="size-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-indigo-600">{assignedDevices}</p>
          <p className="text-[11px] text-muted-foreground">
            {totalDevices > 0 ? `${Math.round((assignedDevices / totalDevices) * 100)}% deployed` : "0% deployed"}
          </p>
        </div>

        <div className="mac-shadow flex flex-col gap-1 rounded-2xl border border-border/70 bg-card p-4 transition-all hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Available</span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
              <CheckCircle2 className="size-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-600">{availableDevices}</p>
          <p className="text-[11px] text-muted-foreground">Ready to assign</p>
        </div>

        <div className="mac-shadow flex flex-col gap-1 rounded-2xl border border-border/70 bg-card p-4 transition-all hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Users</span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
              <Users className="size-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight">{totalUsers}</p>
          <p className="text-[11px] text-muted-foreground">{activeUsers} active accounts</p>
        </div>

        <div className="mac-shadow flex flex-col gap-1 rounded-2xl border border-border/70 bg-card p-4 transition-all hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Activity Today</span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
              <Activity className="size-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-blue-600">{activityToday}</p>
          <p className="text-[11px] text-muted-foreground">Logs recorded today</p>
        </div>

        <div className="mac-shadow flex flex-col gap-1 rounded-2xl border border-border/70 bg-card p-4 transition-all hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">AI Searches Today</span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600">
              <Sparkles className="size-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-violet-600">{aiSearchesToday}</p>
          <p className="text-[11px] text-muted-foreground">Product lookups</p>
        </div>
      </section>

      {/* Main Grid: Recent Activity Widget & Quick Health Status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Activity Panel (takes 2 columns) */}
        <section className="mac-shadow flex flex-col rounded-3xl border border-border/70 bg-card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">Recent Activity</h2>
              <p className="text-xs text-muted-foreground">
                Latest 10 actions synced in real-time from Firestore. Click any item to inspect.
              </p>
            </div>
            <button
              onClick={() => onNavigate("activity-center")}
              className="group inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Full Activity Center
              <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          <div className="flex flex-col divide-y divide-border/50">
            {recentActivities.map((log) => {
              const badge = getActionBadge(log.actionType)
              const summary =
                log.details?.summary ||
                `${log.userName} performed ${badge.label} on ${log.entityName || log.entityType}`

              return (
                <div
                  key={log.id}
                  onClick={() => handleActivityClick(log)}
                  className="group flex cursor-pointer items-start gap-3.5 py-3 transition-colors hover:bg-muted/40 rounded-xl px-2 -mx-2"
                >
                  <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {log.userName ? log.userName.charAt(0).toUpperCase() : "U"}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                        {summary}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.color}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center gap-3 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" />
                        {formatTime(log.timestamp)}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <User className="size-3" />
                        {log.userName}
                      </span>
                      {log.entityName && (
                        <>
                          <span>·</span>
                          <span className="truncate max-w-40 font-mono text-[10px]">
                            {log.entityName}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <ExternalLink className="size-3.5 text-muted-foreground/40 opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
              )
            })}

            {recentActivities.length === 0 && (
              <div className="py-12 text-center text-sm text-muted-foreground">
                No activity logs found. Actions performed across the system will appear here instantly.
              </div>
            )}
          </div>
        </section>

        {/* Quick Health & Highlights Panel */}
        <section className="flex flex-col gap-6">
          {/* Inventory Distribution */}
          <div className="mac-shadow flex flex-col gap-4 rounded-3xl border border-border/70 bg-card p-6">
            <h2 className="text-base font-semibold">Inventory Breakdown</h2>
            <div className="space-y-3">
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-muted-foreground">Assigned Devices</span>
                  <span className="font-medium">
                    {assignedDevices} / {totalDevices}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full bg-indigo-600 transition-all duration-500"
                    style={{
                      width: `${totalDevices > 0 ? (assignedDevices / totalDevices) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-muted-foreground">Available Inventory</span>
                  <span className="font-medium">
                    {availableDevices} / {totalDevices}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-500"
                    style={{
                      width: `${totalDevices > 0 ? (availableDevices / totalDevices) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-muted-foreground">Maintenance & Others</span>
                  <span className="font-medium">
                    {devices.filter((d) => d.status === "maintenance" || d.status === "retired").length} / {totalDevices}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full bg-amber-500 transition-all duration-500"
                    style={{
                      width: `${
                        totalDevices > 0
                          ? (devices.filter((d) => d.status === "maintenance" || d.status === "retired").length / totalDevices) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <button
              onClick={() => onNavigate("inventory")}
              className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-background py-2 text-xs font-medium hover:bg-muted"
            >
              Manage Inventory
              <ArrowRight className="size-3" />
            </button>
          </div>

          {/* Quick AI Usage Card */}
          <div className="mac-shadow flex flex-col gap-3 rounded-3xl border border-border/70 bg-card p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600">
                  <Sparkles className="size-4" />
                </div>
                <h2 className="text-sm font-semibold">AI Search Monitor</h2>
              </div>
              <button
                onClick={() => onNavigate("ai-usage")}
                className="text-xs text-primary hover:underline"
              >
                View
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              {aiSearchesToday > 0
                ? `${aiSearchesToday} queries run today by team members using AI Product Finder.`
                : "No AI searches run today. Users can search for equipment using natural language."}
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
