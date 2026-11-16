"use client"

import { useEffect, useState } from "react"
import { useStore } from "@/lib/store"
import { Camera, ExternalLink, Key, Search, Sparkles, Upload, X, Check, Info, AlertCircle, PlusCircle } from "lucide-react"
import type { DeviceType } from "@/lib/types"

export function ProductFinder() {
  const { addTicket, addDevice, currentUser, devices, logAiSearch } = useStore()
  const [query, setQuery] = useState("")
  const [image, setImage] = useState<string | null>(null)
  const [result, setResult] = useState<{
    name: string
    description: string
    productUrl: string
    provider?: string
  } | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [message, setMessage] = useState("")
  const [errorDetails, setErrorDetails] = useState<string | null>(null)

  // Free API Key management (saved in localStorage)
  const [apiKey, setApiKey] = useState("")
  const [inputKey, setInputKey] = useState("")
  const [showKeyModal, setShowKeyModal] = useState(false)
  const [keySavedToast, setKeySavedToast] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem("gemini_api_key")
      if (stored) {
        setApiKey(stored)
        setInputKey(stored)
      }
    } catch {
      // ignore
    }
  }, [])

  // Apple-like loading progress state cycler
  useEffect(() => {
    if (!loading) {
      setLoadingStep(0)
      return
    }
    const timer1 = setTimeout(() => setLoadingStep(1), 700)
    const timer2 = setTimeout(() => setLoadingStep(2), 1600)
    const timer3 = setTimeout(() => setLoadingStep(3), 2600)
    return () => {
      clearTimeout(timer1)
      clearTimeout(timer2)
      clearTimeout(timer3)
    }
  }, [loading])

  function handleSaveKey() {
    const trimmed = inputKey.trim()
    setApiKey(trimmed)
    try {
      if (trimmed) {
        localStorage.setItem("gemini_api_key", trimmed)
      } else {
        localStorage.removeItem("gemini_api_key")
      }
    } catch {
      // ignore
    }
    setKeySavedToast(true)
    setErrorDetails(null)
    setTimeout(() => {
      setKeySavedToast(false)
      setShowKeyModal(false)
    }, 1000)
  }

  function handleRemoveKey() {
    setApiKey("")
    setInputKey("")
    try {
      localStorage.removeItem("gemini_api_key")
    } catch {
      // ignore
    }
    setShowKeyModal(false)
  }

  async function findProduct() {
    if (!query.trim() && !image) return
    setLoading(true)
    setMessage("")
    setErrorDetails(null)
    setResult(null)

    try {
      const response = await fetch("/api/product-finder", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(apiKey ? { "x-gemini-key": apiKey } : {}),
        },
        body: JSON.stringify({ query, image, apiKey }),
      })
      const data = await response.json()
      if (!response.ok) {
        if (data.requiresKey) {
          setShowKeyModal(true)
        }
        throw new Error(data.error || "Online AI search failed")
      }
      setResult(data)
      await logAiSearch(query || "Image product search", data ? 1 : 0)
    } catch (error: any) {
      setErrorDetails(error?.message || "Failed to connect to online AI.")
    } finally {
      setLoading(false)
    }
  }

  function handleImage(file?: File) {
    if (!file || !file.type.startsWith("image/")) return
    const reader = new FileReader()
    reader.onload = () => setImage(String(reader.result))
    reader.readAsDataURL(file)
  }

  function requestProduct() {
    if (!result || !currentUser) return
    const assignedDevice = devices.find((device) => device.assignedTo === currentUser.id)
    const targetDeviceId = assignedDevice?.id || (devices.length > 0 ? devices[0].id : "general-request")

    addTicket(
      targetDeviceId,
      result.name,
      `AI product finder request: ${result.description}`,
      "medium",
      "medium",
      undefined,
      result.productUrl,
      "ai-finder"
    )
    setMessage("Request sent to your admin for approval.")
    setResult(null)
    setQuery("")
    setImage(null)
  }

  async function addDirectlyToInventory() {
    if (!result) return

    // Guess a reasonable device type from name and description
    const text = (result.name + " " + result.description).toLowerCase()
    let type: DeviceType = "accessory"
    if (text.includes("macbook") || text.includes("laptop") || text.includes("thinkpad") || text.includes("notebook")) {
      type = "laptop"
    } else if (text.includes("monitor") || text.includes("display") || text.includes("screen")) {
      type = "monitor"
    } else if (text.includes("mouse")) {
      type = "mouse"
    } else if (text.includes("keyboard")) {
      type = "keyboard"
    } else if (text.includes("dock") || text.includes("hub")) {
      type = "docking-station"
    } else if (text.includes("phone") || text.includes("iphone")) {
      type = "phone"
    } else if (text.includes("ipad") || text.includes("tablet")) {
      type = "tablet"
    } else if (text.includes("desktop") || text.includes("mac mini") || text.includes("workstation")) {
      type = "desktop"
    } else if (text.includes("server") || text.includes("rack")) {
      type = "server"
    }

    const newId = `d-${Date.now()}`
    const success = await addDevice({
      id: newId,
      name: result.name,
      type,
      serialNumber: `AI-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      assetTag: `TAG-${Math.floor(1000 + Math.random() * 9000)}`,
      status: "available",
      assignedTo: null,
      model: result.name.slice(0, 32),
      purchaseDate: new Date().toISOString().slice(0, 10),
      notes: `Discovered and added via AI Product Finder. URL: ${result.productUrl || ""}`,
    })

    if (success) {
      setMessage(`Successfully added "${result.name}" directly into Inventory and Firestore!`)
      setResult(null)
      setQuery("")
      setImage(null)
    } else {
      setMessage("Could not add device to inventory. Please try again.")
    }
  }

  const loadingStages = [
    "Connecting to Gemini AI Engine…",
    "Analyzing specifications & image tokens…",
    "Cross-referencing verified hardware catalog…",
    "Finalizing product matches & shopping links…",
  ]

  return (
    <section className="mac-shadow flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6 transition-all">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-xs">
            <Sparkles className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-foreground tracking-tight">AI Product Finder</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Online Only
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Powered exclusively by online Google Gemini API for real-time hardware intelligence.
            </p>
          </div>
        </div>

        {/* Free API Key Configuration Button */}
        <div>
          <button
            type="button"
            onClick={() => setShowKeyModal((prev) => !prev)}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all active:scale-95 ${
              apiKey
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15"
                : "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15"
            }`}
          >
            <Key className="size-3.5" />
            <span>{apiKey ? "Free API Key Connected" : "Link Free API Key"}</span>
            {apiKey && <span className="size-1.5 rounded-full bg-emerald-500" />}
          </button>
        </div>
      </div>

      {/* Free API Key Setup Panel */}
      {showKeyModal && (
        <div className="animate-mac-scale-in mac-glass-strong rounded-2xl border border-border/80 p-4 shadow-lg">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Key className="size-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Connect Free Google Gemini API Key</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowKeyModal(false)}
              className="text-muted-foreground hover:text-foreground active:scale-90"
            >
              <X className="size-4" />
            </button>
          </div>

          <p className="mt-1 text-xs text-muted-foreground">
            A free Gemini API key is required to use this feature online. Google AI Studio provides 100% free API keys (1,500 daily requests, no billing/card needed).
          </p>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="password"
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              placeholder="Paste free Gemini API key (AIzaSy…)"
              className="w-full flex-1 rounded-xl border border-border bg-background/80 px-3 py-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-primary/30"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveKey}
                className="flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-95"
              >
                {keySavedToast ? (
                  <>
                    <Check className="size-3.5" /> Saved!
                  </>
                ) : (
                  "Save Key"
                )}
              </button>
              {apiKey && (
                <button
                  type="button"
                  onClick={handleRemoveKey}
                  className="rounded-xl border border-border px-3 py-2 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive active:scale-95"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="mt-2.5 flex items-center gap-1 text-[11px] text-muted-foreground">
            <Info className="size-3.5 shrink-0 text-primary" />
            <span>
              Don&apos;t have a free key?{" "}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-primary underline underline-offset-2 hover:opacity-80"
              >
                Get your free key from Google AI Studio &rarr;
              </a>{" "}
              (Takes 10 seconds).
            </span>
          </div>
        </div>
      )}

      {/* Query Textarea */}
      <textarea
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Describe the hardware you need (e.g. 'Dual 4K Thunderbolt 4 docking station for MacBook Pro' or 'Ergonomic vertical wireless mouse with silent clicks')…"
        className="min-h-24 resize-none rounded-2xl border border-border bg-background p-3.5 text-sm text-foreground outline-none ring-primary/30 placeholder:text-muted-foreground focus:ring-2"
        disabled={loading}
      />

      {/* Actions: Photo Upload & Find Button */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-border bg-background/80 px-3.5 py-2 text-xs font-medium text-foreground transition-all hover:bg-muted active:scale-95">
          <Upload className="size-3.5 text-muted-foreground" />
          {image ? "Photo attached" : "Upload photo of device"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={loading}
            onChange={(e) => handleImage(e.target.files?.[0])}
          />
        </label>

        {image && (
          <button
            type="button"
            onClick={() => setImage(null)}
            className="flex items-center gap-1 rounded-full bg-muted/60 px-2.5 py-1 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground active:scale-90"
          >
            <X className="size-3" /> Remove photo
          </button>
        )}

        <button
          onClick={findProduct}
          disabled={loading || (!query.trim() && !image)}
          className="flex items-center gap-2 rounded-2xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-95 disabled:pointer-events-none disabled:opacity-50"
        >
          <Search className="size-3.5" />
          Find product
        </button>
      </div>

      {/* Apple-like Loading Box */}
      {loading && (
        <div className="animate-mac-scale-in mac-glass-strong flex flex-col items-center justify-center gap-3.5 rounded-2xl border border-border/80 p-7 text-center">
          {/* Apple-style spinning flower / radial activity indicator */}
          <div className="relative flex size-10 items-center justify-center">
            <div className="size-8 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
            <Sparkles className="absolute size-3.5 text-primary animate-pulse" />
          </div>

          <div className="flex flex-col items-center gap-1">
            <p className="text-sm font-semibold tracking-tight text-foreground">
              {loadingStages[loadingStep]}
            </p>
            <p className="text-xs text-muted-foreground">
              Querying Google Gemini Cloud Neural Models…
            </p>
          </div>

          {/* Smooth Apple Progress Bar */}
          <div className="h-1.5 w-52 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full bg-primary transition-all duration-500 ease-out rounded-full"
              style={{ width: `${Math.min((loadingStep + 1) * 25, 95)}%` }}
            />
          </div>
        </div>
      )}

      {/* Error / Key required banner */}
      {errorDetails && (
        <div className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive animate-mac-fade-in">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Unable to Complete Online Search</p>
            <p className="mt-0.5 leading-relaxed">{errorDetails}</p>
            {!apiKey && (
              <button
                type="button"
                onClick={() => setShowKeyModal(true)}
                className="mt-2 inline-flex items-center gap-1 font-medium underline underline-offset-2 hover:opacity-80"
              >
                Click here to add your free Gemini key &rarr;
              </button>
            )}
          </div>
        </div>
      )}

      {/* Search Result */}
      {result && !loading && (
        <div className="animate-mac-scale-in flex flex-col gap-3 rounded-2xl border border-border/80 bg-secondary/50 p-4.5 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-foreground text-sm">{result.name}</p>
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Live Gemini AI
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{result.description}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href={result.productUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-all hover:bg-muted active:scale-95"
            >
              <ExternalLink className="size-3.5" />
              View Google Shopping results
            </a>

            {currentUser?.role === "admin" && (
              <button
                type="button"
                onClick={addDirectlyToInventory}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white transition-all hover:bg-emerald-700 active:scale-95"
              >
                <PlusCircle className="size-3.5" />
                Add directly to inventory
              </button>
            )}

            <button
              onClick={requestProduct}
              className="rounded-xl bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground transition-all hover:bg-primary/90 active:scale-95"
            >
              Attach to ticket request
            </button>
          </div>
        </div>
      )}

      {message && (
        <p className="text-xs text-muted-foreground" role="status">
          {message}
        </p>
      )}
    </section>
  )
}
