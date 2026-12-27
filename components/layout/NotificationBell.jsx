"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { apiFetch } from "@/lib/client/api-client";
import { roleHome } from "@/lib/domain/roles";
import { formatDateTime } from "@/lib/domain/format";
import { IconBell } from "@/components/ui/icons";

/**
 * In-app notifications: bell with unread badge + dropdown.
 * Polls every 30s while signed in; opening the panel marks all read.
 */
export default function NotificationBell() {
  const { user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch("/api/notifications");
      setItems(data.notifications || []);
      setUnread(data.unread || 0);
    } catch {
      /* panel is best-effort; stay silent */
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [user, load]);

  const toggle = async () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      await load();
      if (unread > 0) {
        setUnread(0);
        apiFetch("/api/notifications/read", { method: "POST", body: {} }).catch(() => {});
      }
    }
  };

  const onItemClick = (n) => {
    setOpen(false);
    if (n.orderId) router.push(roleHome(user.role));
  };

  if (!user) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        className="relative grid h-10 w-10 place-items-center rounded-full border border-ink/15 bg-card/60 text-ink transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/60 hover:text-accent hover:shadow-glow active:translate-y-0 active:scale-90"
      >
        <IconBell width={18} height={18} />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-gradient-to-br from-flame to-accent px-1 text-[11px] font-extrabold text-white shadow-glow ring-2 ring-surface">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <button type="button" aria-label="Close notifications" onClick={() => setOpen(false)} className="fixed inset-0 z-40 cursor-default" />
          <div className="absolute right-0 top-full z-50 mt-2 w-[min(340px,calc(100vw-2rem))] overflow-hidden rounded-[18px] border border-ink/10 bg-surface shadow-lift">
            <p className="border-b border-ink/10 px-4 py-3 text-sm font-extrabold">Notifications</p>
            <ul className="max-h-[60vh] divide-y divide-ink/10 overflow-y-auto">
              {items.length === 0 && (
                <li className="px-4 py-6 text-center text-sm font-semibold text-soft">No notifications yet — order updates will land here.</li>
              )}
              {items.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => onItemClick(n)} className="w-full px-4 py-3 text-left transition-colors hover:bg-accent/5">
                    <span className="flex items-start gap-2">
                      {!n.isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-flame" aria-hidden />}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold">{n.title}</span>
                        {n.body && <span className="pretty block text-xs font-medium text-soft">{n.body}</span>}
                        <span className="mt-0.5 block text-[11px] font-semibold text-soft/70">{formatDateTime(n.createdAt)}</span>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <Link href={roleHome(user.role)} onClick={() => setOpen(false)} className="block border-t border-ink/10 px-4 py-3 text-center text-xs font-bold text-accent hover:underline">
              View {user.role === "customer" ? "your orders" : "your dashboard"}
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
