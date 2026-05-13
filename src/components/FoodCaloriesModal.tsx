import { useState } from "react";
import { ArrowLeft, Flame, Loader2, Search, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageContext";
import DownloadPdfButton from "./DownloadPdfButton";

interface Props { open: boolean; onClose: () => void }

interface FoodResult {
  food_name: string;
  portion?: string;
  calories_kcal: string;
  protein_g: string;
  carbs_g: string;
  fat_g: string;
  fiber_g?: string;
  sugar_g?: string;
  sodium_mg?: string;
  key_vitamins?: string;
  health_rating: string;
  best_time_to_eat?: string;
  benefits?: string;
  warnings?: string;
  disclaimer: string;
}

const LANG_LOCALE: Record<string, string> = { en:"en-US", hi:"hi-IN", bn:"bn-IN", ta:"ta-IN", te:"te-IN", kn:"kn-IN", ml:"ml-IN", mr:"mr-IN", gu:"gu-IN", pa:"pa-IN", ur:"ur-PK", as:"as-IN", or:"or-IN" };

const FoodCaloriesModal = ({ open, onClose }: Props) => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [food, setFood] = useState("");
  const [portion, setPortion] = useState("100g");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<FoodResult | null>(null);

  if (!open) return null;

  const analyze = async () => {
    if (!user) { toast.error(t("loginToSearch")); return; }
    if (!food.trim()) { toast.error("Enter a food name"); return; }
    setLoading(true); setResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("food-calories", {
        body: { food: food.trim(), portion: portion.trim() || "100g", language },
      });
      if (error || data?.error) {
        toast.error(data?.error || error?.message || "Failed");
        return;
      }
      setResult(data as FoodResult);
    } finally {
      setLoading(false);
    }
  };

  const speak = () => {
    if (!result) return;
    speechSynthesis.cancel();
    const txt = `${result.food_name}. Calories: ${result.calories_kcal}. Protein: ${result.protein_g}. Carbs: ${result.carbs_g}. Fat: ${result.fat_g}. ${result.benefits || ""}`;
    const u = new SpeechSynthesisUtterance(txt);
    u.lang = LANG_LOCALE[language] || "en-US";
    speechSynthesis.speak(u);
  };

  const rows = result ? [
    { label: "Portion", value: result.portion || portion },
    { label: "Calories", value: result.calories_kcal },
    { label: "Protein", value: result.protein_g },
    { label: "Carbs", value: result.carbs_g },
    { label: "Fat", value: result.fat_g },
    { label: "Fiber", value: result.fiber_g || "—" },
    { label: "Sugar", value: result.sugar_g || "—" },
    { label: "Sodium", value: result.sodium_mg || "—" },
    { label: "Vitamins/Minerals", value: result.key_vitamins || "—" },
    { label: "Health Rating", value: result.health_rating },
    { label: "Best Time to Eat", value: result.best_time_to_eat || "—" },
    { label: "Benefits", value: result.benefits || "—" },
  ] : [];

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col animate-fade-in">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-background/95 backdrop-blur-sm">
        <button onClick={onClose} className="capsule-btn p-2"><ArrowLeft className="w-5 h-5 text-muted-foreground" /></button>
        <Flame className="w-5 h-5 text-orange-500" />
        <h2 className="font-display font-bold text-foreground text-lg">Food Calories Analyzer</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="neu-card max-w-2xl mx-auto space-y-3">
          <p className="text-sm text-muted-foreground">Enter any food (junk food, dry fruits, dishes, snacks) to get AI-powered calorie & nutrition breakdown sourced from verified nutrition databases.</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input value={food} onChange={e => setFood(e.target.value)} onKeyDown={e => e.key === "Enter" && analyze()} placeholder="e.g. Pizza, Almonds, Samosa, Apple" className="neu-input flex-1" />
            <input value={portion} onChange={e => setPortion(e.target.value)} placeholder="100g / 1 cup / 1 piece" className="neu-input sm:w-40" />
            <button onClick={analyze} disabled={loading} className="capsule-btn-primary capsule-btn px-6 py-3 flex items-center gap-2 text-sm font-semibold">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Analyze
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {["Pizza","French Fries","Almonds","Cashew","Burger","Chocolate","Banana","Rice"].map(s => (
              <button key={s} onClick={() => { setFood(s); }} className="capsule-btn px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground">{s}</button>
            ))}
          </div>
        </div>

        {result && (
          <section className="max-w-2xl mx-auto animate-fade-in">
            <div className="neu-card">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
                    <Flame className="w-5 h-5 text-orange-500" /> {result.food_name}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">Health rating: <span className="font-semibold text-foreground">{result.health_rating}</span></p>
                </div>
                <div className="flex gap-2">
                  <DownloadPdfButton title={`Food Calories — ${result.food_name}`} rows={rows} warnings={result.warnings} />
                  <button onClick={speak} className="capsule-btn p-3"><Volume2 className="w-5 h-5 text-orange-500" /></button>
                </div>
              </div>

              <div className="space-y-2">
                {rows.map((r, i) => (
                  <div key={r.label} className="flex items-start gap-4 p-3 rounded-2xl bg-background animate-fade-in" style={{ animationDelay: `${i * 50}ms` }}>
                    <span className="text-sm font-semibold text-orange-600 whitespace-nowrap min-w-[140px]">{r.label}</span>
                    <span className="text-sm text-foreground">{r.value}</span>
                  </div>
                ))}
              </div>

              {result.warnings && (
                <div className="mt-4 p-3 rounded-2xl bg-destructive/10 text-sm text-destructive">⚠️ {result.warnings}</div>
              )}
              <p className="text-xs text-muted-foreground mt-4 text-center italic">{result.disclaimer}</p>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default FoodCaloriesModal;
