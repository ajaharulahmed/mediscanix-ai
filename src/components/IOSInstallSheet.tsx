import { useState } from "react";
import { Smartphone, Share2, X } from "lucide-react";

interface IOSInstallSheetProps {
  open: boolean;
  onClose: () => void;
}

const IOSInstallSheet = ({ open, onClose }: IOSInstallSheetProps) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-md bg-card text-card-foreground rounded-3xl p-6 shadow-2xl border border-border"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2">
            <Smartphone className="w-6 h-6 text-primary" />
            <h3 className="font-display text-lg font-bold">Install on iPhone / iPad</h3>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1 rounded-full hover:bg-muted">
            <X className="w-5 h-5" />
          </button>
        </div>
        <ol className="space-y-3 text-sm">
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">1</span>
            <span>Open this page in <strong>Safari</strong> (not Chrome or in-app browsers).</span>
          </li>
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">2</span>
            <span>Tap the <Share2 className="inline w-4 h-4 mx-1" /> <strong>Share</strong> icon in the toolbar.</span>
          </li>
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">3</span>
            <span>Scroll and tap <strong>"Add to Home Screen"</strong>.</span>
          </li>
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">4</span>
            <span>Tap <strong>Add</strong> — MediScanix AI will appear on your home screen.</span>
          </li>
        </ol>
        <p className="mt-4 text-[11px] text-muted-foreground">
          This is AI-generated guidance. Always consult your doctor for medical advice.
        </p>
      </div>
    </div>
  );
};

export default IOSInstallSheet;
