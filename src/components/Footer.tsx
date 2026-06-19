import { useState } from "react";
import { Link } from "react-router-dom";
import AdSlot from "@/components/AdSlot";
import { useLanguage } from "@/i18n/LanguageContext";
import LegalModal from "@/components/LegalModal";

const Footer = () => {
  const { t } = useLanguage();
  const [legalType, setLegalType] = useState<"privacy" | "terms" | "contact" | null>(null);

  const footerLinks = [
    { label: t("privacyPolicy"), action: "privacy" as const },
    { label: t("termsOfService"), action: "terms" as const },
  ];

  return (
    <>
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
              <Link
                to="/trust"
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                Trust &amp; Security
              </Link>
              {footerLinks.map((link) => (
                <button
                  key={link.action}
                  onClick={() => setLegalType(link.action)}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  {link.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </footer>
      <LegalModal open={legalType !== null} onClose={() => setLegalType(null)} type={legalType || "privacy"} />
    </>
  );
};

export default Footer;
