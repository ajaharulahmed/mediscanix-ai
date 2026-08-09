import { useCallback, useEffect, useState } from "react";
import { Loader2, ShieldCheck, ShieldAlert, KeyRound, History, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type Factor = { id: string; status: string; friendly_name?: string | null };
type AccessEntry = { id: string; admin_user_id: string; action: string; details: Record<string, unknown> | null; created_at: string };

export type MfaState = { loading: boolean; enrolled: boolean };

export function useAdminMfa() {
  const [state, setState] = useState<MfaState>({ loading: true, enrolled: false });
  const refresh = useCallback(async () => {
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) return setState({ loading: false, enrolled: false });
    const totp = (data?.totp ?? []) as Factor[];
    setState({ loading: false, enrolled: totp.some((f) => f.status === "verified") });
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return { ...state, refresh };
}

const AdminSecurityPanel = ({ onMfaChange }: { onMfaChange?: () => void }) => {
  const [factors, setFactors] = useState<Factor[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [qr, setQr] = useState<{ factorId: string; svg: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [admins, setAdmins] = useState<string[]>([]);
  const [adminNames, setAdminNames] = useState<Record<string, string>>({});
  const [access, setAccess] = useState<AccessEntry[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: mfa }, roles, logs] = await Promise.all([
      supabase.auth.mfa.listFactors(),
      supabase.from("user_roles").select("user_id, role").eq("role", "admin"),
      supabase.from("admin_audit_log").select("*").order("created_at", { ascending: false }).limit(200),
    ]);
    setFactors(((mfa?.totp ?? []) as Factor[]));
    const ids = ((roles.data as { user_id: string }[]) ?? []).map((r) => r.user_id);
    setAdmins(ids);
    setAccess(((logs.data as AccessEntry[]) ?? []).filter((l) => l.action.startsWith("admin_")));
    if (ids.length) {
      const { data: profs } = await supabase.from("profiles").select("user_id, full_name").in("user_id", ids);
      const map: Record<string, string> = {};
      ((profs as { user_id: string; full_name: string | null }[]) ?? []).forEach((p) => { map[p.user_id] = p.full_name || ""; });
      setAdminNames(map);
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const verifiedFactor = factors.find((f) => f.status === "verified");

  const startEnroll = async () => {
    setEnrolling(true);
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `admin-${Date.now()}` });
    setEnrolling(false);
    if (error) return toast.error(error.message);
    setQr({ factorId: data.id, svg: data.totp.qr_code, secret: data.totp.secret });
  };

  const verify = async () => {
    if (!qr || code.trim().length < 6) return toast.error("Enter the 6-digit code from your authenticator app");
    setVerifying(true);
    const challenge = await supabase.auth.mfa.challenge({ factorId: qr.factorId });
    if (challenge.error) { setVerifying(false); return toast.error(challenge.error.message); }
    const { error } = await supabase.auth.mfa.verify({
      factorId: qr.factorId,
      challengeId: challenge.data.id,
      code: code.trim(),
    });
    setVerifying(false);
    if (error) return toast.error(`Couldn't verify — ${error.message}`);
    toast.success("Two-factor authentication enabled");
    setQr(null); setCode("");
    await supabase.from("admin_audit_log").insert({
      admin_user_id: (await supabase.auth.getUser()).data.user?.id as string,
      action: "admin_2fa_enabled",
      details: {},
    });
    load();
    onMfaChange?.();
  };

  if (loading) {
    return <div className="py-10 text-center text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Loading security…</div>;
  }

  return (
    <div className="grid gap-4">
      <div className="glass-card p-5">
        <h3 className="font-semibold text-foreground flex items-center gap-2 mb-1">
          {verifiedFactor ? <ShieldCheck className="w-4 h-4 text-green-500" /> : <ShieldAlert className="w-4 h-4 text-amber-500" />}
          Two-factor authentication (required for admins)
        </h3>
        <p className="text-xs text-muted-foreground mb-4">
          {verifiedFactor
            ? "Your admin account is protected by an authenticator app. Sensitive admin sections are unlocked."
            : "Enable an authenticator app (TOTP) to unlock user management, blood records and audit data."}
        </p>

        {!verifiedFactor && !qr && (
          <button onClick={startEnroll} disabled={enrolling}
            className="neumorphic-pill text-sm inline-flex items-center gap-2 text-primary font-semibold disabled:opacity-60">
            {enrolling ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />} Enable 2FA
          </button>
        )}

        {qr && (
          <div className="grid sm:grid-cols-[auto,1fr] gap-4 items-start">
            <img src={qr.svg} alt="Authenticator QR code" className="w-40 h-40 rounded-xl bg-white p-2" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground mb-2">Scan the QR in your authenticator app, or enter this key manually:</p>
              <p className="text-xs font-mono break-all mb-3">{qr.secret}</p>
              <div className="flex gap-2">
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  placeholder="123456"
                  className="neumorphic-input flex-1 px-3 py-2 rounded-xl bg-background border border-border text-sm"
                />
                <button onClick={verify} disabled={verifying}
                  className="neumorphic-pill text-sm font-semibold text-primary inline-flex items-center gap-2 disabled:opacity-60">
                  {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />} Verify
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="glass-card p-5">
        <h3 className="font-semibold text-foreground flex items-center gap-2 mb-3">
          <Users className="w-4 h-4 text-primary" /> Roles (RBAC)
        </h3>
        <div className="grid gap-2">
          {admins.map((id) => (
            <div key={id} className="flex items-center justify-between p-3 rounded-xl border border-border text-sm">
              <span className="truncate">{adminNames[id] || `User ${id.slice(0, 8)}`}</span>
              <span className="text-xs font-semibold px-2 py-1 rounded-full bg-primary/10 text-primary">admin</span>
            </div>
          ))}
          {admins.length === 0 && <p className="text-sm text-muted-foreground">No admin roles found.</p>}
        </div>
        <p className="text-[11px] text-muted-foreground mt-3">
          Roles are stored server-side and enforced by database policies — they cannot be changed from the browser.
        </p>
      </div>

      <div className="glass-card p-5">
        <h3 className="font-semibold text-foreground flex items-center gap-2 mb-3">
          <History className="w-4 h-4 text-primary" /> Admin access log
        </h3>
        <div className="max-h-80 overflow-y-auto grid gap-2">
          {access.map((a) => (
            <div key={a.id} className="p-3 rounded-xl border border-border text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{a.action}</span>
                <span className="text-muted-foreground">{new Date(a.created_at).toLocaleString()}</span>
              </div>
              <p className="text-muted-foreground font-mono truncate">
                {adminNames[a.admin_user_id] || a.admin_user_id.slice(0, 8)}
              </p>
            </div>
          ))}
          {access.length === 0 && <p className="text-sm text-muted-foreground">No admin access events recorded yet.</p>}
        </div>
      </div>
    </div>
  );
};

export default AdminSecurityPanel;
