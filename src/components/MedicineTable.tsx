import { useRef, useState, useMemo } from "react";
import { Volume2, Star, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import DownloadPdfButton from "@/components/DownloadPdfButton";
import TableTranslateBar from "@/components/TableTranslateBar";
import type { MedicineResult } from "@/hooks/useMedicineSearch";
import { useLanguage } from "@/i18n/LanguageContext";

const LANG_LOCALE: Record<string, string> = { en:"en-US", hi:"hi-IN", bn:"bn-IN", ta:"ta-IN", te:"te-IN", kn:"kn-IN", ml:"ml-IN", mr:"mr-IN", gu:"gu-IN", pa:"pa-IN", ur:"ur-PK", as:"as-IN", or:"or-IN", es:"es-ES", fr:"fr-FR", de:"de-DE", ar:"ar-SA", zh:"zh-CN", pt:"pt-BR" };

import iconDosage from "@/assets/icon-dosage-glass.png";
import iconTiming from "@/assets/icon-timing-watch.png";
import iconMethod from "@/assets/icon-method-thought.png";
import iconMeal from "@/assets/icon-meal-relation.png";
import iconRecovery from "@/assets/icon-recovery-tips.png";

interface MedicineTableProps {
  medicineName: string;
  result: MedicineResult;
  loading?: boolean;
}

const ROW_ICONS = [iconDosage, iconTiming, iconMethod, iconMeal, iconRecovery];

const MedicineTable = ({ medicineName, result, loading }: MedicineTableProps) => {
  const { t, language } = useLanguage();
  const captureRef = useRef<HTMLDivElement>(null);

  const baseRows = useMemo(() => [
    { label: t("dosage"), value: result.dosage },
    { label: t("timing"), value: result.timing },
    { label: t("method"), value: result.method },
    { label: t("mealRelation"), value: result.meal_relation },
    { label: t("recoveryTips"), value: result.recovery_tips },
  ], [t, result]);

  const [activeLang, setActiveLang] = useState<string>("en");
  const [rows, setRows] = useState(baseRows);
  const [tableWarning, setTableWarning] = useState<string | undefined>(result.warnings);

  // Reset rows when source result changes
  useMemo(() => { setRows(baseRows); setTableWarning(result.warnings); setActiveLang("en"); }, [baseRows, result.warnings]);

  const handleTranslate = (lang: string, translated: string[]) => {
    setActiveLang(lang);
    setRows(baseRows.map((r, i) => ({ ...r, value: translated[i] ?? r.value })));
  };

  const isEmptyResult = !loading && rows.every(r => !r.value || r.value === "N/A");

  const handleSpeak = () => {
    speechSynthesis.cancel();
    const text = rows.map(r => `${r.label}: ${r.value}`).join(". ");
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANG_LOCALE[language] || "en-US";
    const voices = speechSynthesis.getVoices();
    const match = voices.find(v => v.lang === utterance.lang) || voices.find(v => v.lang.startsWith(language));
    if (match) utterance.voice = match;
    speechSynthesis.speak(utterance);
    toast.success(t("readingAloud"));
  };

  const handleFavorite = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast.error(t("signInToSave"));
      return;
    }
    const { error } = await supabase.from("favorites").upsert({
      user_id: user.id,
      medicine_name: medicineName,
      ai_result: result as any,
    }, { onConflict: "user_id,medicine_name" });

    if (error) toast.error(t("failedToSave"));
    else toast.success(t("savedToFavorites"));
  };

  if (loading) {
    return (
      <section className="max-w-2xl mx-auto mb-12 animate-fade-in">
        <div className="neu-card">
          <div className="flex items-center gap-3 mb-6">
            <Loader2 className="w-5 h-5 text-primary animate-spin" />
            <span className="text-sm font-semibold text-primary">{t("searchingDatabases")}</span>
          </div>
          <Skeleton className="h-6 w-48 mb-4" />
          <Skeleton className="h-4 w-64 mb-6" />
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-start gap-4 p-4 rounded-2xl bg-background">
                <Skeleton className="h-8 w-8 rounded-xl" />
                <Skeleton className="h-4 w-[140px]" />
                <Skeleton className="h-4 flex-1" />
              </div>
            ))}
          </div>
          <Skeleton className="h-3 w-72 mx-auto mt-6" />
        </div>
      </section>
    );
  }

  if (isEmptyResult) {
    return (
      <section className="max-w-2xl mx-auto mb-12 animate-fade-in">
        <div className="neu-card flex flex-col items-center gap-4 py-10">
          <p className="text-destructive font-semibold text-center">{t("notRecognized")}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-2xl mx-auto mb-12 animate-fade-in">
      <TableTranslateBar
        values={[...baseRows.map(r => r.value || ""), result.warnings || ""]}
        baseLanguage="en"
        activeLanguage={activeLang}
        onLanguageChange={(lang, translated) => {
          setActiveLang(lang);
          setRows(baseRows.map((r, i) => ({ ...r, value: translated[i] ?? r.value })));
          setTableWarning(translated[baseRows.length] ?? result.warnings);
        }}
      />
      <div ref={captureRef} className="neu-card">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-display text-xl font-bold text-foreground">
              {t("aiAnalysisFor")} {medicineName}
            </h3>
            {result.description && (
              <p className="text-sm text-muted-foreground mt-1">{result.description}</p>
            )}
          </div>
          <div className="flex gap-2">
            <DownloadPdfButton title={`AI Analysis for ${medicineName}`} rows={rows} warnings={tableWarning} captureRef={captureRef} />
            <button onClick={handleFavorite} className="capsule-btn p-3 group" aria-label={t("save")}>
              <Star className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />
            </button>
            <button onClick={handleSpeak} className="capsule-btn p-3 group" aria-label={t("readAloud")}>
              <Volume2 className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {rows.map((row, i) => (
            <div key={row.label} className="flex items-start gap-4 p-4 rounded-2xl bg-background animate-fade-in" style={{ animationDelay: `${i * 80}ms` }}>
              <img
                src={ROW_ICONS[i]}
                alt={row.label}
                loading="lazy"
                width={32}
                height={32}
                className="w-8 h-8 object-contain rounded-xl shadow-md flex-shrink-0"
              />
              <span className="text-sm font-semibold text-primary whitespace-nowrap min-w-[120px]">{row.label}</span>
              <span className="text-sm text-foreground">{row.value}</span>
            </div>
          ))}
        </div>

        {tableWarning && (
          <div className="mt-4 p-3 rounded-2xl bg-destructive/10 text-sm text-destructive">
            ⚠️ {tableWarning}
          </div>
        )}

        <p className="text-xs text-muted-foreground mt-6 text-center">{t("sourceFooter")}</p>
      </div>
    </section>
  );
};

export default MedicineTable;
