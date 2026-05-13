import { useState } from "react";
import { useLanguage } from "@/i18n/LanguageContext";
import iconMedicalReport from "@/assets/icon-medical-report.png";
import iconPrescription from "@/assets/icon-prescription.png";
import iconSkinHair from "@/assets/icon-skin-hair.png";
import iconHealthChat from "@/assets/icon-health-chat.png";
import iconMedicineSearch from "@/assets/icon-medicine-search.png";
import iconFruitNutrition from "@/assets/icon-fruit-nutrition.png";
import iconVegetableGuide from "@/assets/icon-vegetable-guide.png";
import iconBloodDonate from "@/assets/icon-blood-donate.png";
import iconBloodReceive from "@/assets/icon-blood-receive.png";
import iconFoodCalories from "@/assets/icon-food-calories.png";
import ToolModal from "./ToolModal";
import SearchToolModal from "./SearchToolModal";
import BloodDonateModal from "./BloodDonateModal";
import BloodReceiveModal from "./BloodReceiveModal";
import FoodCaloriesModal from "./FoodCaloriesModal";
import type { SearchCategory } from "./CategorySelector";

interface ActionDashboardProps {
  onNavigate: (section: string) => void;
}

const cards = [
  { id: "medicine-search", icon: iconMedicineSearch, labelKey: "dashMedicineSearch", descKey: "dashMedicineSearchDesc", color: "from-indigo-500/20 to-blue-500/20", type: "search" as const, searchCategory: "medicines" as SearchCategory },
  { id: "health-chat", icon: iconHealthChat, labelKey: "dashHealthChat", descKey: "dashHealthChatDesc", color: "from-red-500/20 to-orange-500/20", type: "tool" as const },
  { id: "prescription", icon: iconPrescription, labelKey: "dashPrescription", descKey: "dashPrescriptionDesc", color: "from-green-500/20 to-emerald-500/20", type: "tool" as const },
  { id: "medical-report", icon: iconMedicalReport, labelKey: "dashMedicalReport", descKey: "dashMedicalReportDesc", color: "from-blue-500/20 to-cyan-500/20", type: "tool" as const },
  { id: "skin-hair", icon: iconSkinHair, labelKey: "dashSkinHair", descKey: "dashSkinHairDesc", color: "from-pink-500/20 to-purple-500/20", type: "tool" as const },
  { id: "fruit-nutrition", icon: iconFruitNutrition, labelKey: "dashFruitNutrition", descKey: "dashFruitNutritionDesc", color: "from-lime-500/20 to-green-500/20", type: "search" as const, searchCategory: "fruits" as SearchCategory },
  { id: "vegetable-guide", icon: iconVegetableGuide, labelKey: "dashVegetableGuide", descKey: "dashVegetableGuideDesc", color: "from-orange-500/20 to-amber-500/20", type: "search" as const, searchCategory: "vegetables" as SearchCategory },
  { id: "vegetable-guide", icon: iconVegetableGuide, labelKey: "dashVegetableGuide", descKey: "dashVegetableGuideDesc", color: "from-orange-500/20 to-amber-500/20", type: "search" as const, searchCategory: "vegetables" as SearchCategory },
  { id: "food-calories", icon: iconFoodCalories, labelKey: "dashFoodCalories", descKey: "dashFoodCaloriesDesc", color: "from-orange-500/30 to-red-500/20", type: "food-calories" as const },
  { id: "donate-blood", icon: iconBloodDonate, labelKey: "donateBlood", descKey: "donateBloodDesc", color: "from-rose-500/30 to-red-500/20", type: "blood-donate" as const },
  { id: "need-blood", icon: iconBloodReceive, labelKey: "needBlood", descKey: "needBloodDesc", color: "from-pink-500/30 to-rose-500/20", type: "blood-receive" as const },
];

const ActionDashboard = ({ onNavigate }: ActionDashboardProps) => {
  const { t } = useLanguage();
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [activeSearch, setActiveSearch] = useState<{ category: SearchCategory; title: string } | null>(null);
  const [donateOpen, setDonateOpen] = useState(false);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [foodOpen, setFoodOpen] = useState(false);

  const handleClick = (card: typeof cards[number]) => {
    if (card.type === "search" && (card as any).searchCategory) {
      setActiveSearch({ category: (card as any).searchCategory, title: t(card.labelKey as any) });
    } else if (card.type === "blood-donate") {
      setDonateOpen(true);
    } else if (card.type === "blood-receive") {
      setReceiveOpen(true);
    } else if (card.type === "food-calories") {
      setFoodOpen(true);
    } else {
      setActiveTool(card.id);
    }
  };

  return (
    <>
      <section className="py-6">
        <h2 className="font-display text-lg font-bold text-foreground text-center mb-4">
          {t("quickActions")}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-w-4xl mx-auto">
          {cards.map((card) => (
            <button
              key={card.id}
              onClick={() => handleClick(card)}
              className={`neu-card flex flex-col items-center gap-2 p-4 bg-gradient-to-br ${card.color} group cursor-pointer
                transition-all duration-200
                hover:scale-[1.04] hover:shadow-xl
                active:scale-[0.96] active:shadow-inner active:translate-y-0.5
              `}
              style={{
                boxShadow: "6px 6px 12px hsl(var(--muted) / 0.4), -4px -4px 10px hsl(var(--background) / 0.8)",
              }}
            >
              <img
                src={card.icon}
                alt={t(card.labelKey as any)}
                loading="lazy"
                width={56}
                height={56}
                className="w-14 h-14 object-contain group-hover:scale-110 transition-transform duration-300 drop-shadow-lg"
              />
              <span className="text-xs font-bold text-foreground text-center leading-tight">
                {t(card.labelKey as any)}
              </span>
              <span className="text-[10px] text-muted-foreground text-center leading-tight hidden sm:block">
                {t(card.descKey as any)}
              </span>
            </button>
          ))}
        </div>
      </section>

      <ToolModal open={!!activeTool} onClose={() => setActiveTool(null)} toolId={activeTool} />
      <SearchToolModal
        open={!!activeSearch} onClose={() => setActiveSearch(null)}
        category={activeSearch?.category || "medicines"} title={activeSearch?.title || "Search"}
      />
      <BloodDonateModal open={donateOpen} onClose={() => setDonateOpen(false)} />
      <BloodReceiveModal open={receiveOpen} onClose={() => setReceiveOpen(false)} />
      <FoodCaloriesModal open={foodOpen} onClose={() => setFoodOpen(false)} />
    </>
  );
};

export default ActionDashboard;
