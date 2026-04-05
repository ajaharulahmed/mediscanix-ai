import { Dialog, DialogContent } from "@/components/ui/dialog";
import { X, Loader2 } from "lucide-react";
import { useState, useEffect, lazy, Suspense } from "react";

const MedicalReportAnalyzer = lazy(() => import("./MedicalReportAnalyzer"));
const PrescriptionReader = lazy(() => import("./PrescriptionReader"));
const SkinHairAnalyzer = lazy(() => import("./SkinHairAnalyzer"));
const SmartHealthChat = lazy(() => import("./SmartHealthChat"));

interface ToolModalProps {
  open: boolean;
  onClose: () => void;
  toolId: string | null;
}

const LoadingSpinner = () => (
  <div className="flex flex-col items-center justify-center py-20 gap-4">
    <div className="relative w-20 h-20">
      <div className="absolute inset-0 rounded-full border-4 border-primary/20" />
      <div className="absolute inset-0 rounded-full border-4 border-t-primary animate-spin" />
      <div className="absolute inset-2 rounded-full border-4 border-t-accent-foreground border-transparent animate-spin" style={{ animationDirection: "reverse", animationDuration: "0.8s" }} />
    </div>
    <p className="text-sm text-muted-foreground animate-pulse">Loading tool...</p>
  </div>
);

const ToolModal = ({ open, onClose, toolId }: ToolModalProps) => {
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

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl w-[95vw] max-h-[90vh] overflow-y-auto p-0 gap-0 bg-background border-border">
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 border-b border-border bg-background/95 backdrop-blur-sm">
          <h2 className="font-display font-bold text-foreground text-lg capitalize">
            {toolId?.replace("-", " ") || "Tool"}
          </h2>
          <button onClick={onClose} className="capsule-btn p-2">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>
        <div className="p-4">
          <Suspense fallback={<LoadingSpinner />}>
            {renderTool()}
          </Suspense>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ToolModal;
