"use client"

import { useState } from "react"
import { useStore } from "@/lib/store"
import { Camera, ExternalLink, Search, Sparkles, Upload } from "lucide-react"

export function ProductFinder() {
  const { addTicket, currentUser, devices, logAiSearch } = useStore()
  const [query, setQuery] = useState("")
  const [image, setImage] = useState<string | null>(null)
  const [result, setResult] = useState<{ name: string; description: string; productUrl: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")

  async function findProduct() {
    if (!query.trim() && !image) return
    setLoading(true); setMessage(""); setResult(null)
    try {
      const response = await fetch("/api/product-finder", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query, image }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setResult(data)
      await logAiSearch(query || "Image product search", data ? 1 : 0)
    } catch (error) { setMessage(error instanceof Error ? error.message : "Something went wrong.") } finally { setLoading(false) }
  }

  function handleImage(file?: File) {
    if (!file || !file.type.startsWith("image/")) return
    const reader = new FileReader(); reader.onload = () => setImage(String(reader.result)); reader.readAsDataURL(file)
  }

  function requestProduct() {
    if (!result || !currentUser) return
    const assignedDevice = devices.find((device) => device.assignedTo === currentUser.id)
    if (!assignedDevice) {
      setMessage("You need an assigned device before submitting a product request.")
      return
    }
    addTicket(assignedDevice.id, result.name, `AI product finder request: ${result.description}`, "medium", "medium", undefined, result.productUrl, "ai-finder")
    setMessage("Request sent to your admin for approval."); setResult(null); setQuery(""); setImage(null)
  }

  return <section className="mac-shadow flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-5">
    <div className="flex items-start gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Sparkles className="size-5" /></div><div><h2 className="font-semibold">AI product finder</h2><p className="text-sm text-muted-foreground">Describe an item or upload a photo. We&apos;ll find a purchase link and send it with your request.</p></div></div>
    <textarea value={query} onChange={(e) => setQuery(e.target.value)} placeholder="I need a USB-C charger for a MacBook Pro…" className="min-h-24 resize-none rounded-xl border border-border bg-background p-3 text-sm outline-none ring-primary/30 placeholder:text-muted-foreground focus:ring-2" />
    <div className="flex flex-wrap items-center gap-2"><label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm font-medium hover:bg-muted"><Upload className="size-4" />{image ? "Photo attached" : "Upload photo"}<input type="file" accept="image/*" className="sr-only" onChange={(e) => handleImage(e.target.files?.[0])} /></label><button onClick={findProduct} disabled={loading || (!query.trim() && !image)} className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"><Search className="size-4" />{loading ? "Finding…" : "Find product"}</button></div>
    {result && <div className="flex flex-col gap-3 rounded-xl bg-secondary/60 p-4"><div><p className="font-medium">{result.name}</p><p className="text-sm text-muted-foreground">{result.description}</p></div><div className="flex flex-wrap gap-2"><a href={result.productUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium"><ExternalLink className="size-4" />View retailer results</a><button onClick={requestProduct} className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground">Attach to ticket</button></div></div>}
    {message && <p className="text-sm text-muted-foreground" role="status">{message}</p>}
  </section>
}
