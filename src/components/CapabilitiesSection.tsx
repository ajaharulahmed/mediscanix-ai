import { Stethoscope, Eye, Zap, Brain, FileText } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

const capabilities = [
  { icon: Stethoscope, titleKey: "capXray" as const, descKey: "capXrayDesc" as const },
  { icon: Eye, titleKey: "capRetina" as const, descKey: "capRetinaDesc" as const },
  { icon: Zap, titleKey: "capTriage" as const, descKey: "capTriageDesc" as const },
  { icon: Brain, titleKey: "capExplain" as const, descKey: "capExplainDesc" as const },
  { icon: FileText, titleKey: "capReport" as const, descKey: "capReportDesc" as const },
];

const CapabilitiesSection = () => {
  const { t } = useLanguage();

  return (
    <section className="py-16">
      <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground text-center mb-3">
        {t("coreCapabilities")}
      </h2>
      <p className="text-muted-foreground text-center mb-10 max-w-lg mx-auto">
        {t("coreCapabilitiesDesc")}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
        {capabilities.map((c) => (
          <div key={c.titleKey} className="neu-card group hover:scale-[1.02] transition-transform duration-300 flex flex-col items-center text-center">
            <div className="w-11 h-11 rounded-xl bg-accent flex items-center justify-center mb-4 group-hover:animate-pulse-glow">
              <c.icon className="w-5 h-5 text-accent-foreground" />
            </div>
            <h3 className="font-display font-bold text-foreground mb-2">{t(c.titleKey)}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{t(c.descKey)}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default CapabilitiesSection;
