import { useState } from "react";
import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import SearchModule from "@/components/SearchModule";
import MedicineTable from "@/components/MedicineTable";
import Footer from "@/components/Footer";
import MobileMenu from "@/components/MobileMenu";

const Index = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchResult, setSearchResult] = useState<string | null>(null);

  const handleSearch = (medicine: string) => {
    setSearchResult(medicine);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header onMenuToggle={() => setMenuOpen(true)} />
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main className="container mx-auto px-4 pb-20">
        <HeroSection />
        <SearchModule onSearch={handleSearch} />
        {searchResult && <MedicineTable medicineName={searchResult} />}
      </main>
      <Footer />
    </div>
  );
};

export default Index;
