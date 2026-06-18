import { useRef, useState } from "react";
import { Languages, Loader2 } from "lucide-react";
import { toast } from "sonner";

const QUICK_LANGS: { code: string; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "hi", label: "हिन्दी" },
  { code: "bn", label: "বাংলা" },
  { code: "as", label: "অসমীয়া" },
  { code: "ta", label: "தமிழ்" },
  { code: "te", label: "తెలుగు" },
  { code: "mr", label: "मराठी" },
];

interface TableTranslateBarProps {
  values: string[];
  baseLanguage?: string;
  activeLanguage: string;
  onLanguageChange: (lang: string, translated: string[]) => void;
}

const TableTranslateBar = ({ values, baseLanguage = "en", activeLanguage, onLanguageChange }: TableTranslateBarProps) => {
  const [busy, setBusy] = useState<string | null>(null);
  // Cache translations per language to avoid re-fetching
  const cache = useRef<Record<string, string[]>>({ [baseLanguage]: values });

  const switchTo = async (lang: string) => {
    if (lang === activeLanguage || busy) return;
    if (cache.current[lang]) {
      onLanguageChange(lang, cache.current[lang]);
      return;
    }
    if (lang === baseLanguage) {
      onLanguageChange(lang, values);
      return;
    }
    setBusy(lang);
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/translate-text`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ items: values, target: lang }),
      });
      if (!resp.ok) {
        toast.error("Translation failed");
        return;
      }
      const data = await resp.json();
      const translations: string[] = Array.isArray(data?.translations) ? data.translations : values;
      cache.current[lang] = translations;
      onLanguageChange(lang, translations);
    } catch {
      toast.error("Translation failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex items-center flex-wrap gap-1.5 mb-3 p-2 rounded-2xl bg-muted/40 border border-border/60">
      <Languages className="w-4 h-4 text-primary mr-1" />
      <span className="text-[11px] font-semibold text-muted-foreground mr-1">Translate:</span>
      {QUICK_LANGS.map((l) => {
        const active = l.code === activeLanguage;
        const loading = busy === l.code;
        return (
          <button
            key={l.code}
            onClick={() => switchTo(l.code)}
            disabled={!!busy}
            className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all flex items-center gap-1 ${
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-background text-foreground hover:bg-accent"
            } disabled:opacity-60`}
          >
            {loading && <Loader2 className="w-3 h-3 animate-spin" />}
            {l.label}
          </button>
        );
      })}
    </div>
  );
};

export default TableTranslateBar;
