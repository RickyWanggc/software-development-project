"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react"

export interface DatePreset {
  label: string
  date: string // YYYY-MM-DD
  sub?: string
}

interface AppleDatePickerProps {
  label: string
  required?: boolean
  value: string // YYYY-MM-DD
  onChange: (date: string) => void
  presets?: DatePreset[]
  placeholder?: string
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

const DAYS_OF_WEEK = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]

function parseIso(isoStr: string): { year: number; month: number; day: number } | null {
  if (!isoStr) return null
  const parts = isoStr.split("-").map(Number)
  if (parts.length < 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) return null
  return { year: parts[0], month: parts[1] - 1, day: parts[2] }
}

function formatIso(year: number, month: number, day: number): string {
  const m = String(month + 1).padStart(2, "0")
  const d = String(day).padStart(2, "0")
  return `${year}-${m}-${d}`
}

function formatDisplay(isoStr: string): string {
  const p = parseIso(isoStr)
  if (!p) return ""
  try {
    const d = new Date(p.year, p.month, p.day)
    return d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  } catch {
    return isoStr
  }
}

export function AppleDatePicker({
  label,
  required,
  value,
  onChange,
  presets = [],
  placeholder = "Select date…",
}: AppleDatePickerProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Current view month & year in the calendar
  const today = useMemo(() => new Date(), [])
  const todayIso = useMemo(
    () => formatIso(today.getFullYear(), today.getMonth(), today.getDate()),
    [today]
  )

  const parsedValue = useMemo(() => parseIso(value), [value])

  const [viewYear, setViewYear] = useState<number>(() => parsedValue?.year ?? today.getFullYear())
  const [viewMonth, setViewMonth] = useState<number>(() => parsedValue?.month ?? today.getMonth())

  // Keep view aligned if value changes externally
  useEffect(() => {
    if (parsedValue) {
      setViewYear(parsedValue.year)
      setViewMonth(parsedValue.month)
    }
  }, [value, parsedValue])

  // Close calendar popover on click outside or Escape
  useEffect(() => {
    if (!open) return
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [open])

  // Calendar calculations
  const daysInMonth = useMemo(
    () => new Date(viewYear, viewMonth + 1, 0).getDate(),
    [viewYear, viewMonth]
  )
  const startDayOfWeek = useMemo(
    () => new Date(viewYear, viewMonth, 1).getDay(),
    [viewYear, viewMonth]
  )

  // Year options for the Apple header selector (e.g. 2018 to 2035)
  const yearOptions = useMemo(() => {
    const list: number[] = []
    const start = Math.min(2018, viewYear - 2)
    const end = Math.max(2035, viewYear + 5)
    for (let y = start; y <= end; y++) {
      list.push(y)
    }
    return list
  }, [viewYear])

  function handlePrevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear((y) => y - 1)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  function handleNextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear((y) => y + 1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  function handleSelectDay(day: number) {
    const iso = formatIso(viewYear, viewMonth, day)
    onChange(iso)
    setOpen(false)
  }

  function handleSelectToday() {
    onChange(todayIso)
    setViewYear(today.getFullYear())
    setViewMonth(today.getMonth())
    setOpen(false)
  }

  return (
    <div ref={containerRef} className="flex flex-col gap-1.5 sm:col-span-1">
      {/* Top Label & Active Date Badge */}
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-muted-foreground">
          {label} {required && <span className="text-destructive">*</span>}
        </label>
        {value && (
          <span className="text-[11px] font-semibold text-primary">
            {formatDisplay(value)}
          </span>
        )}
      </div>

      {/* Input Box Trigger with Popover directly anchored to it */}
      <div className="relative">
        <div
          onClick={() => setOpen((prev) => !prev)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              setOpen((prev) => !prev)
            }
          }}
          className={`group flex w-full cursor-pointer items-center justify-between rounded-2xl border bg-background px-3 py-2 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary/30 ${
            open
              ? "border-primary ring-2 ring-primary/20"
              : "border-border hover:border-foreground/30"
          }`}
        >
          <span className={value ? "font-medium text-foreground" : "text-muted-foreground"}>
            {value ? formatDisplay(value) : placeholder}
          </span>

          {/* Exactly ONE calendar icon button on the right */}
          <div
            className={`flex size-7 items-center justify-center rounded-xl transition-colors ${
              open ? "bg-primary/10 text-primary" : "text-muted-foreground group-hover:text-foreground"
            }`}
            title="Open Apple Calendar"
          >
            <Calendar className="size-4" />
          </div>
        </div>

        {/* Apple-Style Round Calendar Popover: floats right OVER the common date bubbles */}
        {open && (
          <div className="absolute left-0 top-[calc(100%+6px)] z-50 w-72 max-w-[calc(100vw-2rem)] rounded-3xl border border-white/20 bg-card/95 p-4 shadow-2xl backdrop-blur-2xl ring-1 ring-black/10 dark:border-white/10 dark:bg-zinc-900/95 dark:ring-white/10 animate-in fade-in zoom-in-95 duration-150">
          {/* Header: Chevrons + Month/Year */}
          <div className="mb-3 flex items-center justify-between px-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="flex size-7 items-center justify-center rounded-full text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-95"
              title="Previous month"
            >
              <ChevronLeft className="size-4" />
            </button>

            <div className="flex items-center gap-1 text-sm font-semibold tracking-tight text-foreground">
              <span>{MONTH_NAMES[viewMonth]}</span>
              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="cursor-pointer rounded-lg bg-transparent px-1 py-0.5 font-semibold text-foreground outline-none transition-colors hover:bg-muted hover:text-primary"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y} className="bg-popover text-popover-foreground">
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              className="flex size-7 items-center justify-center rounded-full text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-95"
              title="Next month"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="mb-1.5 grid grid-cols-7 text-center text-[11px] font-semibold text-muted-foreground/70">
            {DAYS_OF_WEEK.map((d) => (
              <span key={d} className="py-0.5">
                {d}
              </span>
            ))}
          </div>

          {/* Round Day Cells Grid */}
          <div className="grid grid-cols-7 gap-1 place-items-center">
            {/* Blank leading days */}
            {Array.from({ length: startDayOfWeek }).map((_, i) => (
              <div key={`blank-${i}`} className="size-8" />
            ))}

            {/* Days of current month */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1
              const cellIso = formatIso(viewYear, viewMonth, day)
              const isSelected = value === cellIso
              const isToday = todayIso === cellIso

              return (
                <button
                  key={cellIso}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`flex size-8 items-center justify-center rounded-full text-xs transition-all active:scale-90 ${
                    isSelected
                      ? "bg-primary font-semibold text-primary-foreground shadow-md ring-2 ring-primary/30"
                      : isToday
                      ? "border border-primary/60 font-bold text-primary hover:bg-primary/10"
                      : "font-medium text-foreground hover:bg-muted"
                  }`}
                >
                  {day}
                </button>
              )
            })}
          </div>

          {/* Popover Footer: Today shortcut & Close */}
          <div className="mt-3 flex items-center justify-between border-t border-border/40 pt-2.5 px-1">
            <button
              type="button"
              onClick={handleSelectToday}
              className="rounded-full px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full bg-muted/70 px-3 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
            >
              Done
            </button>
          </div>
        </div>
      )}
      </div>

      {/* Bubble Pills: Today, Yesterday, etc. (kept and rounded like bubbles) */}
      {presets.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {presets.map((preset) => {
            const isSelected = value === preset.date
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChange(preset.date)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all active:scale-95 ${
                  isSelected
                    ? "border-primary bg-primary/15 font-semibold text-primary ring-1 ring-primary/30 shadow-xs"
                    : "border-border/60 bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {preset.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
