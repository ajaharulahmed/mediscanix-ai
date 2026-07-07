import { useState } from "react";
import { Phone, Ambulance, Stethoscope, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

// India national emergency numbers. Hardcoded per spec — never editable by users.
const NUMBERS = [
  { label: "108", desc: "Ambulance", icon: Ambulance, tone: "bg-red-500/10 text-red-500 border-red-500/30" },
  { label: "102", desc: "Medical Emergency", icon: Stethoscope, tone: "bg-amber-500/10 text-amber-500 border-amber-500/30" },
  { label: "112", desc: "National Emergency", icon: ShieldAlert, tone: "bg-primary/10 text-primary border-primary/30" },
] as const;

interface Props {
  compact?: boolean;
}

/**
 * Emergency quick-call buttons for 108 / 102 / 112.
 * Uses tel: intent so mobile devices dial directly. On desktop the button
 * copies the number instead. Every attempt is recorded to sos_events (best-effort)
 * so admins can monitor calls.
 */
const EmergencyCallButtons = ({ compact = false }: Props) => {
  const [pending, setPending] = useState<string | null>(null);

  const call = async (num: string, desc: string) => {
    setPending(num);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // Best-effort audit log — never blocks the call
        await (supabase.from("sos_events") as any).insert({
          user_id: user.id,
          trigger_type: "emergency_call",
          message: `Called ${num} (${desc})`,
          status: "initiated",
        }).then(() => {}, () => {});
      }
      const confirmed = window.confirm(`Call ${num} — ${desc}?`);
      if (!confirmed) return;
      // Try tel: intent (mobile)
      const link = document.createElement("a");
      link.href = `tel:${num}`;
      link.click();
      // Desktop fallback
      setTimeout(async () => {
        try { await navigator.clipboard.writeText(num); } catch {}
      }, 500);
      toast.success(`Dialing ${num}`);
    } finally {
      setPending(null);
    }
  };

  return (
    <div className={`glass-card ${compact ? "p-3" : "p-5"}`}>
      <div className="flex items-center gap-2 mb-3">
        <Phone className="w-4 h-4 text-red-500" />
        <h3 className="font-semibold text-foreground text-sm">Emergency Call</h3>
        <span className="text-[10px] text-muted-foreground uppercase tracking-wide ml-auto">One-tap dial</span>
      </div>
      <div className={`grid gap-2 ${compact ? "grid-cols-3" : "sm:grid-cols-3"}`}>
        {NUMBERS.map((n) => (
          <button
            key={n.label}
            onClick={() => call(n.label, n.desc)}
            disabled={pending === n.label}
            className={`rounded-xl border ${n.tone} p-3 text-left transition-transform active:scale-95 disabled:opacity-60`}
          >
            <div className="flex items-center gap-2 mb-1">
              <n.icon className="w-4 h-4" />
              <span className="text-lg font-bold font-mono">{n.label}</span>
            </div>
            <p className="text-[11px] opacity-80">{n.desc}</p>
          </button>
        ))}
      </div>
      <p className="text-[10px] text-muted-foreground mt-2 leading-snug">
        Confirm before dialing. Calls are logged for family safety monitoring.
      </p>
    </div>
  );
};

export default EmergencyCallButtons;
