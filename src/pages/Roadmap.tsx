import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Sparkles, Brain, ShieldCheck, Globe2, Stethoscope, Smartphone, Bookmark, BookmarkCheck, CheckCircle2, Circle } from "lucide-react";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const milestones = [
  {
    quarter: "Q2 2026",
    title: "v0.5 — Personalization & Roadmap",
    status: "Now",
    color: "from-emerald-500 to-teal-600",
    icon: Sparkles,
    items: [
      "Floating Guidance Assistant chat",
      "Inline per-table language translation",
      "High-fidelity PDF export with icons/emojis",
      "PWA seamless update flow",
    ],
  },
  {
    quarter: "Q3 2026",
    title: "v0.6 — Deeper Health Intelligence",
    status: "Next",
    color: "from-sky-500 to-blue-600",
    icon: Brain,
    items: [
      "Drug-drug interaction warnings across saved favorites",
      "Symptom timeline tracker",
      "Voice-first scanning on Android & iOS",
    ],
  },
  {
    quarter: "Q4 2026",
    title: "v0.7 — Care Network",
    status: "Planned",
    color: "from-indigo-500 to-purple-600",
    icon: Stethoscope,
    items: [
      "Verified doctor referral directory",
      "Family member health profiles",
      "Pharmacy availability lookup by pin code",
    ],
  },
  {
    quarter: "Q1 2027",
    title: "v0.8 — Privacy & Compliance",
    status: "Planned",
    color: "from-amber-500 to-orange-600",
    icon: ShieldCheck,
    items: [
      "Granular data export & per-feature consent",
      "HIPAA-aligned audit log access",
      "Regional data residency options",
    ],
  },
  {
    quarter: "Q2 2027",
    title: "v0.9 — Global Reach",
    status: "Planned",
    color: "from-pink-500 to-rose-600",
    icon: Globe2,
    items: [
      "Full UI translation in 40+ languages",
      "Offline-first medicine database for low-connectivity regions",
      "Regional medical source partnerships",
    ],
  },
  {
    quarter: "2027+",
    title: "v1.0 — Native Mobile Launch",
    status: "Vision",
    color: "from-fuchsia-500 to-violet-600",
    icon: Smartphone,
    items: [
      "Native iOS & Android apps with biometric login",
      "Wearable integrations (heart rate, oxygen, glucose)",
      "AI care companion with proactive nudges",
    ],
  },
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80);
type Status = "saved" | "completed" | null;

const Roadmap = () => {
  const [userId, setUserId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Record<string, Status>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      const uid = data.user?.id ?? null;
      setUserId(uid);
      if (uid) {
        const { data: rows } = await supabase
          .from("roadmap_progress")
          .select("item_key,status")
          .eq("user_id", uid);
        if (rows) {
          const map: Record<string, Status> = {};
          for (const r of rows) map[r.item_key] = r.status as Status;
          setProgress(map);
        }
      }
      setLoading(false);
    })();
  }, []);

  const cycle = async (item: string) => {
    if (!userId) {
      toast.error("Sign in to save your roadmap progress");
      return;
    }
    const key = slug(item);
    const current = progress[key] ?? null;
    const next: Status = current === null ? "saved" : current === "saved" ? "completed" : null;
    setProgress((p) => ({ ...p, [key]: next }));

    if (next === null) {
      const { error } = await supabase.from("roadmap_progress").delete().eq("user_id", userId).eq("item_key", key);
      if (error) toast.error("Could not update");
    } else {
      const { error } = await supabase
        .from("roadmap_progress")
        .upsert({ user_id: userId, item_key: key, status: next }, { onConflict: "user_id,item_key" });
      if (error) toast.error("Could not save");
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="px-4 py-4 border-b border-border bg-background/80 backdrop-blur sticky top-0 z-30">
        <div className="container mx-auto flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
            <ArrowLeft className="w-4 h-4" /> Home
          </Link>
          <h1 className="font-display text-base sm:text-lg font-bold text-foreground">Website Roadmap</h1>
          <span className="text-xs text-muted-foreground">v0.5.0</span>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8 max-w-4xl">
        <section className="text-center mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground mb-2">Where MediScanix AI is going</h2>
          <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
            A transparent look at upcoming features. Tap an item to bookmark or mark it complete — your progress is saved to your profile.
          </p>
          {!userId && !loading && (
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">Sign in to save your roadmap progress.</p>
          )}
        </section>

        <ol className="relative border-l-2 border-border ml-3 space-y-8">
          {milestones.map((m) => {
            const Icon = m.icon;
            return (
              <li key={m.quarter} className="ml-6 relative">
                <span className={`absolute -left-9 top-1 w-7 h-7 rounded-full bg-gradient-to-br ${m.color} text-white flex items-center justify-center shadow-lg`}>
                  <Icon className="w-4 h-4" />
                </span>
                <div className="neu-card">
                  <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-primary">{m.quarter}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">{m.status}</span>
                    </div>
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground mb-3">{m.title}</h3>
                  <ul className="space-y-1.5">
                    {m.items.map((item) => {
                      const key = slug(item);
                      const st = progress[key] ?? null;
                      return (
                        <li key={item} className="text-sm flex items-start gap-2 group">
                          <button
                            onClick={() => cycle(item)}
                            className="mt-0.5 shrink-0 p-0.5 rounded-md hover:bg-primary/10 transition-colors"
                            aria-label={`Toggle progress for ${item}`}
                            title={st === "completed" ? "Completed (click to clear)" : st === "saved" ? "Saved (click to mark complete)" : "Click to bookmark"}
                          >
                            {st === "completed"
                              ? <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                              : st === "saved"
                              ? <BookmarkCheck className="w-4 h-4 text-primary" />
                              : <Circle className="w-4 h-4 text-muted-foreground group-hover:text-primary" />}
                          </button>
                          <span className={`${st === "completed" ? "line-through text-muted-foreground" : "text-muted-foreground"}`}>
                            {item}
                          </span>
                          {st === "saved" && (
                            <Bookmark className="w-3 h-3 text-primary/60 mt-1 ml-1" />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </li>
            );
          })}
        </ol>

        <p className="text-center text-xs text-muted-foreground italic mt-10">
          AI-generated guidance. Always consult your doctor for medical advice.
        </p>
      </main>

      <Footer />
    </div>
  );
};

export default Roadmap;
