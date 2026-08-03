import { useState } from "react";
import { toast } from "sonner";
import {
  CalendarClock, BellRing, FileLock2, Upload, Siren, PhoneCall,
  FileBarChart2, ScanText, ShieldCheck,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const PERMISSION_KEYS = [
  { key: "view_schedule", label: "View medicine schedule", icon: CalendarClock },
  { key: "receive_reminders", label: "Receive reminders", icon: BellRing },
  { key: "view_vault", label: "View Health Vault", icon: FileLock2 },
  { key: "upload_files", label: "Upload files", icon: Upload },
  { key: "receive_sos", label: "Receive SOS alerts", icon: Siren },
  { key: "trigger_sos", label: "Trigger SOS on my behalf", icon: PhoneCall },
  { key: "view_reports", label: "View health reports", icon: FileBarChart2 },
  { key: "scan_prescriptions", label: "Scan prescriptions", icon: ScanText },
] as const;

export type PermissionMap = Partial<Record<(typeof PERMISSION_KEYS)[number]["key"], boolean>>;

interface Props {
  connectionId: string;
  permissions: PermissionMap;
  /** Only the member (data owner) can change permissions granted to their admin. */
  canEdit: boolean;
  onChanged?: () => void;
}

const PermissionManager = ({ connectionId, permissions, canEdit, onChanged }: Props) => {
  const [pending, setPending] = useState<string | null>(null);
  const [local, setLocal] = useState<PermissionMap>(permissions);

  const toggle = async (key: string, next: boolean) => {
    setPending(key);
    setLocal((p) => ({ ...p, [key]: next }));
    const { error } = await (supabase.rpc as any)("set_connection_permission", {
      _connection_id: connectionId,
      _key: key,
      _enabled: next,
    });
    setPending(null);
    if (error) {
      setLocal((p) => ({ ...p, [key]: !next }));
      toast.error(error.message);
      return;
    }
    toast.success(next ? "Permission granted" : "Permission revoked");
    onChanged?.();
  };

  return (
    <div className="glass-card p-5">
      <h2 className="font-semibold text-foreground mb-1 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-primary" /> Permission manager
      </h2>
      <p className="text-xs text-muted-foreground mb-4">
        {canEdit
          ? "Changes save instantly and are logged in your family timeline."
          : "Only the data owner can change these permissions."}
      </p>

      <div className="grid gap-2">
        {PERMISSION_KEYS.map((p) => {
          const on = !!local[p.key];
          return (
            <label
              key={p.key}
              className={`flex items-center justify-between gap-3 p-3 rounded-xl border border-border ${
                canEdit ? "cursor-pointer" : "opacity-70"
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${on ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
                  <p.icon className="w-4 h-4" />
                </span>
                <span className="text-sm text-foreground truncate">{p.label}</span>
              </span>
              <input
                type="checkbox"
                checked={on}
                disabled={!canEdit || pending === p.key}
                onChange={(e) => toggle(p.key, e.target.checked)}
                className="w-5 h-5 accent-primary shrink-0"
              />
            </label>
          );
        })}
      </div>
    </div>
  );
};

export default PermissionManager;
