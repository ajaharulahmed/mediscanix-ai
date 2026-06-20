import { Helmet } from "react-helmet-async";
import { Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Users, Plus, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import V6Header from "@/components/V6Header";
import Footer from "@/components/Footer";
import FloatingSOS from "@/components/FloatingSOS";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type Group = { id: string; name: string; code: string; owner_id: string };
type Member = { id: string; user_id: string; role: string; display_name: string | null };

function genCode() {
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  return (
    "MED-" +
    Array.from({ length: 3 }, () => L[Math.floor(Math.random() * L.length)]).join("") +
    Math.floor(100 + Math.random() * 900)
  );
}

const Family = () => {
  const { user, loading } = useAuth();
  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [joinCode, setJoinCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: mem } = await supabase
        .from("family_members")
        .select("group_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();
      if (mem?.group_id) {
        const { data: g } = await supabase
          .from("family_groups")
          .select("*")
          .eq("id", mem.group_id)
          .maybeSingle();
        setGroup(g as Group | null);
        if (g) {
          const { data: ms } = await supabase
            .from("family_members")
            .select("id, user_id, role, display_name")
            .eq("group_id", g.id);
          setMembers((ms as Member[]) || []);
        }
      }
    })();
  }, [user]);

  const createGroup = async () => {
    if (!user) return;
    setBusy(true);
    const code = genCode();
    const { data: g, error } = await supabase
      .from("family_groups")
      .insert({ owner_id: user.id, code, name: "My Family" })
      .select()
      .single();
    if (error || !g) {
      toast.error(error?.message || "Could not create family group");
      setBusy(false);
      return;
    }
    await supabase
      .from("family_members")
      .insert({ group_id: g.id, user_id: user.id, role: "admin", display_name: user.email });
    setGroup(g as Group);
    const { data: ms } = await supabase
      .from("family_members")
      .select("id, user_id, role, display_name")
      .eq("group_id", g.id);
    setMembers((ms as Member[]) || []);
    setBusy(false);
    toast.success("Family group created!");
  };

  const joinByCode = async () => {
    if (!user || !joinCode.trim()) return;
    setBusy(true);
    const { data: g } = await supabase
      .from("family_groups")
      .select("*")
      .eq("code", joinCode.trim().toUpperCase())
      .maybeSingle();
    if (!g) {
      toast.error("Family code not found");
      setBusy(false);
      return;
    }
    const { error } = await supabase
      .from("family_members")
      .insert({ group_id: g.id, user_id: user.id, role: "custom", display_name: user.email });
    if (error) {
      toast.error(error.message);
      setBusy(false);
      return;
    }
    setGroup(g as Group);
    toast.success(`Joined ${(g as Group).name}`);
    setBusy(false);
  };

  if (!loading && !user) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen v6-bg">
      <Helmet>
        <title>Family | MediScanix AI v0.6.0</title>
        <meta name="description" content="Connect with your family. Share health updates, medicines, and emergency SOS." />
      </Helmet>
      <V6Header onMenuToggle={() => {}} user={user} onAuthClick={() => {}} />

      <main className="container mx-auto px-4 py-8 pb-32">
        <div className="mb-8 flex items-center gap-3">
          <Users className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold v6-gradient-text">Family</h1>
            <p className="text-muted-foreground text-sm">Care for your loved ones together</p>
          </div>
        </div>

        {!group ? (
          <div className="grid md:grid-cols-2 gap-4">
            <div className="glass-card p-6">
              <h2 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                <Plus className="w-4 h-4 text-primary" /> Create a family group
              </h2>
              <p className="text-sm text-muted-foreground mb-4">
                You'll get a unique family code to share with relatives.
              </p>
              <button onClick={createGroup} disabled={busy} className="neumorphic-pill text-primary disabled:opacity-50">
                {busy ? "Creating…" : "Create group"}
              </button>
            </div>
            <div className="glass-card p-6">
              <h2 className="font-semibold text-foreground mb-2">Join existing family</h2>
              <p className="text-sm text-muted-foreground mb-4">Enter a family code like <span className="font-mono">MED-ABC123</span></p>
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="MED-XXXNNN"
                className="neu-input w-full mb-3 font-mono uppercase"
              />
              <button onClick={joinByCode} disabled={busy || !joinCode.trim()} className="neumorphic-pill text-primary disabled:opacity-50">
                Join
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="glass-card p-6 mb-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">Family code</p>
                  <p className="text-2xl font-mono font-bold v6-gradient-text">{group.code}</p>
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(group.code);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                    toast.success("Code copied!");
                  }}
                  className="neumorphic-pill text-primary flex items-center gap-2"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <p className="text-xs text-muted-foreground mt-2">Share this code with relatives — they can join from this page.</p>
            </div>

            <h2 className="text-xl font-bold mb-3 text-foreground">Members ({members.length})</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {members.map((m) => (
                <div key={m.id} className="glass-card p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center">
                      {(m.display_name || "?")[0]?.toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">{m.display_name || "Member"}</p>
                      <p className="text-xs text-muted-foreground capitalize">{m.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      <Footer />
      <FloatingSOS />
    </div>
  );
};

export default Family;
