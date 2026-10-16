"use client"

import { useEffect, useState } from "react"
import { useStore } from "@/lib/store"
import { Camera, ExternalLink, Key, Search, Sparkles, Upload, X, Check, Info } from "lucide-react"

export function ProductFinder() {
  const { addTicket, currentUser, devices, logAiSearch } = useStore()
  const [query, setQuery] = useState("")
  const [image, setImage] = useState<string | null>(null)
  const [result, setResult] = useState<{
    name: string
    description: string
    productUrl: string
    provider?: string
    isFallback?: boolean
  } | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")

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
    setTimeout(() => {
      setKeySavedToast(false)
      setShowKeyModal(false)
    }, 1200)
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
      if (!response.ok) throw new Error(data.error || "Search failed")
      setResult(data)
      await logAiSearch(query || "Image product search", data ? 1 : 0)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.")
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
    if (!assignedDevice) {
      setMessage("You need an assigned device before submitting a product request.")
      return
    }
    addTicket(
      assignedDevice.id,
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

  return (
    <section className="mac-shadow flex flex-col gap-4 rounded-3xl border border-border/70 bg-card p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Sparkles className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-foreground">AI product finder</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold text-violet-600 dark:text-violet-400">
                <Sparkles className="size-3" />
                Gemini Flash Ready
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Describe an item or upload a photo to find product matches and specs.
            </p>
          </div>
        </div>

        {/* Free API Key Configuration Button */}
        <div>
          <button
            type="button"
            onClick={() => setShowKeyModal((prev) => !prev)}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
              apiKey
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15"
                : "border-border/70 bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Key className="size-3.5" />
            <span>{apiKey ? "Free API Key Active" : "Link Free API Key"}</span>
            {apiKey && <span className="size-1.5 rounded-full bg-emerald-500" />}
          </button>
        </div>
      </div>

      {/* Free API Key Setup Panel */}
      {showKeyModal && (
        <div className="rounded-2xl border border-border/80 bg-muted/30 p-4 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Key className="size-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Connect Free Google Gemini API Key</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowKeyModal(false)}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>

          <p className="mt-1 text-xs text-muted-foreground">
            Google AI Studio offers a 100% free API key with no credit card required. Paste your key below to power
            text and photo search.
          </p>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="password"
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              placeholder="Paste your free Gemini API key (AIzaSy…)"
              className="w-full flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-primary/30"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveKey}
                className="flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-all hover:bg-primary/90"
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
                  className="rounded-xl border border-border px-3 py-2 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="mt-2.5 flex items-center gap-1 text-[11px] text-muted-foreground">
            <Info className="size-3.5 shrink-0 text-primary" />
            <span>
              Don&apos;t have a key?{" "}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-primary underline underline-offset-2 hover:opacity-80"
              >
                Get your free key at Google AI Studio &rarr;
              </a>{" "}
              (Takes 10 seconds with any Google account).
            </span>
          </div>
        </div>
      )}

      {/* Query Textarea */}
      <textarea
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="I need a USB-C charger for a MacBook Pro, or an ergonomic wireless mouse…"
        className="min-h-24 resize-none rounded-2xl border border-border bg-background p-3.5 text-sm text-foreground outline-none ring-primary/30 placeholder:text-muted-foreground focus:ring-2"
      />

      {/* Actions: Photo Upload & Find Button */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-border bg-background/80 px-3.5 py-2 text-xs font-medium text-foreground transition-all hover:bg-muted">
          <Upload className="size-3.5 text-muted-foreground" />
          {image ? "Photo attached" : "Upload photo"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => handleImage(e.target.files?.[0])}
          />
        </label>

        {image && (
          <button
            type="button"
            onClick={() => setImage(null)}
            className="flex items-center gap-1 rounded-full bg-muted/60 px-2.5 py-1 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-3" /> Remove photo
          </button>
        )}

        <button
          onClick={findProduct}
          disabled={loading || (!query.trim() && !image)}
          className="flex items-center gap-2 rounded-2xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 disabled:opacity-50"
        >
          <Search className="size-3.5" />
          {loading ? "Analyzing & Searching…" : "Find product"}
        </button>
      </div>

      {/* Search Result */}
      {result && (
        <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-secondary/50 p-4.5 animate-in fade-in duration-200">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-foreground text-sm">{result.name}</p>
                {result.provider === "gemini" && (
                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    Live Gemini AI
                  </span>
                )}
                {result.provider === "groq" && (
                  <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                    Groq Llama
                  </span>
                )}
                {result.isFallback && (
                  <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                    Smart Match
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{result.description}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href={result.productUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-all hover:bg-muted"
            >
              <ExternalLink className="size-3.5" />
              View Google Shopping results
            </a>
            <button
              onClick={requestProduct}
              className="rounded-xl bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground transition-all hover:bg-primary/90"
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
