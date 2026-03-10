import { Pill, Apple, Carrot } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

export type SearchCategory = "medicines" | "fruits" | "vegetables";

interface CategorySelectorProps {
  selected: SearchCategory;
  onChange: (category: SearchCategory) => void;
}

const CategorySelector = ({ selected, onChange }: CategorySelectorProps) => {
  const { t } = useLanguage();

  const categories = [
    { id: "medicines" as const, label: t("catMedicines"), icon: Pill, color: "text-primary" },
    { id: "fruits" as const, label: t("catFruits"), icon: Apple, color: "text-green-500" },
    { id: "vegetables" as const, label: t("catVegetables"), icon: Carrot, color: "text-orange-500" },
  ];

  return (
    <div className="flex justify-center gap-3 mb-6 max-w-2xl mx-auto">
      {categories.map((cat) => (
        <button
          key={cat.id}
          onClick={() => onChange(cat.id)}
          className={`capsule-btn px-5 py-3 flex items-center gap-2 text-sm font-semibold transition-all duration-200 ${
            selected === cat.id ? "capsule-btn-primary" : "text-muted-foreground"
          }`}
          style={
            selected === cat.id && cat.id === "fruits"
              ? { background: "linear-gradient(135deg, hsl(142 70% 45%), hsl(142 80% 55%))" }
              : selected === cat.id && cat.id === "vegetables"
              ? { background: "linear-gradient(135deg, hsl(25 90% 50%), hsl(35 95% 55%))" }
              : undefined
          }
        >
          <cat.icon className={`w-4 h-4 ${selected !== cat.id ? cat.color : ""}`} />
          {cat.label}
        </button>
      ))}
    </div>
  );
};

export default CategorySelector;
