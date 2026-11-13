"use client"

import { useMemo, useState } from "react"
import { BarChart3, CalendarDays, DollarSign, TrendingUp } from "lucide-react"
import { useStore } from "@/lib/store"
import { AppleSelect, type AppleSelectOption } from "./apple-select"

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export function SpendingTracker() {
  const { currentUser, spendingRecords } = useStore()
  const [year, setYear] = useState("2026")

  const record = useMemo(() => {
    return (
      spendingRecords.find((r) => r.year === year) || {
        year,
        monthlySpending: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        annualBudget: 84000,
      }
    )
  }, [spendingRecords, year])

  const values = record.monthlySpending
  const budget = record.annualBudget || 84000
  const total = useMemo(() => values.reduce((sum, value) => sum + value, 0), [values])
  const max = Math.max(...values, 1)

  const availableYears = useMemo(() => {
    const years = Array.from(new Set([...spendingRecords.map((r) => r.year), "2026", "2025"]))
    return years.sort((a, b) => Number(b) - Number(a))
  }, [spendingRecords])

  const yearOptions: AppleSelectOption<string>[] = useMemo(() => {
    return availableYears.map((y) => ({
      value: y,
      label: y,
      icon: <CalendarDays className="size-4 text-muted-foreground" />,
    }))
  }, [availableYears])

  if (currentUser?.role !== "admin") return null

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Annual Spending Tracker</h1>
          <p className="text-sm text-muted-foreground">Monitor equipment spending by year and month.</p>
        </div>
        <div className="w-36 sm:w-40">
          <AppleSelect<string>
            value={year}
            onChange={setYear}
            options={yearOptions}
            align="right"
            className="w-full"
            popoverClassName="absolute top-[calc(100%+6px)] z-50 w-full min-w-[160px] max-w-[calc(100vw-2rem)] right-0 rounded-3xl border border-white/20 bg-card/95 p-2 shadow-2xl backdrop-blur-2xl ring-1 ring-black/10 dark:border-white/10 dark:bg-zinc-900/95 dark:ring-white/10 animate-in fade-in zoom-in-95 duration-150"
          />
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <Metric icon={DollarSign} label={`${year} spending`} value={`$${total.toLocaleString()}`} />
        <Metric icon={TrendingUp} label="Monthly average" value={`$${Math.round(total / 12).toLocaleString()}`} />
        <Metric icon={BarChart3} label="Annual budget" value={`$${budget.toLocaleString()}`} />
      </div>

      <section className="mac-shadow rounded-2xl border border-border/70 bg-card p-5">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Monthly breakdown</h2>
            <p className="text-sm text-muted-foreground">Actual spending across the selected year</p>
          </div>
          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
            {Math.round((total / budget) * 100)}% used
          </span>
        </div>

        <div className="overflow-x-auto pb-2 pt-8">
          <div className="grid h-64 min-w-[460px] grid-cols-12 items-end gap-2 sm:min-w-0 sm:gap-4">
            {months.map((monthName, index) => {
              const value = values[index] ?? 0
              const barHeightPct = Math.max((value / max) * 78, value ? 6 : 0)

              return (
                <div key={monthName} className="group relative flex h-full flex-col items-center justify-end gap-2">
                  {/* Column container */}
                  <div
                    className="relative flex w-full flex-col items-center justify-start rounded-t-lg bg-primary/80 transition-all duration-200 group-hover:bg-primary group-hover:brightness-105"
                    style={{ height: `${barHeightPct}%` }}
                  >
                    {/* Apple-style floating value badge positioned directly on the top cap of the bar */}
                    <div className="pointer-events-none absolute -top-8 z-30 flex items-center justify-center opacity-0 transition-all duration-200 ease-out group-hover:-translate-y-0.5 group-hover:opacity-100">
                      <div className="flex items-center gap-0.5 rounded-full border border-black/5 bg-background/90 px-2 py-0.5 text-[11px] font-semibold tracking-tight text-foreground shadow-[0_2px_8px_rgba(0,0,0,0.12)] backdrop-blur-md dark:border-white/10 dark:bg-zinc-800/90 dark:shadow-[0_2px_12px_rgba(0,0,0,0.4)]">
                        <span className="text-[9px] text-muted-foreground">$</span>
                        <span>{value.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <span className="text-[10px] font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                    {monthName}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}

function Metric({ icon: Icon, label, value }: { icon: typeof DollarSign; label: string; value: string }) {
  return (
    <div className="mac-shadow rounded-2xl border border-border/70 bg-card p-4">
      <Icon className="mb-3 size-5 text-primary" />
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
    </div>
  )
}
