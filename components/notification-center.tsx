"use client"

import { useState } from "react"
import { Bell, CheckCheck } from "lucide-react"
import { useStore } from "@/lib/store"

export function NotificationCenter() {
  const { currentUser, notifications, markNotificationRead, markAllNotificationsRead } = useStore()
  const [open, setOpen] = useState(false)
  const visible = notifications.filter((notification) => notification.role === currentUser?.role)
  const unread = visible.filter((notification) => !notification.read).length
  return <div className="relative"><button aria-label="Notifications" onClick={() => setOpen((value) => !value)} className="relative flex size-10 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"><Bell className="size-5" />{unread > 0 && <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">{unread}</span>}</button>{open && <div className="absolute right-0 top-12 z-20 w-80 rounded-2xl border border-border bg-card p-3 shadow-xl"><div className="flex items-center justify-between border-b border-border px-2 pb-3"><div><h2 className="text-sm font-semibold">Notifications</h2><p className="text-xs text-muted-foreground">{unread} unread updates</p></div><button onClick={markAllNotificationsRead} className="flex items-center gap-1 text-xs font-medium text-primary"><CheckCheck className="size-3.5" />Mark all read</button></div><div className="flex max-h-80 flex-col overflow-y-auto">{visible.map((notification) => <button key={notification.id} onClick={() => markNotificationRead(notification.id)} className={`flex flex-col gap-1 border-b border-border/60 px-2 py-3 text-left last:border-0 ${notification.read ? "opacity-70" : "bg-primary/5"}`}><div className="flex items-center gap-2"><span className={`size-1.5 rounded-full ${notification.read ? "bg-muted-foreground/40" : "bg-primary"}`} /><span className="text-sm font-medium">{notification.title}</span></div><p className="pl-3.5 text-xs text-muted-foreground">{notification.message}</p><p className="pl-3.5 text-[10px] text-muted-foreground/70">{notification.createdAt}</p></button>)}</div></div>}</div>
}
