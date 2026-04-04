import { useLanguage } from "@/i18n/LanguageContext";
import iconMedicalReport from "@/assets/icon-medical-report.png";
import iconPrescription from "@/assets/icon-prescription.png";
import iconSkinHair from "@/assets/icon-skin-hair.png";
import iconHealthChat from "@/assets/icon-health-chat.png";
import iconSmartSearch from "@/assets/icon-smart-search.png";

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

  return (
    <section className="py-6">
      <h2 className="font-display text-lg font-bold text-foreground text-center mb-4">
        {t("quickActions")}
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 max-w-4xl mx-auto">
        {cards.map((card) => (
          <button
            key={card.id}
            onClick={() => onNavigate(card.id)}
            className={`neu-card flex flex-col items-center gap-2 p-4 hover:scale-[1.04] transition-all duration-300 bg-gradient-to-br ${card.color} group cursor-pointer`}
          >
            <img
              src={card.icon}
              alt={t(card.labelKey)}
              loading="lazy"
              width={56}
              height={56}
              className="w-14 h-14 object-contain group-hover:scale-110 transition-transform duration-300"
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
  );
};

export default ActionDashboard;
