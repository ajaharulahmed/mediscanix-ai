import { Shield, Sparkles, ArrowDown, Eye, Brain, Globe } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

const HeroSection = () => {
  const { t } = useLanguage();

  return (
    <section className="py-16 text-center">
      <div className="inline-flex items-center gap-2 capsule-btn px-5 py-2 text-sm text-muted-foreground mb-6">
        <Sparkles className="w-4 h-4 text-primary" />
        {t("badge")}
      </div>

      <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground leading-tight mb-4">
        {t("heroTitle")}{" "}
        <span className="text-primary text-glow">{t("heroTitleHighlight")}</span>
      </h1>

      <p className="text-muted-foreground text-lg max-w-xl mx-auto mb-8">
        {t("heroDesc")}
      </p>

      <div className="flex items-center justify-center gap-3 mb-12">
        <div className="neu-card flex items-center gap-3 px-5 py-3">
          <Shield className="w-5 h-5 text-primary" />
          <span className="text-sm font-medium text-foreground">{t("trustedBy")}</span>
        </div>
      </div>

      <div className="max-w-3xl mx-auto mb-12">
        <h2 className="font-display text-2xl font-bold text-foreground mb-6">{t("howItWorks")}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { step: "1", title: t("step1Title"), desc: t("step1Desc"), icon: Eye },
            { step: "2", title: t("step2Title"), desc: t("step2Desc"), icon: Brain },
            { step: "3", title: t("step3Title"), desc: t("step3Desc"), icon: Globe },
          ].map(item => (
            <div key={item.step} className="neu-card text-center">
              <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center mx-auto mb-3 font-display font-bold">
                {item.step}
              </div>
              <h3 className="font-display font-bold text-foreground mb-1">{item.title}</h3>
              <p className="text-sm text-muted-foreground">{item.desc}</p>
            </div>
          ))}
        </div>
        <div className="flex justify-center mt-6">
          <ArrowDown className="w-5 h-5 text-muted-foreground animate-float" />
        </div>
      </div>

      <div className="max-w-2xl mx-auto neu-card text-left">
        <h3 className="font-display font-bold text-foreground mb-2">{t("aboutTitle")}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">{t("aboutDesc")}</p>
      </div>
    </section>
  );
};

export default HeroSection;
