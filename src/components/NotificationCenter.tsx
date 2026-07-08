import { useEffect, useRef } from "react";
import { Bell, AlertTriangle, CheckCircle2, Info, AlertCircle } from "lucide-react";
import type { AppNotification, NotifType } from "@/hooks/useNotifications";

const ICONS: Record<NotifType, { Icon: typeof Bell; color: string }> = {
  info: { Icon: Info, color: "text-blue-500" },
  success: { Icon: CheckCircle2, color: "text-green-500" },
  warning: { Icon: AlertCircle, color: "text-amber-500" },
  emergency: { Icon: AlertTriangle, color: "text-red-500" },
};

interface Props {
  open: boolean;
  onClose: () => void;
  items: AppNotification[];
  onMarkAllRead: () => void;
  onItemClick: (n: AppNotification) => void;
}

const NotificationCenter = ({ open, onClose, items, onMarkAllRead, onItemClick }: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    setTimeout(() => document.addEventListener("mousedown", handler), 0);
    return () => document.removeEventListener("mousedown", handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Notifications"
      className="absolute right-2 sm:right-4 top-full mt-2 w-[380px] max-w-[calc(100vw-1rem)] max-h-[500px] overflow-y-auto glass-card v6-slide-down z-[200] p-4"
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-foreground flex items-center gap-2">
          <Bell className="w-4 h-4" /> Notifications
        </h3>
        {items.some((n) => !n.read) && (
          <button
            onClick={onMarkAllRead}
            className="text-xs font-semibold px-3 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition"
          >
            Mark all read
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">No notifications yet 🔔</p>
      ) : (
        <ul className="space-y-2">
          {items.map((n) => {
            const { Icon, color } = ICONS[n.type] || ICONS.info;
            return (
              <li key={n.id}>
                <button
                  onClick={() => onItemClick(n.id)}
                  className="w-full flex items-start gap-3 p-3 rounded-xl hover:bg-foreground/5 transition text-left"
                >
                  <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${color}`} />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${n.read ? "text-muted-foreground" : "text-foreground font-semibold"}`}>
                      {n.title}
                    </p>
                    {n.body && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.body}</p>}
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {new Date(n.created_at).toLocaleString()}
                    </p>
                  </div>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0 mt-2" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default NotificationCenter;
