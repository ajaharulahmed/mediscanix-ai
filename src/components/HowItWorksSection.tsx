import { Upload, Brain, FileText, Stethoscope } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

const steps = [
  { num: "01", icon: Upload, titleKey: "howStep1Title" as const, descKey: "howStep1Desc" as const },
  { num: "02", icon: Brain, titleKey: "howStep2Title" as const, descKey: "howStep2Desc" as const },
  { num: "03", icon: FileText, titleKey: "howStep3Title" as const, descKey: "howStep3Desc" as const },
  { num: "04", icon: Stethoscope, titleKey: "howStep4Title" as const, descKey: "howStep4Desc" as const },
];

const HowItWorksSection = () => {
  const { t } = useLanguage();

  return (
    <section className="py-16">
      <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground text-center mb-3">
        {t("howMediWorks")}
      </h2>
      <p className="text-muted-foreground text-center mb-10 max-w-lg mx-auto">
        {t("howMediWorksDesc")}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-5xl mx-auto">
        {steps.map((s) => (
          <div key={s.num} className="neu-card relative group hover:scale-[1.02] transition-transform duration-300 flex flex-col items-center text-center">
            <span className="font-display text-5xl font-bold text-primary/10 absolute top-3 right-4">
              {s.num}
            </span>
            <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
              <s.icon className="w-5 h-5 text-primary" />
            </div>
            <h3 className="font-display font-bold text-foreground mb-2">{t(s.titleKey)}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{t(s.descKey)}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default HowItWorksSection;
