import { Helmet } from "react-helmet-async";
import { Navigate } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import { Users, Inbox, Check, X, Crown, Trash2 } from "lucide-react";
import { toast } from "sonner";
import V6Header from "@/components/V6Header";
import Footer from "@/components/Footer";
import FloatingSOS from "@/components/FloatingSOS";
import FamilyIdCard from "@/components/FamilyIdCard";
import ConnectFamilyPanel from "@/components/ConnectFamilyPanel";
import PremiumUpgradeModal from "@/components/PremiumUpgradeModal";
import EmergencyCallButtons from "@/components/EmergencyCallButtons";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type Connection = {
  id: string;
  admin_id: string;
  member_id: string;
  status: "pending" | "accepted" | "rejected" | "blocked";
  created_at: string;
};

type ProfileLite = {
  user_id: string;
  full_name: string | null;
  family_id: string | null;
  avatar_url: string | null;
};

const Family = () => {
  const { user, loading } = useAuth();
  const [outgoing, setOutgoing] = useState<Connection[]>([]);
  const [incoming, setIncoming] = useState<Connection[]>([]);
  const [profiles, setProfiles] = useState<Record<string, ProfileLite>>({});
  const [plan, setPlan] = useState<string>("free");
  const [premiumOpen, setPremiumOpen] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const [{ data: out }, { data: inc }, { data: me }] = await Promise.all([
      (supabase.from("family_connections" as never) as any)
        .select("id, admin_id, member_id, status, created_at")
        .eq("admin_id", user.id),
      (supabase.from("family_connections" as never) as any)
        .select("id, admin_id, member_id, status, created_at")
        .eq("member_id", user.id),
      supabase.from("profiles").select("plan").eq("user_id", user.id).maybeSingle(),
    ]);
    const outArr = (out as Connection[]) ?? [];
    const incArr = (inc as Connection[]) ?? [];
    setOutgoing(outArr);
    setIncoming(incArr);
    setPlan(((me as { plan: string } | null)?.plan) ?? "free");

    const ids = Array.from(
      new Set([...outArr.map((c) => c.member_id), ...incArr.map((c) => c.admin_id)])
    );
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

  useEffect(() => { load(); }, [load]);

  // Realtime sync
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("family-conn-" + user.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "family_connections" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, load]);

  const respond = async (id: string, status: "accepted" | "rejected") => {
    const { error } = await (supabase.from("family_connections" as never) as any)
      .update({ status })
      .eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(status === "accepted" ? "Connection accepted" : "Request rejected");
    load();
  };

  const remove = async (id: string) => {
    const { error } = await (supabase.from("family_connections" as never) as any)
      .delete()
      .eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Removed");
    load();
  };

  if (!loading && !user) return <Navigate to="/" replace />;
  if (!user) return null;

  const acceptedOutgoing = outgoing.filter((c) => c.status === "accepted");
  const pendingOutgoing = outgoing.filter((c) => c.status === "pending");
  const pendingIncoming = incoming.filter((c) => c.status === "pending");
  const acceptedIncoming = incoming.filter((c) => c.status === "accepted");
  const totalActive = acceptedOutgoing.length + pendingOutgoing.length;
  const capReached = plan !== "premium" && totalActive >= 2;

  return (
    <div className="min-h-screen v6-bg">
      <Helmet>
        <title>Family | MediScanix AI v0.6.0</title>
        <meta name="description" content="Connect with family via unique Family ID and QR code. Share medicines, reminders and health updates." />
      </Helmet>
      <V6Header onMenuToggle={() => {}} user={user} onAuthClick={() => {}} />

      <main className="container mx-auto px-4 py-8 pb-32 max-w-5xl">
        <div className="mb-8 flex items-center gap-3">
          <Users className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold v6-gradient-text">Family</h1>
            <p className="text-muted-foreground text-sm">Care for your loved ones together</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-4 mb-6">
          <FamilyIdCard userId={user.id} />
          <ConnectFamilyPanel
            userId={user.id}
            onConnected={load}
            onPremiumRequired={() => setPremiumOpen(true)}
          />
        </div>

        <div className="mb-6">
          <EmergencyCallButtons />
        </div>



        {capReached && (
          <div className="glass-card p-4 mb-6 border border-amber-500/30 bg-amber-500/5 flex items-center gap-3">
            <Crown className="w-5 h-5 text-amber-500 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-foreground text-sm">Free plan limit reached</p>
              <p className="text-xs text-muted-foreground">
                You've used your 2 free family slots. Existing connections remain active. Upgrade for unlimited connections.
              </p>
            </div>
            <button onClick={() => setPremiumOpen(true)} className="capsule-btn-primary capsule-btn px-4 py-2 text-sm font-semibold">
              Upgrade
            </button>
          </div>
        )}

        {pendingIncoming.length > 0 && (
          <>
            <h2 className="text-lg font-bold mb-3 text-foreground flex items-center gap-2">
              <Inbox className="w-5 h-5 text-primary" />
              Incoming requests ({pendingIncoming.length})
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 mb-6">
              {pendingIncoming.map((c) => {
                const p = profiles[c.admin_id];
                return (
                  <div key={c.id} className="glass-card p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center">
                        {(p?.full_name || "?")[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate">{p?.full_name || "Family member"}</p>
                        <p className="text-xs font-mono text-muted-foreground">{p?.family_id}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => respond(c.id, "accepted")} className="capsule-btn-primary capsule-btn flex-1 py-1.5 text-xs font-semibold flex items-center justify-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Accept
                      </button>
                      <button onClick={() => respond(c.id, "rejected")} className="neumorphic-pill text-muted-foreground text-xs">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <h2 className="text-lg font-bold mb-3 text-foreground">
          Connected members ({acceptedOutgoing.length + acceptedIncoming.length})
        </h2>
        {acceptedOutgoing.length + acceptedIncoming.length === 0 ? (
          <div className="glass-card p-6 text-center text-sm text-muted-foreground">
            No connections yet. Share your Family ID or QR code above to get started.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[...acceptedOutgoing.map((c) => ({ c, otherId: c.member_id, isAdmin: true })),
              ...acceptedIncoming.map((c) => ({ c, otherId: c.admin_id, isAdmin: false }))]
              .map(({ c, otherId, isAdmin }) => {
                const p = profiles[otherId];
                return (
                  <div key={c.id} className="glass-card p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center">
                        {(p?.full_name || "?")[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-foreground truncate">{p?.full_name || "Member"}</p>
                        <p className="text-xs font-mono text-muted-foreground">{p?.family_id}</p>
                        <p className="text-[10px] uppercase tracking-wide text-primary mt-1">
                          {isAdmin ? "You are admin" : "They are admin"}
                        </p>
                      </div>
                      {isAdmin && (
                        <button onClick={() => remove(c.id)} className="text-muted-foreground hover:text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        {pendingOutgoing.length > 0 && (
          <>
            <h2 className="text-lg font-bold mt-6 mb-3 text-foreground">Pending sent requests ({pendingOutgoing.length})</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {pendingOutgoing.map((c) => {
                const p = profiles[c.member_id];
                return (
                  <div key={c.id} className="glass-card p-4 opacity-70">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-muted text-muted-foreground font-bold flex items-center justify-center">
                        {(p?.full_name || "?")[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-foreground truncate">{p?.full_name || "Pending"}</p>
                        <p className="text-xs font-mono text-muted-foreground">{p?.family_id}</p>
                        <p className="text-[10px] uppercase text-amber-500 mt-1">Awaiting response</p>
                      </div>
                      <button onClick={() => remove(c.id)} className="text-muted-foreground hover:text-destructive">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </main>

      <PremiumUpgradeModal userId={user.id} open={premiumOpen} onClose={() => setPremiumOpen(false)} />
      <Footer />
      <FloatingSOS />
    </div>
  );
};

export default Family;
