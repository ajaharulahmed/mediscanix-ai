import { useEffect, useState } from "react";
import { History } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type ActivityRow = {
  id: string;
  connection_id: string;
  action: string;
  performed_by: string;
  details: Record<string, unknown> | null;
  created_at: string;
};

const LABELS: Record<string, string> = {
  connection_requested: "Connection requested",
  connection_accepted: "Connection accepted",
  connection_removed: "Connection removed",
  permission_changed: "Permission changed",
  relationship_changed: "Relationship updated",
};

function describe(row: ActivityRow): string {
  const d = (row.details ?? {}) as Record<string, unknown>;
  switch (row.action) {
    case "permission_changed":
      return `${String(d.key ?? "permission")} ${d.enabled ? "granted" : "revoked"}`;
    case "relationship_changed":
      return `Set to ${String(d.relationship ?? "—")}`;
    case "connection_removed":
      return d.reason ? String(d.reason) : "Shared access revoked";
    case "connection_requested":
      return d.relationship ? `Relationship: ${String(d.relationship)}` : "";
    default:
      return "";
  }
}

interface Props {
  /** Limit to a single connection, or omit for the whole family timeline. */
  connectionId?: string;
  connectionIds?: string[];
  limit?: number;
}

const FamilyTimeline = ({ connectionId, connectionIds, limit = 30 }: Props) => {
  const [rows, setRows] = useState<ActivityRow[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      let q = (supabase.from("family_activity_log" as never) as any)
        .select("id, connection_id, action, performed_by, details, created_at")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (connectionId) q = q.eq("connection_id", connectionId);
      else if (connectionIds) {
        if (connectionIds.length === 0) { if (!cancelled) setRows([]); return; }
        q = q.in("connection_id", connectionIds);
      }
      const { data } = await q;
      if (!cancelled) setRows((data as ActivityRow[]) ?? []);
    };
    load();

    const ch = supabase
      .channel("family-timeline-" + (connectionId ?? "all"))
      .on("postgres_changes", { event: "*", schema: "public", table: "family_activity_log" }, () => load())
      .subscribe();

    return () => { cancelled = true; supabase.removeChannel(ch); };
  }, [connectionId, connectionIds?.join(","), limit]);

  return (
    <div className="glass-card p-5">
      <h2 className="font-semibold text-foreground mb-3 flex items-center gap-2">
        <History className="w-4 h-4 text-primary" /> Family timeline
      </h2>

      {rows === null ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No family activity yet.</p>
      ) : (
        <ol className="relative border-l border-border ml-2 space-y-3">
          {rows.map((r) => (
            <li key={r.id} className="ml-4">
              <span className="absolute -left-[5px] w-2.5 h-2.5 rounded-full bg-primary mt-1.5" />
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-foreground">
                  {LABELS[r.action] ?? r.action}
                </p>
                <span className="text-[10px] text-muted-foreground shrink-0">
                  {new Date(r.created_at).toLocaleString()}
                </span>
              </div>
              {describe(r) && (
                <p className="text-xs text-muted-foreground">{describe(r)}</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};

export default FamilyTimeline;
