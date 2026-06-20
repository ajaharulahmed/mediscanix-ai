import { Helmet } from "react-helmet-async";
import { Link, Navigate } from "react-router-dom";
import { Activity, Pill, Users, FolderHeart, FileText, Settings, Sparkles } from "lucide-react";
import V6Header from "@/components/V6Header";
import Footer from "@/components/Footer";
import FloatingSOS from "@/components/FloatingSOS";
import { useAuth } from "@/hooks/useAuth";

const QUICK = [
  { to: "/medicines", icon: Pill, label: "Medicines", desc: "Manage prescriptions & reminders" },
  { to: "/family", icon: Users, label: "Family", desc: "Care for loved ones" },
  { to: "/assistant", icon: Sparkles, label: "AI Assistant", desc: "Ask anything about your health" },
  { to: "/", icon: FileText, label: "Analyze Report", desc: "MRI, CT, X-Ray, Blood" },
];

const Dashboard = () => {
  const { user, loading } = useAuth();
  if (!loading && !user) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen v6-bg">
      <Helmet>
        <title>Dashboard | MediScanix AI v0.6.0</title>
        <meta name="description" content="Your family health operating system — medicines, reminders, family, vault, and AI assistant in one place." />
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
            <p className="text-xs text-muted-foreground mt-2">Based on your recent activity and adherence.</p>
          </div>
          <div className="glass-card p-6">
            <div className="flex items-center gap-3">
              <Pill className="w-8 h-8 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Today's Medicines</p>
                <p className="text-3xl font-bold text-foreground">0 / 0</p>
              </div>
            </div>
            <Link to="/medicines" className="text-xs text-primary hover:underline mt-2 inline-block">Manage medicines →</Link>
          </div>
          <div className="glass-card p-6">
            <div className="flex items-center gap-3">
              <FolderHeart className="w-8 h-8 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Streak</p>
                <p className="text-3xl font-bold text-foreground">7 days</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Keep going! 🔥</p>
          </div>
        </div>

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
            <h3 className="font-semibold text-foreground">More coming</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            Health Vault, appointments, caregiver portal, and doctor booking are rolling out in the next update.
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
