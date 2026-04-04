import { useState, useRef } from "react";
import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import ActionDashboard from "@/components/ActionDashboard";
import MetricsSection from "@/components/MetricsSection";
import HowItWorksSection from "@/components/HowItWorksSection";
import CapabilitiesSection from "@/components/CapabilitiesSection";
import TrustBadgesSection from "@/components/TrustBadgesSection";
import SearchModule from "@/components/SearchModule";
import MedicineTable from "@/components/MedicineTable";
import FruitTable from "@/components/FruitTable";
import VegetableTable from "@/components/VegetableTable";
import CategorySelector from "@/components/CategorySelector";
import type { SearchCategory } from "@/components/CategorySelector";
import Footer from "@/components/Footer";
import MobileMenu from "@/components/MobileMenu";
import AuthModal from "@/components/AuthModal";
import HistoryPanel from "@/components/HistoryPanel";
import FavoritesPanel from "@/components/FavoritesPanel";
import ProfileCard from "@/components/ProfileCard";
import LanguageSelector from "@/components/LanguageSelector";
import OnboardingForm from "@/components/OnboardingForm";
import AdminPanel from "@/components/AdminPanel";
import AdSlot from "@/components/AdSlot";
import VoiceAssistant from "@/components/VoiceAssistant";
import MedicalReportAnalyzer from "@/components/MedicalReportAnalyzer";
import SkinHairAnalyzer from "@/components/SkinHairAnalyzer";
import SmartHealthChat from "@/components/SmartHealthChat";
import PrescriptionReader from "@/components/PrescriptionReader";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { useOnboarding } from "@/hooks/useOnboarding";
import { useMedicineSearch } from "@/hooks/useMedicineSearch";
import type { MedicineResult, FruitResult, VegetableResult } from "@/hooks/useMedicineSearch";
import { useLanguage } from "@/i18n/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const Index = () => {
  const { user } = useAuth();
  const isAdmin = useAdmin(user?.id);
  const { needsOnboarding, markComplete } = useOnboarding(user?.id);
  const { result, medicineName, loading, search, analyzeImage, activeCategory } = useMedicineSearch();
  const { language, t } = useLanguage();

  const [category, setCategory] = useState<SearchCategory>("medicines");
  const [menuOpen, setMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  // Refs for scrolling to sections
  const medicalReportRef = useRef<HTMLDivElement>(null);
  const prescriptionRef = useRef<HTMLDivElement>(null);
  const skinHairRef = useRef<HTMLDivElement>(null);
  const healthChatRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const handleDashboardNavigate = (section: string) => {
    const refMap: Record<string, React.RefObject<HTMLDivElement | null>> = {
      "medical-report": medicalReportRef,
      "prescription": prescriptionRef,
      "skin-hair": skinHairRef,
      "health-chat": healthChatRef,
      "smart-search": searchRef,
    };
    const ref = refMap[section];
    ref?.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSearch = async (name: string) => {
    if (!user) {
      toast.error(t("loginToSearch"));
      setAuthOpen(true);
      return;
    }
    // Fetch user profile for personalized results
    const { data: profile } = await supabase
      .from("profiles")
      .select("date_of_birth, weight, height, blood_group")
      .eq("user_id", user.id)
      .single();

    search(name, language, category, profile || undefined);
    await supabase.from("search_logs").insert({
      user_id: user.id,
      search_type: "text",
      query: `[${category}] ${name}`,
    });
  };

  const handleImageAnalyze = async (file: File) => {
    if (!user) {
      toast.error(t("loginToAnalyze"));
      setAuthOpen(true);
      return;
    }
    analyzeImage(file, language);
    await supabase.from("search_logs").insert({
      user_id: user.id,
      search_type: "image",
      query: "Image upload",
    });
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
    }
  };

  const renderResultTable = () => {
    if (!loading && !result) return null;

    const emptyMedicine: MedicineResult = { dosage: "", timing: "", method: "", meal_relation: "", recovery_tips: "" };
    const emptyFruit: FruitResult = { best_time_to_eat: "", benefits: "", nutrients: "", usage: "" };
    const emptyVeg: VegetableResult = { consumption_method: "", key_benefits: "", nutrients: "", pro_tip: "" };

    switch (activeCategory) {
      case "fruits":
        return <FruitTable itemName={medicineName} result={(result as FruitResult) || emptyFruit} loading={loading} />;
      case "vegetables":
        return <VegetableTable itemName={medicineName} result={(result as VegetableResult) || emptyVeg} loading={loading} />;
      default:
        return <MedicineTable medicineName={medicineName} result={(result as MedicineResult) || emptyMedicine} loading={loading} />;
    }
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
        <div ref={medicalReportRef}><MedicalReportAnalyzer /></div>
        <div ref={prescriptionRef}><PrescriptionReader /></div>
        <div ref={skinHairRef}><SkinHairAnalyzer /></div>
        <div ref={healthChatRef}><SmartHealthChat /></div>
        <div ref={searchRef}>
          <CategorySelector selected={category} onChange={setCategory} />
          <SearchModule onSearch={handleSearch} onImageAnalyze={category === "medicines" ? handleImageAnalyze : undefined} loading={loading} />
        </div>
        {(loading || result) && (
          <>
            <AdSlot className="my-6" />
            {renderResultTable()}
            <VoiceAssistant reportContext={result as Record<string, any>} itemName={medicineName} />
          </>
        )}
        <AdSlot className="my-6" />
        <MetricsSection />
        <HowItWorksSection />
        <CapabilitiesSection />
        <TrustBadgesSection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
