import { Helmet } from "react-helmet-async";
import { useEffect, useState, useCallback } from "react";
import { Navigate, useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft, Pill, FileLock2, FileBarChart2, Send, Users2, Trash2, ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import V6Header from "@/components/V6Header";
import Footer from "@/components/Footer";
import FloatingSOS from "@/components/FloatingSOS";
import PermissionManager, { PermissionMap } from "@/components/PermissionManager";
import FamilyTimeline from "@/components/FamilyTimeline";
import { RELATIONSHIPS } from "@/components/ConnectFamilyPanel";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type Connection = {
  id: string;
  admin_id: string;
  member_id: string;
  status: string;
  relationship: string | null;
  permissions: PermissionMap | null;
  created_at: string;
};
type ProfileLite = {
  user_id: string;
  full_name: string | null;
  family_id: string | null;
  avatar_url: string | null;
  blood_group: string | null;
};

const FamilyMemberProfile = () => {
  const { connectionId } = useParams<{ connectionId: string }>();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [conn, setConn] = useState<Connection | null>(null);
  const [other, setOther] = useState<ProfileLite | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user || !connectionId) return;
    const { data } = await (supabase.from("family_connections" as never) as any)
      .select("id, admin_id, member_id, status, relationship, permissions, created_at")
      .eq("id", connectionId)
      .maybeSingle();
    const row = data as Connection | null;
    if (!row) { setNotFound(true); return; }
    setConn(row);
    const otherId = row.admin_id === user.id ? row.member_id : row.admin_id;
    const { data: prof } = await supabase
      .from("profiles")
      .select("user_id, full_name, family_id, avatar_url, blood_group")
      .eq("user_id", otherId)
      .maybeSingle();
    setOther((prof as ProfileLite) ?? null);
  }, [user, connectionId]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!connectionId) return;
    const ch = supabase
      .channel("member-profile-" + connectionId)
      .on("postgres_changes", { event: "*", schema: "public", table: "family_connections" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [connectionId, load]);

  const changeRelationship = async (value: string) => {
    if (!conn) return;
    const { error } = await (supabase.rpc as any)("set_connection_relationship", {
      _connection_id: conn.id,
      _relationship: value,
    });
    if (error) return toast.error(error.message);
    toast.success("Relationship updated");
    load();
  };

  const removeConnection = async () => {
    if (!conn) return;
    if (confirmText.trim().toUpperCase() !== "REMOVE") {
      toast.error('Type REMOVE to confirm');
      return;
    }
    setBusy(true);
    const { error } = await (supabase.rpc as any)("remove_family_connection", {
      _connection_id: conn.id,
      _reason: reason.trim() || null,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Connection removed");
    navigate("/family-connection", { replace: true });
  };

  if (!loading && !user) return <Navigate to="/" replace />;
  if (!user) return null;

  const iAmMember = conn ? conn.member_id === user.id : false;

  return (
    <div className="min-h-screen v6-bg">
      <Helmet>
        <title>{other?.full_name ? `${other.full_name} | Family` : "Family Member"} | MediScanix AI</title>
        <meta name="description" content="View a connected family member's shared health access, permissions and activity timeline." />
      </Helmet>
      <V6Header onMenuToggle={() => {}} user={user} onAuthClick={() => {}} />

      <main className="container mx-auto px-4 py-8 pb-32 max-w-3xl">
        <Link to="/family-connection" className="neumorphic-pill inline-flex items-center gap-2 text-xs text-muted-foreground mb-5">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Family
        </Link>

        {notFound ? (
          <div className="glass-card p-6 text-center">
            <ShieldAlert className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">This connection no longer exists or you don't have access to it.</p>
          </div>
        ) : !conn ? (
          <div className="glass-card p-6 animate-pulse h-40" />
        ) : (
          <div className="grid gap-4">
            <div className="glass-card p-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-primary/15 text-primary text-xl font-bold flex items-center justify-center overflow-hidden">
                  {other?.avatar_url
                    ? <img src={other.avatar_url} alt="" className="w-full h-full object-cover" />
                    : (other?.full_name || "?")[0]?.toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h1 className="text-2xl font-bold v6-gradient-text truncate">{other?.full_name || "Family member"}</h1>
                  <p className="text-xs font-mono text-muted-foreground">{other?.family_id}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full ${
                      conn.status === "accepted" ? "bg-primary/10 text-primary"
                      : conn.status === "pending" ? "bg-amber-500/10 text-amber-600"
                      : "bg-muted text-muted-foreground"}`}>
                      {conn.status}
                    </span>
                    {other?.blood_group && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                        {other.blood_group}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <label className="text-xs text-muted-foreground block mt-5">
                Relationship
                <select
                  value={conn.relationship ?? "Other"}
                  onChange={(e) => changeRelationship(e.target.value)}
                  className="neumorphic-pill w-full mt-1 bg-transparent px-3 py-2 text-sm text-foreground"
                >
                  {RELATIONSHIPS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </label>

              <p className="text-[11px] text-muted-foreground mt-3">
                Connected since {new Date(conn.created_at).toLocaleDateString()}
              </p>
            </div>

            <div className="glass-card p-5">
              <h2 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                <Users2 className="w-4 h-4 text-primary" /> Shared access
              </h2>
              <div className="grid sm:grid-cols-2 gap-2">
                <Link to="/medicines" className="neumorphic-pill inline-flex items-center gap-2 text-sm text-primary justify-center">
                  <Pill className="w-4 h-4" /> Shared medicines
                </Link>
                <Link to="/vault" className="neumorphic-pill inline-flex items-center gap-2 text-sm text-primary justify-center">
                  <FileLock2 className="w-4 h-4" /> Health Vault
                </Link>
                <Link to="/dashboard" className="neumorphic-pill inline-flex items-center gap-2 text-sm text-primary justify-center">
                  <FileBarChart2 className="w-4 h-4" /> Health reports
                </Link>
                <Link to="/family-connection" className="neumorphic-pill inline-flex items-center gap-2 text-sm text-primary justify-center">
                  <Send className="w-4 h-4" /> Send reminder
                </Link>
              </div>
            </div>

            <PermissionManager
              connectionId={conn.id}
              permissions={conn.permissions ?? {}}
              canEdit={iAmMember && conn.status === "accepted"}
              onChanged={load}
            />

            <FamilyTimeline connectionId={conn.id} limit={20} />

            <div className="glass-card p-5 border border-destructive/30">
              <h2 className="font-semibold text-destructive mb-1 flex items-center gap-2">
                <Trash2 className="w-4 h-4" /> Remove connection
              </h2>
              <p className="text-xs text-muted-foreground mb-3">
                All shared access is revoked immediately for both sides. This action is logged.
              </p>
              {!removeOpen ? (
                <button onClick={() => setRemoveOpen(true)} className="neumorphic-pill text-sm text-destructive">
                  Remove connection
                </button>
              ) : (
                <div className="grid gap-2">
                  <input
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    maxLength={200}
                    placeholder="Reason (optional)"
                    className="neu-input"
                  />
                  <input
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder='Type REMOVE to confirm'
                    className="neu-input font-mono"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={removeConnection}
                      disabled={busy}
                      className="neumorphic-pill flex-1 text-sm text-destructive disabled:opacity-50"
                    >
                      {busy ? "Removing…" : "Confirm removal"}
                    </button>
                    <button
                      onClick={() => { setRemoveOpen(false); setConfirmText(""); setReason(""); }}
                      className="neumorphic-pill flex-1 text-sm text-muted-foreground"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground italic mt-6 text-center">
          This is AI-generated guidance. Always consult your doctor for medical advice.
        </p>
      </main>

      <Footer />
      <FloatingSOS />
    </div>
  );
};

export default FamilyMemberProfile;
