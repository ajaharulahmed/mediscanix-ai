import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Pause, Play, Trash2, Send, Pill } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Schedule = {
  id: string;
  owner_id: string;
  medicine_name: string;
  medicine_type: string | null;
  dosage: string | null;
  strength: string | null;
  quantity: number | null;
  food_relation: string | null;
  status: string;
  start_date: string;
  end_date: string | null;
  purpose: string | null;
  instructions: string | null;
};

type Props = {
  ownerId: string;
  canManage: boolean;
  refreshKey: number;
};

const MedicineScheduleTable = ({ ownerId, canManage, refreshKey }: Props) => {
  const [rows, setRows] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await (supabase as unknown as { from: (t: string) => { select: (s: string) => { eq: (c: string, v: string) => { order: (c: string, o: { ascending: boolean }) => Promise<{ data: Schedule[] | null }> } } } })
      .from("medicine_schedules")
      .select("*")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: false });
    setRows(data || []);
    setLoading(false);
  }, [ownerId]);

  useEffect(() => { load(); }, [load, refreshKey]);

  useEffect(() => {
    const ch = supabase
      .channel(`sched-${ownerId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "medicine_schedules", filter: `owner_id=eq.${ownerId}` }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [ownerId, load]);

  const setStatus = async (id: string, status: string) => {
    const { error } = await (supabase as unknown as { from: (t: string) => { update: (r: unknown) => { eq: (c: string, v: string) => Promise<{ error: { message: string } | null }> } } })
      .from("medicine_schedules")
      .update({ status })
      .eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`Schedule ${status}`);
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this schedule?")) return;
    const { error } = await (supabase as unknown as { from: (t: string) => { delete: () => { eq: (c: string, v: string) => Promise<{ error: { message: string } | null }> } } })
      .from("medicine_schedules")
      .delete()
      .eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
  };

  const sendNow = async (id: string) => {
    const { error } = await (supabase.rpc as unknown as (n: string, a: Record<string, unknown>) => Promise<{ error: { message: string } | null }>)("send_reminder_now", { _schedule_id: id });
    if (error) return toast.error(error.message);
    toast.success("Reminder sent");
  };

  if (loading) return <p className="text-sm text-muted-foreground py-4">Loading schedules...</p>;
  if (rows.length === 0) return <p className="text-sm text-muted-foreground py-4">No medicine schedules yet.</p>;

  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <div key={r.id} className="glass-card p-3">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Pill className="w-4 h-4 text-primary mt-1 shrink-0" />
              <div className="min-w-0">
                <p className="font-semibold text-sm text-foreground truncate">{r.medicine_name}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {[r.medicine_type, r.strength, r.dosage].filter(Boolean).join(" • ")}
                </p>
                {r.purpose && <p className="text-xs text-muted-foreground mt-0.5">Purpose: {r.purpose}</p>}
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {r.food_relation} • Qty {r.quantity} • {r.start_date}{r.end_date ? ` → ${r.end_date}` : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${r.status === "active" ? "bg-green-500/10 text-green-500" : r.status === "paused" ? "bg-amber-500/10 text-amber-500" : "bg-muted text-muted-foreground"}`}>
                {r.status}
              </span>
            </div>
          </div>
          {canManage && (
            <div className="flex gap-1 mt-2 flex-wrap">
              <button onClick={() => sendNow(r.id)} className="neumorphic-pill text-xs inline-flex items-center gap-1 bg-primary/10 text-primary">
                <Send className="w-3 h-3" /> Send now
              </button>
              {r.status === "active" ? (
                <button onClick={() => setStatus(r.id, "paused")} className="neumorphic-pill text-xs inline-flex items-center gap-1">
                  <Pause className="w-3 h-3" /> Pause
                </button>
              ) : (
                <button onClick={() => setStatus(r.id, "active")} className="neumorphic-pill text-xs inline-flex items-center gap-1">
                  <Play className="w-3 h-3" /> Resume
                </button>
              )}
              <button onClick={() => remove(r.id)} className="neumorphic-pill text-xs inline-flex items-center gap-1 text-red-500">
                <Trash2 className="w-3 h-3" /> Delete
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default MedicineScheduleTable;
