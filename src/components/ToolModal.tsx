import { lazy, Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

const MedicalReportAnalyzer = lazy(() => import("./MedicalReportAnalyzer"));
const PrescriptionReader = lazy(() => import("./PrescriptionReader"));
const SkinHairAnalyzer = lazy(() => import("./SkinHairAnalyzer"));
const SmartHealthChat = lazy(() => import("./SmartHealthChat"));

interface ToolModalProps {
  open: boolean;
  onClose: () => void;
  toolId: string | null;
}

const TOOL_TITLE_KEYS: Record<string, string> = {
  "medical-report": "dashMedicalReport",
  "prescription": "dashPrescription",
  "skin-hair": "dashSkinHair",
  "health-chat": "dashHealthChat",
};

const LoadingSpinner = () => {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="relative w-20 h-20">
        <div className="absolute inset-0 rounded-full border-4 border-primary/20" />
        <div className="absolute inset-0 rounded-full border-4 border-t-primary animate-spin" />
        <div className="absolute inset-2 rounded-full border-4 border-t-accent-foreground border-transparent animate-spin" style={{ animationDirection: "reverse", animationDuration: "0.8s" }} />
      </div>
      <p className="text-sm text-muted-foreground animate-pulse">{t("loadingText")}</p>
    </div>
  );
};

const ToolModal = ({ open, onClose, toolId }: ToolModalProps) => {
  const { t } = useLanguage();

  if (!open || !toolId) return null;

  const renderTool = () => {
    switch (toolId) {
      case "medical-report":
        return <MedicalReportAnalyzer />;
      case "prescription":
        return <PrescriptionReader />;
      case "skin-hair":
        return <SkinHairAnalyzer />;
      case "health-chat":
        return <SmartHealthChat />;
      default:
        return null;
    }
  };

  const titleKey = TOOL_TITLE_KEYS[toolId] || "";
  const title = titleKey ? t(titleKey as any) : toolId.replace("-", " ");

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col animate-fade-in">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-background/95 backdrop-blur-sm">
        <button onClick={onClose} className="capsule-btn p-2">
          <ArrowLeft className="w-5 h-5 text-muted-foreground" />
        </button>
        <h2 className="font-display font-bold text-foreground text-lg">{title}</h2>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        <Suspense fallback={<LoadingSpinner />}>
          {renderTool()}
        </Suspense>
      </div>
    </div>
  );
};

export default ToolModal;
