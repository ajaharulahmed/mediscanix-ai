import { Helmet } from "react-helmet-async";
import { Navigate, Link, useSearchParams } from "react-router-dom";
import { useEffect, useState, useCallback, useMemo } from "react";
import {
  Users2, ShieldCheck, Bell, FileLock2, CreditCard, Send, Clock,
  CheckCircle2, XCircle, Crown, RefreshCw, ExternalLink, UserPlus, ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import V6Header from "@/components/V6Header";
import Footer from "@/components/Footer";
import FloatingSOS from "@/components/FloatingSOS";
import FamilyIdCard from "@/components/FamilyIdCard";
import ConnectFamilyPanel, { FREE_PLAN_LIMIT } from "@/components/ConnectFamilyPanel";
import PremiumUpgradeModal from "@/components/PremiumUpgradeModal";
import PermissionManager, { PermissionMap } from "@/components/PermissionManager";
import FamilyTimeline from "@/components/FamilyTimeline";
import FamilyRequestActions from "@/components/FamilyRequestActions";

import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { supabase } from "@/integrations/supabase/client";
import EmergencyCallButtons from "@/components/EmergencyCallButtons";

type Connection = {
  id: string;
  admin_id: string;
  member_id: string;
  status: "pending" | "accepted" | "rejected" | "declined" | "blocked" | "removed";
  relationship: string | null;
  permissions: PermissionMap;
  created_at: string;
};
type ProfileLite = {
  user_id: string;
  full_name: string | null;
  family_id: string | null;
  avatar_url: string | null;
};
type HistoryRow = {
  id: string;
  sender_id: string;
  recipient_id: string;
  medicine_name: string | null;
  message: string | null;
  delivery_status: string;
  scheduled_for: string | null;
  created_at: string;
};
type PaymentRow = {
  id: string;
  user_id: string;
  amount: number;
  currency: string;
  txn_id: string;
  status: string;
  notes: string | null;
  created_at: string;
};

type Tab = "dashboard" | "members" | "permissions" | "reminders" | "vault" | "payments";

const TABS: { key: Tab; label: string; icon: any }[] = [
  { key: "dashboard", label: "Dashboard", icon: Users2 },
  { key: "members", label: "Members", icon: Users2 },
  { key: "permissions", label: "Permissions", icon: ShieldCheck },
  { key: "reminders", label: "Reminders", icon: Bell },
  { key: "vault", label: "Vault Sharing", icon: FileLock2 },
  { key: "payments", label: "Payments", icon: CreditCard },
];

const FamilyConnection = () => {
  const { user, loading } = useAuth();
  const isAdmin = useAdmin(user?.id);
  const [searchParams] = useSearchParams();
  const prefillId = searchParams.get("add");
  const [tab, setTab] = useState<Tab>("dashboard");
  const [connections, setConnections] = useState<Connection[]>([]);
  const [profiles, setProfiles] = useState<Record<string, ProfileLite>>({});
  const [plan, setPlan] = useState<string>("free");
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [myPayments, setMyPayments] = useState<PaymentRow[]>([]);
  const [pendingPayments, setPendingPayments] = useState<PaymentRow[]>([]);
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [sendTo, setSendTo] = useState<string>("");
  const [sendMed, setSendMed] = useState<string>("");
  const [sendMsg, setSendMsg] = useState<string>("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const [{ data: out }, { data: inc }, { data: me }, { data: hist }, { data: pays }] = await Promise.all([
      (supabase.from("family_connections" as never) as any)
        .select("id, admin_id, member_id, status, relationship, permissions, created_at")
        .eq("admin_id", user.id),
      (supabase.from("family_connections" as never) as any)
        .select("id, admin_id, member_id, status, relationship, permissions, created_at")
        .eq("member_id", user.id),
      supabase.from("profiles").select("plan").eq("user_id", user.id).maybeSingle(),
      (supabase.from("reminder_history" as never) as any)
        .select("*").or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
        .order("created_at", { ascending: false }).limit(100),
      (supabase.from("payment_requests" as never) as any)
        .select("id, user_id, amount, currency, txn_id, status, notes, created_at")
        .eq("user_id", user.id).order("created_at", { ascending: false }),
    ]);
    const all = [...((out as Connection[]) ?? []), ...((inc as Connection[]) ?? [])];
    setConnections(all);
    setPlan(((me as { plan: string } | null)?.plan) ?? "free");
    setHistory((hist as HistoryRow[]) ?? []);
    setMyPayments((pays as PaymentRow[]) ?? []);

    const ids = Array.from(new Set(all.flatMap((c) => [c.admin_id, c.member_id])));
    if (ids.length) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("user_id, full_name, family_id, avatar_url")
        .in("user_id", ids);
      const map: Record<string, ProfileLite> = {};
      ((profs as ProfileLite[]) ?? []).forEach((p) => { map[p.user_id] = p; });
      setProfiles(map);
    }
  }, [user]);

  const loadAdminPayments = useCallback(async () => {
    if (!isAdmin) return;
    const { data } = await (supabase.from("payment_requests" as never) as any)
      .select("id, user_id, amount, currency, txn_id, status, notes, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    const rows = (data as PaymentRow[]) ?? [];
    setPendingPayments(rows);
    const ids = Array.from(new Set(rows.map((r) => r.user_id)));
    if (ids.length) {
      const { data: profs } = await supabase
        .from("profiles").select("user_id, full_name, family_id, avatar_url").in("user_id", ids);
      const map: Record<string, ProfileLite> = { ...profiles };
      ((profs as ProfileLite[]) ?? []).forEach((p) => { map[p.user_id] = p; });
      setProfiles(map);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadAdminPayments(); }, [loadAdminPayments]);

  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel("fc-" + user.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "family_connections" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "reminder_history" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "payment_requests" }, () => { load(); loadAdminPayments(); })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, load, loadAdminPayments]);

  const acceptedIAdmin = useMemo(
    () => connections.filter((c) => c.admin_id === user?.id && c.status === "accepted"),
    [connections, user]
  );
  const acceptedIMember = useMemo(
    () => connections.filter((c) => c.member_id === user?.id && c.status === "accepted"),
    [connections, user]
  );
  const incomingPending = useMemo(
    () => connections.filter((c) => c.member_id === user?.id && c.status === "pending"),
    [connections, user]
  );
  const outgoingPending = useMemo(
    () => connections.filter((c) => c.admin_id === user?.id && c.status === "pending"),
    [connections, user]
  );
  const allConnectionIds = useMemo(() => connections.map((c) => c.id), [connections]);

  const setPermission = async (id: string, key: string, value: boolean) => {
    const { error } = await (supabase.rpc as any)("set_connection_permission", {
      _connection_id: id, _key: key, _enabled: value,
    });
    if (error) return toast.error(error.message);
    toast.success("Permission updated");
    load();
  };

  const sendReminder = async () => {
    if (!sendTo || !sendMsg.trim()) { toast.error("Choose recipient and enter a message"); return; }
    setSending(true);
    const { error } = await (supabase.rpc as any)("send_manual_reminder", {
      _recipient: sendTo, _medicine_name: sendMed || null, _message: sendMsg, _scheduled_for: null,
    });
    setSending(false);
    if (error) return toast.error(error.message);
    toast.success("Reminder sent");
    setSendMsg(""); setSendMed("");
  };

  const reviewPayment = async (id: string, approve: boolean) => {
    const notes = approve ? null : window.prompt("Optional rejection reason") || null;
    const { error } = await (supabase.rpc as any)("review_payment_request", {
      _request_id: id, _approve: approve, _notes: notes,
    });
    if (error) return toast.error(error.message);
    toast.success(approve ? "Approved and premium activated" : "Rejected");
    loadAdminPayments();
  };

  if (!loading && !user) return <Navigate to="/" replace />;
  if (!user) return null;

  const remindableRecipients = [
    ...acceptedIAdmin.map((c) => c.member_id),
    // caregiver-owner relations show through acceptedIMember only for the owner side; skip here
  ];

  return (
    <div className="min-h-screen v6-bg">
      <Helmet>
        <title>Family Connection | MediScanix AI</title>
        <meta name="description" content="Manage your family circle: Family ID, QR, members, caregivers, reminders, vault sharing and premium plan." />
      </Helmet>
      <V6Header onMenuToggle={() => {}} user={user} onAuthClick={() => {}} />

      <main className="container mx-auto px-4 py-8 pb-32 max-w-5xl">
        <div className="mb-6 flex items-center gap-3">
          <span className="text-3xl leading-none">👨‍👩‍👧‍👦</span>
          <div>
            <h1 className="text-3xl font-bold v6-gradient-text">Family Connection</h1>
            <p className="text-sm text-muted-foreground">
              Your family circle, permissions, reminders and vault sharing — all in one place.
            </p>
          </div>
          <span className={`ml-auto text-xs font-semibold px-3 py-1 rounded-full ${plan === "premium" ? "bg-amber-500/15 text-amber-600" : "bg-muted text-muted-foreground"}`}>
            {plan === "premium" ? "Premium" : "Free plan"}
          </span>
        </div>
        <EmergencyCallButtons />


        <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`neumorphic-pill inline-flex items-center gap-2 text-sm whitespace-nowrap ${tab === t.key ? "text-primary font-semibold" : "text-muted-foreground"}`}>
              <t.icon className="w-4 h-4" /> {t.label}
            </button>
          ))}
        </div>

        {tab === "dashboard" && (
          <div className="grid lg:grid-cols-2 gap-4">
            <FamilyIdCard userId={user.id} />
            <ConnectFamilyPanel
              userId={user.id}
              onConnected={load}
              onPremiumRequired={() => setPremiumOpen(true)}
              initialFamilyId={prefillId}
            />

            <div className="glass-card p-5 lg:col-span-2">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold flex items-center gap-2 text-foreground">
                  <Users2 className="w-4 h-4 text-primary" /> Connected members
                </h2>
                <span className="text-[11px] text-muted-foreground">
                  {acceptedIAdmin.length + acceptedIMember.length}
                  {plan === "premium" ? " connected" : ` / ${FREE_PLAN_LIMIT} on free plan`}
                </span>
              </div>
              {acceptedIAdmin.length + acceptedIMember.length === 0 ? (
                <div className="text-center py-6">
                  <p className="text-sm text-muted-foreground mb-3">No accepted connections yet.</p>
                  <p className="text-xs text-muted-foreground">
                    Share your Family ID or add someone with theirs to get started.
                  </p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[...acceptedIAdmin, ...acceptedIMember].map((c) => {
                    const other = c.admin_id === user.id ? profiles[c.member_id] : profiles[c.admin_id];
                    return (
                      <Link
                        key={c.id}
                        to={`/family-connection/member/${c.id}`}
                        className="p-3 rounded-xl border border-border bg-background hover:border-primary/40 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-9 h-9 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center overflow-hidden">
                            {other?.avatar_url ? <img src={other.avatar_url} alt="" className="w-full h-full object-cover" /> : (other?.full_name || "?")[0]?.toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold truncate">{other?.full_name || "Member"}</p>
                            <p className="text-[11px] font-mono text-muted-foreground truncate">{other?.family_id}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-[10px] uppercase tracking-wide text-primary">
                            {c.relationship || "Other"}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {c.admin_id === user.id ? "You are admin" : "They are admin"}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="glass-card p-5 lg:col-span-2">
              <h2 className="font-semibold mb-3 flex items-center gap-2 text-foreground">
                <UserPlus className="w-4 h-4 text-primary" /> Pending requests
              </h2>
              {incomingPending.length + outgoingPending.length === 0 ? (
                <p className="text-sm text-muted-foreground">No pending requests.</p>
              ) : (
                <div className="grid gap-2">
                  {incomingPending.map((c) => {
                    const p = profiles[c.admin_id];
                    return (
                      <div
                        key={c.id}
                        className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{p?.full_name || "Member"} wants to connect</p>
                            <p className="text-[11px] font-mono text-muted-foreground">
                              {p?.family_id} • {c.relationship || "Other"} • {new Date(c.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <Link to={`/family-connection/requests/${c.id}`} className="neumorphic-pill text-xs text-primary shrink-0">
                            Details
                          </Link>
                        </div>
                        <div className="mt-3">
                          <FamilyRequestActions
                            connectionId={c.id}
                            name={p?.full_name || undefined}
                            size="sm"
                            onDone={(status) => {
                              setConnections((prev) =>
                                prev.map((x) => (x.id === c.id ? { ...x, status } : x))
                              );
                              load();
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}

                  {outgoingPending.map((c) => {
                    const p = profiles[c.member_id];
                    return (
                      <div key={c.id} className="flex items-center justify-between p-3 rounded-xl border border-border">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">Sent to {p?.full_name || "Member"}</p>
                          <p className="text-[11px] font-mono text-muted-foreground">
                            {p?.family_id} • {c.relationship || "Other"}
                          </p>
                        </div>
                        <span className="text-xs text-amber-600 shrink-0">Awaiting reply</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-2">
              <FamilyTimeline connectionIds={allConnectionIds} limit={20} />
            </div>
          </div>
        )}

        {tab === "members" && (
          <div className="glass-card p-5">
            <h2 className="font-semibold mb-3 text-foreground">All family connections</h2>
            <div className="grid gap-2">
              {connections.map((c) => {
                const other = c.admin_id === user.id ? profiles[c.member_id] : profiles[c.admin_id];
                const isIncomingPending = c.status === "pending" && c.member_id === user.id;
                return (
                  <Link
                    key={c.id}
                    to={isIncomingPending ? `/family-connection/requests/${c.id}` : `/family-connection/member/${c.id}`}
                    className="flex items-center justify-between p-3 rounded-xl border border-border hover:border-primary/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center">
                        {(other?.full_name || "?")[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{other?.full_name || "Member"}</p>
                        <p className="text-[11px] font-mono text-muted-foreground truncate">
                          {other?.family_id} • {c.relationship || "Other"}
                        </p>
                      </div>
                    </div>
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${c.status === "accepted" ? "bg-primary/10 text-primary" : c.status === "pending" ? "bg-amber-500/10 text-amber-600" : "bg-muted text-muted-foreground"}`}>
                      {isIncomingPending ? "pending — review" : c.status}
                    </span>
                  </Link>

                );
              })}
              {connections.length === 0 && <p className="text-sm text-muted-foreground">No connections yet.</p>}
            </div>
          </div>
        )}

        {tab === "permissions" && (
          <div className="grid gap-4">
            <div className="glass-card p-5">
              <h2 className="font-semibold mb-1 text-foreground">Who can access my health data</h2>
              <p className="text-xs text-muted-foreground">
                You are the owner of your own data. For each family member connected to you, choose exactly what
                they may see or do. Changes save instantly, sync in real time, and are recorded in your timeline.
              </p>
            </div>
            {acceptedIMember.length === 0 ? (
              <div className="glass-card p-5">
                <p className="text-sm text-muted-foreground">
                  Nobody is connected to your health data yet.
                </p>
              </div>
            ) : (
              acceptedIMember.map((c) => {
                const p = profiles[c.admin_id];
                return (
                  <div key={c.id} className="grid gap-2">
                    <div className="flex items-center gap-3 px-1">
                      <div className="w-8 h-8 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center text-xs">
                        {(p?.full_name || "?")[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{p?.full_name || "Member"}</p>
                        <p className="text-[10px] font-mono text-muted-foreground">
                          {p?.family_id} • {c.relationship || "Other"}
                        </p>
                      </div>
                    </div>
                    <PermissionManager
                      connectionId={c.id}
                      permissions={c.permissions ?? {}}
                      canEdit
                      onChanged={load}
                    />
                  </div>
                );
              })
            )}

            {acceptedIAdmin.length > 0 && (
              <div className="glass-card p-5">
                <h3 className="font-semibold text-sm mb-2 text-foreground">Access granted to you</h3>
                <div className="grid gap-2">
                  {acceptedIAdmin.map((c) => {
                    const p = profiles[c.member_id];
                    const granted = Object.entries(c.permissions ?? {})
                      .filter(([, v]) => v)
                      .map(([k]) => k.replace(/_/g, " "));
                    return (
                      <div key={c.id} className="p-3 rounded-xl border border-border">
                        <p className="text-sm font-medium">{p?.full_name || "Member"}</p>
                        <p className="text-xs text-muted-foreground">
                          {granted.length ? granted.join(", ") : "No permissions granted yet"}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "reminders" && (
          <div className="grid gap-4">
            <div className="glass-card p-5">
              <h2 className="font-semibold mb-3 flex items-center gap-2 text-foreground">
                <Send className="w-4 h-4 text-primary" /> Send reminder now
              </h2>
              {remindableRecipients.length === 0 ? (
                <p className="text-sm text-muted-foreground">You have no members you can remind yet.</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="text-xs">
                    Recipient
                    <select value={sendTo} onChange={(e) => setSendTo(e.target.value)}
                      className="neumorphic-pill w-full mt-1 bg-transparent px-3 py-2 text-sm">
                      <option value="">Select member</option>
                      {remindableRecipients.map((id) => (
                        <option key={id} value={id}>{profiles[id]?.full_name || id.slice(0, 8)}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs">
                    Medicine (optional)
                    <input value={sendMed} onChange={(e) => setSendMed(e.target.value)} maxLength={80}
                      className="neumorphic-pill w-full mt-1 bg-transparent px-3 py-2 text-sm" placeholder="e.g. Metformin 500mg" />
                  </label>
                  <label className="text-xs sm:col-span-2">
                    Message
                    <textarea value={sendMsg} onChange={(e) => setSendMsg(e.target.value)} maxLength={500} rows={3}
                      className="neumorphic-pill w-full mt-1 bg-transparent px-3 py-2 text-sm" placeholder="Time to take your medicine…" />
                    <span className="text-[10px] text-muted-foreground">{sendMsg.length}/500</span>
                  </label>
                  <div className="sm:col-span-2 flex justify-end">
                    <button onClick={sendReminder} disabled={sending}
                      className="capsule-btn-primary capsule-btn px-5 py-2 text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50">
                      <Send className="w-4 h-4" /> {sending ? "Sending…" : "Send now"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="glass-card p-5">
              <h2 className="font-semibold mb-3 flex items-center gap-2 text-foreground">
                <Clock className="w-4 h-4 text-primary" /> Reminder history
              </h2>
              {history.length === 0 ? (
                <p className="text-sm text-muted-foreground">No reminders yet.</p>
              ) : (
                <div className="space-y-2">
                  {history.map((h) => {
                    const outgoing = h.sender_id === user.id;
                    const other = outgoing ? profiles[h.recipient_id] : profiles[h.sender_id];
                    return (
                      <div key={h.id} className="p-3 rounded-xl border border-border bg-background">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <p className="text-sm font-medium">
                            {outgoing ? "To" : "From"}: {other?.full_name || "Member"}
                            {h.medicine_name ? <span className="text-primary"> • {h.medicine_name}</span> : null}
                          </p>
                          <span className="text-[10px] text-muted-foreground">{new Date(h.created_at).toLocaleString()}</span>
                        </div>
                        {h.message && <p className="text-xs text-muted-foreground">{h.message}</p>}
                        <p className="text-[10px] mt-1 uppercase tracking-wide text-primary">Status: {h.delivery_status}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "vault" && (
          <div className="glass-card p-5">
            <h2 className="font-semibold mb-3 flex items-center gap-2 text-foreground">
              <FileLock2 className="w-4 h-4 text-primary" /> Health Vault sharing
            </h2>
            <p className="text-xs text-muted-foreground mb-4">
              Decide who may open your Health Vault. When enabled, that member can view your shared
              documents through short-lived signed URLs.
            </p>
            {acceptedIMember.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nobody is connected to your vault yet.</p>
            ) : (
              <div className="grid gap-2">
                {acceptedIMember.map((c) => {
                  const p = profiles[c.admin_id];
                  const enabled = !!c.permissions?.view_vault;
                  return (
                    <label key={c.id} className="flex items-center justify-between p-3 rounded-xl border border-border">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center text-xs">
                          {(p?.full_name || "?")[0]?.toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{p?.full_name || "Member"}</p>
                          <p className="text-[10px] font-mono text-muted-foreground">{p?.family_id}</p>
                        </div>
                      </div>
                      <input type="checkbox" checked={enabled}
                        onChange={(e) => setPermission(c.id, "view_vault", e.target.checked)}
                        className="w-5 h-5 accent-primary" />
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === "payments" && (
          <div className="grid gap-4">
            <div className="glass-card p-5">
              <h2 className="font-semibold mb-3 flex items-center gap-2 text-foreground">
                <CreditCard className="w-4 h-4 text-primary" /> My payment requests
              </h2>
              {plan !== "premium" && (
                <button onClick={() => setPremiumOpen(true)}
                  className="capsule-btn-primary capsule-btn px-4 py-2 text-sm font-semibold inline-flex items-center gap-2 mb-3">
                  <Crown className="w-4 h-4" /> Upgrade to Premium (₹46)
                </button>
              )}
              {myPayments.length === 0 ? (
                <p className="text-sm text-muted-foreground">No payment history.</p>
              ) : (
                <div className="grid gap-2">
                  {myPayments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between p-3 rounded-xl border border-border">
                      <div>
                        <p className="text-sm font-medium">{p.currency} {p.amount} — <span className="font-mono">{p.txn_id}</span></p>
                        <p className="text-[10px] text-muted-foreground">{new Date(p.created_at).toLocaleString()}</p>
                        {p.notes && <p className="text-[11px] text-muted-foreground italic">{p.notes}</p>}
                      </div>
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${p.status === "approved" ? "bg-emerald-500/10 text-emerald-600" : p.status === "rejected" ? "bg-destructive/10 text-destructive" : "bg-amber-500/10 text-amber-600"}`}>
                        {p.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {isAdmin && (
              <div className="glass-card p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-semibold flex items-center gap-2 text-foreground">
                    <ShieldCheck className="w-4 h-4 text-primary" /> Admin approval queue
                  </h2>
                  <button onClick={loadAdminPayments} className="neumorphic-pill text-xs inline-flex items-center gap-1">
                    <RefreshCw className="w-3 h-3" /> Refresh
                  </button>
                </div>
                {pendingPayments.filter((p) => p.status === "pending").length === 0 ? (
                  <p className="text-sm text-muted-foreground">No pending payments.</p>
                ) : (
                  <div className="grid gap-2">
                    {pendingPayments.filter((p) => p.status === "pending").map((p) => {
                      const prof = profiles[p.user_id];
                      return (
                        <div key={p.id} className="p-3 rounded-xl border border-border">
                          <div className="flex items-center justify-between mb-2">
                            <div>
                              <p className="text-sm font-semibold">{prof?.full_name || "User"} <span className="text-[10px] font-mono text-muted-foreground">{prof?.family_id}</span></p>
                              <p className="text-xs text-muted-foreground">{p.currency} {p.amount} • Txn: <span className="font-mono">{p.txn_id}</span></p>
                              <p className="text-[10px] text-muted-foreground">{new Date(p.created_at).toLocaleString()}</p>
                            </div>
                            <a href={`https://www.google.com/search?q=UPI+transaction+${encodeURIComponent(p.txn_id)}`} target="_blank" rel="noreferrer"
                              className="neumorphic-pill text-xs inline-flex items-center gap-1">
                              <ExternalLink className="w-3 h-3" /> Verify
                            </a>
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => reviewPayment(p.id, true)}
                              className="capsule-btn-primary capsule-btn flex-1 py-2 text-sm inline-flex items-center justify-center gap-2">
                              <CheckCircle2 className="w-4 h-4" /> Approve
                            </button>
                            <button onClick={() => reviewPayment(p.id, false)}
                              className="neumorphic-pill flex-1 text-sm text-destructive inline-flex items-center justify-center gap-2">
                              <XCircle className="w-4 h-4" /> Reject
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {pendingPayments.filter((p) => p.status !== "pending").length > 0 && (
                  <>
                    <h3 className="text-xs uppercase tracking-wide text-muted-foreground mt-4 mb-2">Recent decisions</h3>
                    <div className="grid gap-1">
                      {pendingPayments.filter((p) => p.status !== "pending").slice(0, 10).map((p) => (
                        <div key={p.id} className="flex items-center justify-between text-xs p-2 rounded-lg border border-border">
                          <span className="font-mono">{p.txn_id}</span>
                          <span className={p.status === "approved" ? "text-emerald-600" : "text-destructive"}>{p.status}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        <p className="text-xs text-muted-foreground italic mt-6 text-center">
          This is AI-generated guidance. Always consult your doctor for medical advice.
        </p>
      </main>

      <PremiumUpgradeModal userId={user.id} open={premiumOpen} onClose={() => setPremiumOpen(false)} />
      <Footer />
      <FloatingSOS />
    </div>
  );
};

export default FamilyConnection;
