import { useRef, useState } from "react";
import { Languages, Loader2, RefreshCw, AlertCircle, ShieldCheck } from "lucide-react";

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
  const [failed, setFailed] = useState<string | null>(null);
  const cache = useRef<Record<string, string[]>>({ [baseLanguage]: values });

  const fetchLang = async (lang: string) => {
    setBusy(lang);
    setFailed(null);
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
      if (!resp.ok) throw new Error("bad response");
      const data = await resp.json();
      const translations: string[] = Array.isArray(data?.translations) ? data.translations : values;
      cache.current[lang] = translations;
      onLanguageChange(lang, translations);
    } catch {
      setFailed(lang);
    } finally {
      setBusy(null);
    }
  };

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
    await fetchLang(lang);
  };

  const currentLabel = QUICK_LANGS.find((l) => l.code === (busy || failed))?.label;

  return (
    <div className="mb-3 p-2 rounded-2xl bg-muted/40 border border-border/60">
      <div className="flex items-center flex-wrap gap-1.5">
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

      {busy && (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Loader2 className="w-3 h-3 animate-spin text-primary" />
          <span>Translating to {currentLabel}… AI translation, please verify before clinical use.</span>
        </div>
      )}

      {!busy && failed && (
        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-red-600 dark:text-red-400">
          <span className="flex items-center gap-1.5">
            <AlertCircle className="w-3 h-3" />
            Translation to {currentLabel} failed.
          </span>
          <button
            onClick={() => fetchLang(failed)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary text-primary-foreground font-semibold"
          >
            <RefreshCw className="w-3 h-3" /> Retry
          </button>
        </div>
      )}

      {!busy && !failed && activeLanguage !== baseLanguage && (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <ShieldCheck className="w-3 h-3 text-emerald-500" />
          <span>AI-translated. Always verify medical terms with your doctor.</span>
        </div>
      )}
    </div>
  );
};

export default TableTranslateBar;
