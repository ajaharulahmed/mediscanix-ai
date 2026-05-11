import { useState } from "react";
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

  return (
    <div className="min-h-screen bg-background">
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
