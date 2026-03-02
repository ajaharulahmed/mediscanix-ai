import { useState } from "react";
import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import SearchModule from "@/components/SearchModule";
import MedicineTable from "@/components/MedicineTable";
import Footer from "@/components/Footer";
import MobileMenu from "@/components/MobileMenu";
import AuthModal from "@/components/AuthModal";
import HistoryPanel from "@/components/HistoryPanel";
import FavoritesPanel from "@/components/FavoritesPanel";
import ProfileCard from "@/components/ProfileCard";
import LanguageSelector from "@/components/LanguageSelector";
import { useAuth } from "@/hooks/useAuth";
import { useMedicineSearch } from "@/hooks/useMedicineSearch";

const Index = () => {
  const { user } = useAuth();
  const { result, medicineName, loading, search } = useMedicineSearch();

  const [menuOpen, setMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [language, setLanguage] = useState("en");

  const handleSearch = (name: string) => {
    search(name, language);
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
      case "share":
        navigator.share?.({ title: "MediSearch", url: window.location.href }).catch(() => {
          navigator.clipboard.writeText(window.location.href);
        });
        break;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header onMenuToggle={() => setMenuOpen(true)} user={user} onAuthClick={() => setAuthOpen(true)} />
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} onAction={handleMenuAction} user={user} />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <ProfileCard open={profileOpen} onClose={() => setProfileOpen(false)} />
      <HistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} onRegenerate={handleSearch} />
      <FavoritesPanel open={favoritesOpen} onClose={() => setFavoritesOpen(false)} onSelect={handleSearch} />
      <LanguageSelector open={langOpen} onClose={() => setLangOpen(false)} currentLanguage={language} onSelect={setLanguage} />

      <main className="container mx-auto px-4 pb-20">
        <HeroSection />
        <SearchModule onSearch={handleSearch} />
        {(loading || result) && (
          <MedicineTable
            medicineName={medicineName}
            result={result || { dosage: "", timing: "", method: "", meal_relation: "", recovery_tips: "" }}
            loading={loading}
          />
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Index;
