import { useState } from "react";
import { useLanguage } from "@/i18n/LanguageContext";
import iconMedicalReport from "@/assets/icon-medical-report.png";
import iconPrescription from "@/assets/icon-prescription.png";
import iconSkinHair from "@/assets/icon-skin-hair.png";
import iconHealthChat from "@/assets/icon-health-chat.png";
import iconSmartSearch from "@/assets/icon-smart-search.png";
import ToolModal from "./ToolModal";

interface ActionDashboardProps {
  onNavigate: (section: string) => void;
}

const cards = [
  { id: "medical-report", icon: iconMedicalReport, labelKey: "dashMedicalReport" as const, descKey: "dashMedicalReportDesc" as const, color: "from-blue-500/20 to-cyan-500/20" },
  { id: "prescription", icon: iconPrescription, labelKey: "dashPrescription" as const, descKey: "dashPrescriptionDesc" as const, color: "from-green-500/20 to-emerald-500/20" },
  { id: "skin-hair", icon: iconSkinHair, labelKey: "dashSkinHair" as const, descKey: "dashSkinHairDesc" as const, color: "from-pink-500/20 to-purple-500/20" },
  { id: "health-chat", icon: iconHealthChat, labelKey: "dashHealthChat" as const, descKey: "dashHealthChatDesc" as const, color: "from-red-500/20 to-orange-500/20" },
  { id: "smart-search", icon: iconSmartSearch, labelKey: "dashSmartSearch" as const, descKey: "dashSmartSearchDesc" as const, color: "from-amber-500/20 to-teal-500/20" },
];

const ActionDashboard = ({ onNavigate }: ActionDashboardProps) => {
  const { t } = useLanguage();
  const [activeTool, setActiveTool] = useState<string | null>(null);

  const handleClick = (id: string) => {
    if (id === "smart-search") {
      onNavigate(id);
    } else {
      setActiveTool(id);
    }
  };

  return (
    <>
      <section className="py-6">
        <h2 className="font-display text-lg font-bold text-foreground text-center mb-4">
          {t("quickActions")}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 max-w-4xl mx-auto">
          {cards.map((card) => (
            <button
              key={card.id}
              onClick={() => handleClick(card.id)}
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
                alt={t(card.labelKey)}
                loading="lazy"
                width={56}
                height={56}
                className="w-14 h-14 object-contain group-hover:scale-110 transition-transform duration-300 drop-shadow-lg"
              />
              <span className="text-xs font-bold text-foreground text-center leading-tight">
                {t(card.labelKey)}
              </span>
              <span className="text-[10px] text-muted-foreground text-center leading-tight hidden sm:block">
                {t(card.descKey)}
              </span>
            </button>
          ))}
        </div>
      </section>

      <ToolModal
        open={!!activeTool}
        onClose={() => setActiveTool(null)}
        toolId={activeTool}
      />
    </>
  );
};

export default ActionDashboard;
