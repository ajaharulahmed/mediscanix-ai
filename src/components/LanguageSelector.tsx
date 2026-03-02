import { X, Globe } from "lucide-react";

interface LanguageSelectorProps {
  open: boolean;
  onClose: () => void;
  currentLanguage: string;
  onSelect: (lang: string) => void;
}

const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "hi", name: "हिन्दी (Hindi)" },
  { code: "bn", name: "বাংলা (Bengali)" },
  { code: "ta", name: "தமிழ் (Tamil)" },
  { code: "te", name: "తెలుగు (Telugu)" },
  { code: "mr", name: "मराठी (Marathi)" },
  { code: "gu", name: "ગુજરાતી (Gujarati)" },
  { code: "ur", name: "اردو (Urdu)" },
];

const LanguageSelector = ({ open, onClose, currentLanguage, onSelect }: LanguageSelectorProps) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center">
      <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
      <div className="relative neu-card w-full max-w-sm mx-4 animate-fade-in">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-primary" />
            <h2 className="font-display text-xl font-bold text-foreground">Language</h2>
          </div>
          <button onClick={onClose} className="capsule-btn p-2">
            <X className="w-4 h-4 text-foreground" />
          </button>
        </div>

        <div className="space-y-2">
          {LANGUAGES.map(lang => (
            <button
              key={lang.code}
              onClick={() => { onSelect(lang.code); onClose(); }}
              className={`w-full text-left px-4 py-3 rounded-2xl text-sm font-medium transition-colors ${
                currentLanguage === lang.code
                  ? "bg-primary text-primary-foreground"
                  : "bg-background text-foreground hover:bg-accent"
              }`}
            >
              {lang.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LanguageSelector;
