"use client"

import { useEffect, useRef, useState } from "react"
import { ChevronDown, Check } from "lucide-react"

export interface AppleSelectOption<T extends string> {
  value: T
  label: string
  icon?: React.ReactNode
}

interface AppleSelectProps<T extends string> {
  label?: string
  value: T
  onChange: (val: T) => void
  options: AppleSelectOption<T>[]
  placeholder?: string
  required?: boolean
  align?: "left" | "right"
  className?: string
  triggerClassName?: string
  popoverClassName?: string
}

export function AppleSelect<T extends string>({
  label,
  value,
  onChange,
  options,
  placeholder = "Select…",
  required,
  align = "left",
  className,
  triggerClassName,
  popoverClassName,
}: AppleSelectProps<T>) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const currentOption = options.find((o) => o.value === value)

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

  return (
    <div ref={containerRef} className={className || "flex flex-col gap-1.5 sm:col-span-1"}>
      {/* Label */}
      {label && (
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-muted-foreground">
            {label} {required && <span className="text-destructive">*</span>}
          </label>
        </div>
      )}

      {/* Trigger Bar (Apple rounded styling identical to AppleDatePicker) */}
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
          className={
            triggerClassName ||
            `group flex w-full cursor-pointer items-center justify-between rounded-2xl border bg-background px-3 py-2 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary/30 ${
              open
                ? "border-primary ring-2 ring-primary/20"
                : "border-border hover:border-foreground/30"
            }`
          }
        >
          <div className="flex items-center gap-2.5 truncate">
            {currentOption?.icon}
            <span className="font-medium text-foreground">
              {currentOption?.label || placeholder}
            </span>
          </div>

          <div
            className={`flex size-7 items-center justify-center rounded-xl transition-all ${
              open ? "bg-primary/10 text-primary" : "text-muted-foreground group-hover:text-foreground"
            }`}
          >
            <ChevronDown
              className={`size-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
            />
          </div>
        </div>

        {/* Apple-Style Rounded Popover Menu (Matching Apple Calendar rounded-3xl aesthetic) */}
        {open && (
          <div
            className={
              popoverClassName ||
              `absolute top-[calc(100%+6px)] z-50 w-full min-w-[210px] max-w-[calc(100vw-2rem)] rounded-3xl border border-white/20 bg-card/95 p-2 shadow-2xl backdrop-blur-2xl ring-1 ring-black/10 dark:border-white/10 dark:bg-zinc-900/95 dark:ring-white/10 animate-in fade-in zoom-in-95 duration-150 ${
                align === "right" ? "right-0" : "left-0"
              }`
            }
          >
            <div className="flex flex-col gap-1">
              {options.map((opt) => {
                const isSelected = opt.value === value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value)
                      setOpen(false)
                    }}
                    className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all cursor-pointer ${
                      isSelected
                        ? "bg-primary/10 text-primary font-semibold"
                        : "text-foreground hover:bg-muted active:scale-[0.99]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {opt.icon}
                      <span>{opt.label}</span>
                    </div>
                    {isSelected && <Check className="size-4 text-primary" />}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
