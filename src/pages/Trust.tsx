import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck, Lock, Database, KeyRound, Eye, FileText } from "lucide-react";
import Footer from "@/components/Footer";

const sections = [
  {
    icon: Lock,
    title: "Data Encryption",
    body: "All traffic uses TLS 1.2+ in transit. At rest, your profile, history, favorites and feedback are stored in an encrypted Postgres database managed on Lovable Cloud.",
  },
  {
    icon: ShieldCheck,
    title: "Row-Level Security (RLS)",
    body: "Every table that holds personal data enforces row-level security: you can only read or modify rows that belong to your authenticated account. Donor PII (phone, name, age) is never exposed in bulk — receivers only see matches for a specific blood group + 6-digit PIN code via a hardened search RPC.",
  },
  {
    icon: KeyRound,
    title: "Authentication",
    body: "Sign-in uses email/password and Google OAuth. Passwords are checked against the Have I Been Pwned breach corpus. Admin actions are gated by a server-side role check (no client-side flags).",
  },
  {
    icon: Database,
    title: "AI & Storage Boundaries",
    body: "AI prompts to Gemini Flash are sanitized to strip control characters and prompt-injection patterns. Per-user rate limits are enforced on all AI endpoints. The feedback-images bucket is private — images are served via short-lived signed URLs to admins only.",
  },
  {
    icon: Eye,
    title: "What We Don't Do",
    body: "We don't sell your data, share it with advertisers beyond anonymous AdSense impressions, or train third-party models on your medical history. AI guidance is informational only and is never a substitute for a licensed clinician.",
  },
  {
    icon: FileText,
    title: "Your Rights",
    body: "You can export, edit, or permanently delete your account and all linked data at any time from the Profile screen. Account deletion removes your auth record, profile, history, favorites and feedback.",
  },
];

const TrustPage = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="container mx-auto px-4 pt-6">
        <Link to="/" className="capsule-btn inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold">
          <ArrowLeft className="w-4 h-4" /> Back to home
        </Link>
      </header>

      <main className="container mx-auto px-4 py-10 flex-1">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 capsule-btn px-4 py-2 text-xs font-semibold mb-4">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Trust &amp; Security
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-foreground">
              How MediScanix AI protects your health data
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">
              A plain-English overview of the controls we maintain. This page is
              authored and maintained by the MediScanix AI team — it is not an
              independent certification.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {sections.map(({ icon: Icon, title, body }) => (
              <article key={title} className="neu-card p-5">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 grid place-items-center mb-3 shadow-md">
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <h2 className="font-display text-base font-semibold text-foreground mb-1">{title}</h2>
                <p className="text-xs text-muted-foreground leading-relaxed">{body}</p>
              </article>
            ))}
          </div>

          <p className="text-[11px] text-muted-foreground text-center mt-8">
            This is AI-generated guidance. Always consult your doctor for medical advice.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default TrustPage;
