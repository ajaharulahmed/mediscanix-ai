import { useEffect, useState } from "react";
import { ArrowLeft, Apple, Loader2, Search, Volume2, Heart, AlertTriangle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageContext";
import { Progress } from "@/components/ui/progress";
import DownloadPdfButton from "./DownloadPdfButton";

interface Props { open: boolean; onClose: () => void }

interface Nutrient { name: string; amount: string; percent_rda: number }
interface NutritionResult {
  item_name: string;
  category: string;
  serving: string;
  calories_kcal: string;
  protein_g: string;
  carbs_g: string;
  fat_g: string;
  fiber_g?: string;
  sugar_g?: string;
  vitamins: Nutrient[];
  minerals: Nutrient[];
  health_impact: string[];
  benefits: string[];
  side_effects: string[];
  best_time_to_eat: string;
  consumption_tips?: string;
  disclaimer: string;
}

const LANG_LOCALE: Record<string, string> = { en:"en-US", hi:"hi-IN", bn:"bn-IN", ta:"ta-IN", te:"te-IN", kn:"kn-IN", ml:"ml-IN", mr:"mr-IN", gu:"gu-IN", pa:"pa-IN", ur:"ur-PK", as:"as-IN", or:"or-IN" };

const NutritionGuideModal = ({ open, onClose }: Props) => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [item, setItem] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<NutritionResult | null>(null);

  useEffect(() => {
    if (!open) { setResult(null); setItem(""); }
  }, [open]);

  if (!open) return null;

  const analyze = async (override?: string) => {
    const query = (override ?? item).trim();
    if (!user) { toast.error(t("loginToSearch")); return; }
    if (!query) { toast.error(t("nutritionEnterItem")); return; }
    setLoading(true); setResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("nutrition-guide", {
        body: { item: query, language },
      });
      if (error || data?.error) {
        toast.error(data?.error || error?.message || "Failed");
        return;
      }
      setResult(data as NutritionResult);
    } finally {
      setLoading(false);
    }
  };

  const speak = () => {
    if (!result) return;
    speechSynthesis.cancel();
    const txt = `${result.item_name}. Calories: ${result.calories_kcal}. ${result.health_impact?.[0] || ""}. ${result.benefits?.[0] || ""}`;
    const u = new SpeechSynthesisUtterance(txt);
    u.lang = LANG_LOCALE[language] || "en-US";
    speechSynthesis.speak(u);
  };

  const macroRows = result ? [
    { label: t("nutritionServing"), value: result.serving },
    { label: t("nutritionCalories"), value: result.calories_kcal },
    { label: t("nutritionProtein"), value: result.protein_g },
    { label: t("nutritionCarbs"), value: result.carbs_g },
    { label: t("nutritionFat"), value: result.fat_g },
    { label: t("nutritionFiber"), value: result.fiber_g || "—" },
    { label: t("nutritionSugar"), value: result.sugar_g || "—" },
  ] : [];

  const pdfRows = result ? [
    ...macroRows,
    ...result.vitamins.map(v => ({ label: `Vitamin: ${v.name}`, value: `${v.amount} (${v.percent_rda}% RDA)` })),
    ...result.minerals.map(m => ({ label: `Mineral: ${m.name}`, value: `${m.amount} (${m.percent_rda}% RDA)` })),
    { label: t("nutritionBestTime"), value: result.best_time_to_eat },
    { label: t("nutritionBenefits"), value: result.benefits.join(" • ") },
    { label: t("nutritionSideEffects"), value: result.side_effects.join(" • ") },
  ] : [];

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col animate-fade-in">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-background/95 backdrop-blur-sm">
        <button onClick={onClose} className="capsule-btn p-2" aria-label={t("cancel")}><ArrowLeft className="w-5 h-5 text-muted-foreground" /></button>
        <Apple className="w-5 h-5 text-green-600" />
        <h2 className="font-display font-bold text-foreground text-lg">{t("dashNutritionGuide")}</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="neu-card max-w-3xl mx-auto space-y-3">
          <p className="text-sm text-muted-foreground">{t("nutritionIntro")}</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              value={item}
              onChange={e => setItem(e.target.value)}
              onKeyDown={e => e.key === "Enter" && analyze()}
              placeholder={t("nutritionPlaceholder")}
              className="neu-input flex-1"
              aria-label={t("nutritionPlaceholder")}
            />
            <button
              onClick={() => analyze()}
              disabled={loading}
              className="capsule-btn-primary capsule-btn px-6 py-3 flex items-center gap-2 text-sm font-semibold min-h-11"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              {loading ? t("analyzing") : t("search")}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {["Mango","Spinach","Apple","Banana","Carrot","Broccoli","Tomato","Orange"].map(s => (
              <button
                key={s}
                onClick={() => { setItem(s); analyze(s); }}
                className="capsule-btn px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
              >{s}</button>
            ))}
          </div>
        </div>

        {result && (
          <section className="max-w-5xl mx-auto animate-fade-in space-y-4">
            <div className="neu-card">
              <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                <div>
                  <h3 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-green-600" />
                    {result.item_name}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 capitalize">
                    {result.category} • {result.serving}
                  </p>
                </div>
                <div className="flex gap-2">
                  <DownloadPdfButton title={`Nutrition Guide — ${result.item_name}`} rows={pdfRows} />
                  <button onClick={speak} className="capsule-btn p-3 min-h-11 min-w-11" aria-label={t("readAloud")}>
                    <Volume2 className="w-5 h-5 text-green-600" />
                  </button>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {/* Macros table */}
                <div className="space-y-2">
                  <h4 className="font-semibold text-sm text-foreground mb-2">{t("nutritionMacros")}</h4>
                  {macroRows.map((r, i) => (
                    <div key={r.label} className="flex justify-between items-center p-3 rounded-2xl bg-background animate-fade-in" style={{ animationDelay: `${i * 40}ms` }}>
                      <span className="text-sm font-semibold text-green-700">{r.label}</span>
                      <span className="text-sm text-foreground">{r.value}</span>
                    </div>
                  ))}
                </div>

                {/* Visual analytics */}
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-sm text-foreground mb-2">{t("nutritionVitamins")} (% RDA)</h4>
                    <div className="space-y-3">
                      {result.vitamins.map(v => (
                        <div key={v.name} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-foreground">{v.name}</span>
                            <span className="text-muted-foreground">{v.amount} • {v.percent_rda}%</span>
                          </div>
                          <Progress value={Math.min(100, Math.max(0, v.percent_rda))} className="h-2" />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-foreground mb-2">{t("nutritionMinerals")} (% RDA)</h4>
                    <div className="space-y-3">
                      {result.minerals.map(m => (
                        <div key={m.name} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-foreground">{m.name}</span>
                            <span className="text-muted-foreground">{m.amount} • {m.percent_rda}%</span>
                          </div>
                          <Progress value={Math.min(100, Math.max(0, m.percent_rda))} className="h-2" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="neu-card">
                <h4 className="font-semibold text-sm text-foreground flex items-center gap-2 mb-3">
                  <Heart className="w-4 h-4 text-rose-500" /> {t("nutritionHealthImpact")}
                </h4>
                <ul className="space-y-2 text-sm text-foreground">
                  {result.health_impact.map((h, i) => (
                    <li key={i} className="flex gap-2"><span className="text-green-600">✓</span><span>{h}</span></li>
                  ))}
                </ul>
              </div>
              <div className="neu-card">
                <h4 className="font-semibold text-sm text-foreground flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-green-600" /> {t("nutritionBenefits")}
                </h4>
                <ul className="space-y-2 text-sm text-foreground">
                  {result.benefits.map((b, i) => (
                    <li key={i} className="flex gap-2"><span className="text-green-600">+</span><span>{b}</span></li>
                  ))}
                </ul>
              </div>
              <div className="neu-card">
                <h4 className="font-semibold text-sm text-foreground flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-4 h-4 text-amber-500" /> {t("nutritionSideEffects")}
                </h4>
                <ul className="space-y-2 text-sm text-foreground">
                  {result.side_effects.map((s, i) => (
                    <li key={i} className="flex gap-2"><span className="text-amber-600">!</span><span>{s}</span></li>
                  ))}
                </ul>
              </div>
              <div className="neu-card">
                <h4 className="font-semibold text-sm text-foreground mb-3">{t("nutritionBestPractices")}</h4>
                <p className="text-sm text-foreground"><span className="font-semibold text-green-700">{t("nutritionBestTime")}:</span> {result.best_time_to_eat}</p>
                {result.consumption_tips && (
                  <p className="text-sm text-foreground mt-2"><span className="font-semibold text-green-700">{t("nutritionTips")}:</span> {result.consumption_tips}</p>
                )}
              </div>
            </div>

            <p className="text-xs text-muted-foreground text-center italic">{result.disclaimer}</p>
          </section>
        )}
      </div>
    </div>
  );
};

export default NutritionGuideModal;
