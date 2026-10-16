"use client"

import { useState } from "react"
import { useStore } from "@/lib/store"
import type { Role } from "@/lib/types"
import { AppleSelect, type AppleSelectOption } from "./apple-select"
import { Shield, User2 } from "lucide-react"

const roleOptions: AppleSelectOption<Role>[] = [
  { value: "user", label: "User", icon: <User2 className="size-4 text-muted-foreground" /> },
  { value: "admin", label: "Admin", icon: <Shield className="size-4 text-primary" /> },
]

export function CreateAccountForm({ onClose }: { onClose: () => void }) {
  const { createUser } = useStore()
  const [form, setForm] = useState({ username: "", firstName: "", lastName: "", email: "", department: "", title: "", location: "", role: "user" as Role, password: "" })
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }))
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (Object.values(form).some((value) => !value.trim())) { setError("Complete every required field."); return }
    setLoading(true)
    setError("")
    try {
      const created = await createUser({ ...form, name: `${form.firstName} ${form.lastName}` })
      if (!created) { setError("Username or email already exists, or creation failed."); return }
      onClose()
    } catch {
      setError("An error occurred while creating the account.")
    } finally {
      setLoading(false)
    }
  }
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm" onMouseDown={onClose}>
    <form onSubmit={submit} onMouseDown={(event) => event.stopPropagation()} className="mac-glass-strong mac-shadow-lg max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/20 p-6">
      <div className="mb-5 flex items-start justify-between"><div><h2 className="text-xl font-semibold">Create account</h2><p className="text-sm text-muted-foreground">Only admins can create user or admin accounts.</p></div><button type="button" onClick={onClose} className="text-sm text-muted-foreground">Close</button></div>
      <div className="grid gap-3 sm:grid-cols-2">
        {([['username','Username'],['firstName','First name'],['lastName','Last name'],['email','Email address'],['department','Department'],['title','Title'],['location','Location'],['password','Temporary password']] as const).map(([key, label]) => <label key={key} className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">{label}<input required type={key === "password" ? "password" : key === "email" ? "email" : "text"} value={form[key]} onChange={(event) => update(key, event.target.value)} className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30" /></label>)}
        <AppleSelect<Role>
          label="Role"
          value={form.role}
          onChange={(val) => update("role", val)}
          options={roleOptions}
        />
      </div>
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
      <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-sm hover:bg-muted">Cancel</button><button type="submit" disabled={loading} className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-70">{loading ? "Creating..." : "Create account"}</button></div>
    </form>
  </div>
}
