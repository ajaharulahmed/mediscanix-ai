import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import ActionDashboard from "@/components/ActionDashboard";
import HowItWorksSection from "@/components/HowItWorksSection";
import CapabilitiesSection from "@/components/CapabilitiesSection";
import TrustBadgesSection from "@/components/TrustBadgesSection";
import ReviewsSection from "@/components/ReviewsSection";
import Footer from "@/components/Footer";
import FeedbackWidget from "@/components/FeedbackWidget";
import MobileMenu from "@/components/MobileMenu";
import AuthModal from "@/components/AuthModal";
import HistoryPanel from "@/components/HistoryPanel";
import FavoritesPanel from "@/components/FavoritesPanel";
import ProfileCard from "@/components/ProfileCard";
import LanguageSelector from "@/components/LanguageSelector";
import OnboardingForm from "@/components/OnboardingForm";
import AdminPanel from "@/components/AdminPanel";
import AdSlot from "@/components/AdSlot";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { useOnboarding } from "@/hooks/useOnboarding";
import { useLanguage } from "@/i18n/LanguageContext";

const ROUTE_META: Record<string, { title: string; description: string }> = {
  "/": {
    title: "MediScanix AI — Smart Medicine, Prescription & Nutrition Scanner",
    description: "AI-powered medicine scanner, prescription OCR, nutrition guide, food calorie analyzer, and health chat. Decode prescriptions and use medicines safely.",
  },
  "/nutrition-guide": {
    title: "Nutrition Guide — Fruits & Vegetables Analyzer | MediScanix AI",
    description: "Get detailed nutrition profiles, vitamins, minerals, health benefits and best-time-to-eat guidance for any fruit or vegetable, powered by AI.",
  },
  "/food-analyzer": {
    title: "Food Calorie Analyzer — Macros & Calories | MediScanix AI",
    description: "Instantly estimate calories, protein, carbs and fat for any cooked meal or food item with the MediScanix AI food analyzer.",
  },
};


const Index = () => {
  const { user } = useAuth();
  const isAdmin = useAdmin(user?.id);
  const { needsOnboarding, markComplete } = useOnboarding(user?.id);
  const { t } = useLanguage();

  const [menuOpen, setMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  const handleDashboardNavigate = (_section: string) => {
    // All navigation is now handled by modals inside ActionDashboard
  };

  const handleMenuAction = (action: string) => {
    setMenuOpen(false);
    if (!user && ["profile", "history", "favorites"].includes(action)) {
      setAuthOpen(true);
      return;
    }
    switch (action) {
      case "profile": setProfileOpen(true); break;
      case "history": setHistoryOpen(true); break;
      case "favorites": setFavoritesOpen(true); break;
      case "language": setLangOpen(true); break;
      case "admin": setAdminOpen(true); break;
      case "share":
        navigator.share?.({ title: "MediScanix AI", url: window.location.href }).catch(() => {
          navigator.clipboard.writeText(window.location.href);
        });
        break;
      case "reviews":
        setTimeout(() => {
          document.getElementById("feedback-widget")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 50);
        break;
    }
  };

  const handleSearch = async (name: string) => {
    // Search is now handled inside SearchToolModal
  };

  const { pathname } = useLocation();
  const meta = ROUTE_META[pathname] ?? ROUTE_META["/"];
  const canonical = `https://mediscanix-ai.lovable.app${pathname === "/" ? "/" : pathname}`;

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>{meta.title}</title>
        <meta name="description" content={meta.description} />
        <link rel="canonical" href={canonical} />
        <meta property="og:title" content={meta.title} />
        <meta property="og:description" content={meta.description} />
        <meta property="og:url" content={canonical} />
        <meta property="og:type" content="website" />
      </Helmet>

      <Header
        onMenuToggle={() => setMenuOpen(true)}
        user={user}
        onAuthClick={() => setAuthOpen(true)}
        onProfileClick={() => user ? setProfileOpen(true) : setAuthOpen(true)}
      />
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} onAction={handleMenuAction} user={user} isAdmin={isAdmin} />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <ProfileCard open={profileOpen} onClose={() => setProfileOpen(false)} />
      <HistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} onRegenerate={handleSearch} />
      <FavoritesPanel open={favoritesOpen} onClose={() => setFavoritesOpen(false)} onSelect={handleSearch} />
      <LanguageSelector open={langOpen} onClose={() => setLangOpen(false)} />
      <AdminPanel open={adminOpen} onClose={() => setAdminOpen(false)} />

      {user && needsOnboarding && (
        <OnboardingForm userId={user.id} onComplete={markComplete} />
      )}

      <main className="container mx-auto px-4 pb-20">
        <HeroSection />
        <ActionDashboard onNavigate={handleDashboardNavigate} />
        <AdSlot className="my-6" />
        <HowItWorksSection />
        <CapabilitiesSection />
        <TrustBadgesSection />
        <ReviewsSection />
      </main>
      <FeedbackWidget />
      <Footer />
    </div>
  );
};

export default Index;
