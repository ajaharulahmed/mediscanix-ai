import AdSlot from "@/components/AdSlot";
import { useLanguage } from "@/i18n/LanguageContext";

const Footer = () => {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-border py-8 mt-12">
      <div className="container mx-auto px-4">
        <AdSlot className="mb-6" />
        <p className="text-center text-xs text-muted-foreground mb-2 font-semibold">
          {t("versionFull")}
        </p>
        <p className="text-center text-xs text-muted-foreground italic mb-4">
          {t("aiDisclaimer")}
        </p>
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} {t("allRightsReserved")} — <span className="font-semibold text-foreground">MediScanix AI</span> | {t("versionFull")}
          </p>
          <nav className="flex items-center gap-6">
            {[t("privacyPolicy"), t("termsOfService"), t("contactUs")].map(link => (
              <button key={link} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                {link}
              </button>
            ))}
          </nav>
        </div>
        <p className="text-xs text-muted-foreground text-center mt-4 max-w-xl mx-auto">
          {t("dataPrivacy")}
        </p>
      </div>
    </footer>
  );
};

export default Footer;
