import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type NotifType = "info" | "success" | "warning" | "emergency";
export type AppNotification = {
  id: string;
  user_id?: string | null;
  type: NotifType;
  title: string;
  body?: string | null;
  read: boolean;
  created_at: string;
  meta?: Record<string, unknown> | null;
};

const LS_KEY = "mediscanix_notifications";

function loadLocal(): AppNotification[] {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "[]");
  } catch {
    return [];
  }
}
function saveLocal(items: AppNotification[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(items.slice(0, 100)));
}

export function useNotifications() {
  const { user } = useAuth();
  const [items, setItems] = useState<AppNotification[]>(loadLocal);
  const [loading, setLoading] = useState(false);

  const unreadCount = items.filter((n) => !n.read).length;

  // Load from DB when signed in; realtime subscribe
  useEffect(() => {
    if (!user) {
      setItems(loadLocal());
      return;
    }
    let cancelled = false;
    setLoading(true);
    supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100)
      .then(({ data }) => {
        if (cancelled) return;
        setItems((data as AppNotification[]) || []);
        setLoading(false);
      });

    const channel = supabase
      .channel(`notif-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        (payload) => {
          setItems((prev) => {
            if (payload.eventType === "INSERT") {
              return [payload.new as AppNotification, ...prev].slice(0, 100);
            }
            if (payload.eventType === "UPDATE") {
              return prev.map((n) => (n.id === (payload.new as AppNotification).id ? (payload.new as AppNotification) : n));
            }
            if (payload.eventType === "DELETE") {
              return prev.filter((n) => n.id !== (payload.old as AppNotification).id);
            }
            return prev;
          });
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Persist local when signed-out
  useEffect(() => {
    if (!user) saveLocal(items);
  }, [items, user]);

  const add = useCallback(
    async (title: string, type: NotifType = "info", body?: string) => {
      if (user) {
        await supabase.from("notifications").insert({ user_id: user.id, type, title, body });
      } else {
        const n: AppNotification = {
          id: `${Date.now()}-${Math.random()}`,
          type,
          title,
          body,
          read: false,
          created_at: new Date().toISOString(),
        };
        setItems((prev) => [n, ...prev].slice(0, 100));
      }
    },
    [user]
  );

  const markAllRead = useCallback(async () => {
    if (user) {
      await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
    } else {
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    }
  }, [user]);

  const markRead = useCallback(
    async (id: string) => {
      if (user) {
        await supabase.from("notifications").update({ read: true }).eq("id", id);
      } else {
        setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      }
    },
    [user]
  );

  return { items, unreadCount, loading, add, markAllRead, markRead };
}
