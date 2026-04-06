import { ShieldCheck, Globe, Lock } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

const TrustBadgesSection = () => {
  const { t } = useLanguage();

  return (
    <section className="py-12">
      <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="neu-card flex flex-col items-center text-center gap-3 group hover:scale-[1.02] transition-transform duration-300">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h3 className="font-display font-bold text-foreground text-sm">{t("trustSecurity")}</h3>
            <p className="text-xs text-muted-foreground">{t("trustSecurityDesc")}</p>
          </div>
        </div>
        <div className="neu-card flex flex-col items-center text-center gap-3 group hover:scale-[1.02] transition-transform duration-300">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Lock className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h3 className="font-display font-bold text-foreground text-sm">{t("trustEncryption")}</h3>
            <p className="text-xs text-muted-foreground">{t("trustEncryptionDesc")}</p>
          </div>
        </div>
        <div className="neu-card flex flex-col items-center text-center gap-3 group hover:scale-[1.02] transition-transform duration-300">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Globe className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h3 className="font-display font-bold text-foreground text-sm">{t("trustLanguages")}</h3>
            <p className="text-xs text-muted-foreground">{t("trustLanguagesDesc")}</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TrustBadgesSection;
