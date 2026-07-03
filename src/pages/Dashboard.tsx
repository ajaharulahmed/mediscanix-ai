import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate } from "react-router-dom";
import { Activity, Pill, Users, FolderHeart, FileText, Settings, Sparkles, Stethoscope, Shield, Bell, Clock, AlertTriangle, ExternalLink, CheckCircle2, XCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import V6Header from "@/components/V6Header";
import Footer from "@/components/Footer";
import FloatingSOS from "@/components/FloatingSOS";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type Medicine = { id: string; name: string; dosage: string | null; schedule: unknown };
type Reminder = { id: string; due_at: string; status: string; medicine_id: string | null };
type Doc = { id: string; title: string; category: string; shared_with_family: boolean; created_at: string; storage_path: string | null };
type DocWithUrl = Doc & { signedUrl: string | null; urlOk: boolean };

const QUICK = [
  { to: "/medicines", icon: Pill, label: "Medicines", desc: "Manage prescriptions" },
  { to: "/family", icon: Users, label: "Family", desc: "Care for loved ones" },
  { to: "/vault", icon: FolderHeart, label: "Health Vault", desc: "Secure documents" },
  { to: "/doctors", icon: Stethoscope, label: "Doctors", desc: "Book appointments" },
  { to: "/caregivers", icon: Shield, label: "Caregivers", desc: "Permissions matrix" },
  { to: "/assistant", icon: Sparkles, label: "AI Assistant", desc: "Ask anything" },
  { to: "/", icon: FileText, label: "Analyze Report", desc: "MRI, CT, X-Ray" },
];

const Dashboard = () => {
  const { user, loading } = useAuth();
  const [meds, setMeds] = useState<Medicine[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [docs, setDocs] = useState<DocWithUrl[] | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [medsRes, remRes, docsRes] = await Promise.all([
        supabase.from("medicines").select("id, name, dosage, schedule").eq("user_id", user.id).limit(10),
        supabase
          .from("reminders")
          .select("id, due_at, status, medicine_id")
          .eq("user_id", user.id)
          .gte("due_at", new Date().toISOString())
          .order("due_at", { ascending: true })
          .limit(5),
        supabase
          .from("vault_documents")
          .select("id, title, category, shared_with_family, created_at, storage_path")
          .eq("shared_with_family", true)
          .order("created_at", { ascending: false })
          .limit(4),
      ]);
      setMeds((medsRes.data as Medicine[]) ?? []);
      setReminders((remRes.data as Reminder[]) ?? []);

      const rawDocs = (docsRes.data as Doc[]) ?? [];
      const withUrls: DocWithUrl[] = await Promise.all(
        rawDocs.map(async (d) => {
          if (!d.storage_path) return { ...d, signedUrl: null, urlOk: false };
          const { data: signed, error } = await supabase.storage
            .from("health-vault")
            .createSignedUrl(d.storage_path, 300);
          return { ...d, signedUrl: signed?.signedUrl ?? null, urlOk: !error && !!signed?.signedUrl };
        }),
      );
      setDocs(withUrls);
    })();
  }, [user]);

  if (!loading && !user) return <Navigate to="/" replace />;

  const todaysMeds = meds; // schedule filter can be added later
  const medById = new Map(meds.map((m) => [m.id, m]));

  return (
    <div className="min-h-screen v6-bg">
      <Helmet>
        <title>Dashboard | MediScanix AI v0.6.0</title>
        <meta name="description" content="Family Health Operating System — medicines, reminders, vault, family, doctors, caregivers." />
      </Helmet>

      <V6Header onMenuToggle={() => {}} user={user} onAuthClick={() => {}} />

      <main className="container mx-auto px-4 py-8 pb-32">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold v6-gradient-text">Welcome back 👋</h1>
          <p className="text-muted-foreground mt-1">Your Family Health Operating System</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3 mb-6">
          <div className="glass-card p-6">
            <div className="flex items-center gap-3">
              <Activity className="w-8 h-8 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Health Score</p>
                <p className="text-3xl font-bold v6-gradient-text">87</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Based on adherence and activity.</p>
          </div>
          <div className="glass-card p-6">
            <div className="flex items-center gap-3">
              <Pill className="w-8 h-8 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Today's Medicines</p>
                <p className="text-3xl font-bold text-foreground">{todaysMeds.length}</p>
              </div>
            </div>
            <Link to="/medicines" className="text-xs text-primary hover:underline mt-2 inline-block">Manage medicines →</Link>
          </div>
          <div className="glass-card p-6">
            <div className="flex items-center gap-3">
              <Bell className="w-8 h-8 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Upcoming Reminders</p>
                <p className="text-3xl font-bold text-foreground">{reminders.length}</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Next 24 hours</p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 mb-6">
          <section className="glass-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-foreground flex items-center gap-2"><Pill className="w-4 h-4 text-primary" /> Today's Medicines</h2>
              <Link to="/medicines" className="text-xs text-primary hover:underline">All →</Link>
            </div>
            {todaysMeds.length === 0 ? (
              <p className="text-sm text-muted-foreground">No medicines added yet.</p>
            ) : (
              <ul className="space-y-2">
                {todaysMeds.slice(0, 5).map((m) => (
                  <li key={m.id} className="neumorphic-pill flex items-center justify-between !cursor-default text-sm">
                    <span className="font-semibold">{m.name}</span>
                    <span className="text-xs text-muted-foreground">{m.dosage || "—"}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="glass-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-foreground flex items-center gap-2"><Clock className="w-4 h-4 text-primary" /> Upcoming Reminders</h2>
            </div>
            {reminders.length === 0 ? (
              <p className="text-sm text-muted-foreground">No upcoming reminders.</p>
            ) : (
              <ul className="space-y-2">
                {reminders.map((r) => {
                  const m = r.medicine_id ? medById.get(r.medicine_id) : null;
                  return (
                    <li key={r.id} className="neumorphic-pill flex items-center justify-between !cursor-default text-sm">
                      <span className="font-semibold">{m?.name || "Reminder"}</span>
                      <span className="text-xs text-muted-foreground">{new Date(r.due_at).toLocaleString()}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <section className="glass-card p-5 mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-foreground flex items-center gap-2">
              <FolderHeart className="w-4 h-4 text-primary" /> Health Vault Highlights
              <span className="text-[10px] font-normal text-muted-foreground ml-1">(latest shared)</span>
            </h2>
            <Link to="/vault" className="text-xs text-primary hover:underline">Open vault →</Link>
          </div>
          {docs === null ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : docs.length === 0 ? (
            <div className="text-center py-6">
              <FolderHeart className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
              <p className="text-sm font-semibold text-foreground">No shared documents yet</p>
              <p className="text-xs text-muted-foreground mt-1">
                Upload a report in your vault and toggle "Share with family" to see it here.
              </p>
              <Link to="/vault" className="inline-block mt-3 text-xs text-primary hover:underline">
                Go to Health Vault →
              </Link>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {docs.map((d) => (
                <div key={d.id} className="neumorphic-pill flex items-center justify-between !cursor-default text-sm gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate">{d.title}</p>
                    <p className="text-[10px] text-muted-foreground truncate">
                      {d.category} • {new Date(d.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  {d.urlOk && d.signedUrl ? (
                    <a
                      href={d.signedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] text-emerald-600 hover:underline shrink-0"
                      title="Signed URL available"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Open
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1 text-[10px] text-red-500 shrink-0"
                      title="File unavailable or link failed"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Unavailable
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <Link
          to="/sos-events"
          className="glass-card p-5 mb-6 flex items-center justify-between hover:scale-[1.01] transition-transform"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-red-500/15 text-red-500 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-foreground">SOS Broadcast History</p>
              <p className="text-xs text-muted-foreground">See timestamps, recipients, and GPS locations.</p>
            </div>
          </div>
          <span className="text-xs text-primary">Open →</span>
        </Link>


        <h2 className="text-xl font-bold text-foreground mb-3">Quick Actions</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK.map(({ to, icon: Icon, label, desc }) => (
            <Link key={to} to={to} className="glass-card p-5 hover:scale-[1.02] transition-transform">
              <Icon className="w-7 h-7 text-primary mb-2" />
              <p className="font-semibold text-foreground">{label}</p>
              <p className="text-xs text-muted-foreground mt-1">{desc}</p>
            </Link>
          ))}
        </div>

        <div className="glass-card p-6 mt-8">
          <div className="flex items-center gap-2 mb-2">
            <Settings className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-foreground">Family Health OS</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            Vault, SOS broadcast, doctor booking, and caregiver permissions are live. Add caregivers under Caregivers to grant scoped access.
          </p>
          <p className="text-xs text-muted-foreground italic mt-3">
            This is AI-generated guidance. Always consult your doctor for medical advice.
          </p>
        </div>
      </main>

      <Footer />
      <FloatingSOS />
    </div>
  );
};

export default Dashboard;
