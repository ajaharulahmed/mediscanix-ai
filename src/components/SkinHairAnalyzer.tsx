import { useState, useRef } from "react";
import { Camera, ImagePlus, ScanLine, Loader2, Sparkles, AlertTriangle, ChevronDown, ChevronUp, Heart, Scissors } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import VoiceAssistant from "./VoiceAssistant";

type AnalysisType = "skin" | "hair" | "nail" | "general";

interface Observation {
  feature: string;
  description: string;
  severity: string;
}

interface SkinHairResult {
  condition_type: string;
  affected_area: string;
  observations: Observation[];
  possible_conditions: string[];
  care_recommendations: string[];
  when_to_see_doctor: string;
  home_remedies: string[];
  confidence: string;
  disclaimer: string;
  error_message?: string;
}

const SkinHairAnalyzer = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();

  const ANALYSIS_TYPES: { id: AnalysisType; label: string; emoji: string }[] = [
    { id: "skin", label: t("skin"), emoji: "🧴" },
    { id: "hair", label: t("hairScalp"), emoji: "💇" },
    { id: "nail", label: t("nails"), emoji: "💅" },
    { id: "general", label: t("general"), emoji: "🔍" },
  ];


  const [analysisType, setAnalysisType] = useState<AnalysisType>("skin");
  const { user } = useAuth();
  const [analysisType, setAnalysisType] = useState<AnalysisType>("skin");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SkinHairResult | null>(null);
  const [expanded, setExpanded] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPreviewUrl(URL.createObjectURL(file));
      setPendingFile(file);
      setResult(null);
    }
  };

  const clearPreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPendingFile(null);
    setResult(null);
  };

  const analyze = async () => {
    if (!user) { toast.error(t("loginToAnalyze")); return; }
    if (!pendingFile) return;

    setLoading(true);
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve((reader.result as string).split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(pendingFile);
      });

      const { data, error } = await supabase.functions.invoke("skin-hair-analyze", {
        body: { imageBase64: base64, analysisType, language },
      });

      if (error) throw error;

      if (data?.data?.error_message) {
        toast.error(data.data.error_message);
        setResult(null);
      } else if (data?.success) {
        setResult(data.data);
        await supabase.from("search_logs").insert({
          user_id: user.id,
          search_type: "skin_hair",
          query: `[${analysisType}] Skin & Hair Analysis`,
        });
      } else {
        throw new Error(data?.error || "Analysis failed");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to analyze");
    } finally {
      setLoading(false);
    }
  };

  const severityColor = (severity: string) => {
    if (severity === "normal" || severity === "mild") return "text-primary";
    if (severity === "severe") return "text-destructive";
    return "text-accent-foreground";
  };

  return (
    <section className="max-w-2xl mx-auto mb-8">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full neu-card flex items-center justify-between px-6 py-4 cursor-pointer hover:shadow-lg transition-shadow"
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl">🙎‍♀️</span>
          <div className="text-left">
            <h3 className="font-bold text-foreground">{t("skinHairAI") || "Skin & Hair AI"}</h3>
            <p className="text-xs text-muted-foreground">{t("skinHairDesc") || "Analyze skin, hair, or nail conditions with AI"}</p>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-5 h-5 text-muted-foreground" /> : <ChevronDown className="w-5 h-5 text-muted-foreground" />}
      </button>

      {expanded && (
        <div className="neu-card mt-3 p-6 space-y-6">
          {/* Type selector */}
          <div className="flex flex-wrap gap-2 justify-center">
            {ANALYSIS_TYPES.map(at => (
              <button
                key={at.id}
                onClick={() => setAnalysisType(at.id)}
                className={`capsule-btn px-4 py-2 text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  analysisType === at.id ? "capsule-btn-primary" : "text-muted-foreground"
                }`}
              >
                <span>{at.emoji}</span>{at.label}
              </button>
            ))}
          </div>

          {/* Upload */}
          {previewUrl ? (
            <div className="flex flex-col items-center gap-4">
              <img src={previewUrl} alt="Photo" className="w-full max-w-sm rounded-2xl shadow-lg" />
              <div className="flex gap-3">
                <button onClick={analyze} disabled={loading} className="capsule-btn-primary capsule-btn px-8 py-3 text-sm font-semibold flex items-center gap-2">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {loading ? (t("analyzing") || "Analyzing...") : (t("analyzeSkin") || "Analyze")}
                </button>
                <button onClick={clearPreview} className="capsule-btn px-6 py-3 text-sm font-semibold text-foreground">
                  {t("chooseAnother") || "Choose Another"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="w-16 h-16 rounded-full bg-accent flex items-center justify-center animate-float">
                <ScanLine className="w-8 h-8 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground text-center">{t("uploadSkinPrompt") || "Upload a clear photo of the affected area"}</p>
              <div className="flex gap-3">
                <button onClick={() => fileInputRef.current?.click()} className="capsule-btn-primary capsule-btn px-6 py-3 text-sm font-semibold flex items-center gap-2">
                  <ImagePlus className="w-4 h-4" />{t("chooseFile") || "Choose File"}
                </button>
                <button onClick={() => cameraInputRef.current?.click()} className="capsule-btn px-6 py-3 text-sm font-semibold text-foreground flex items-center gap-2">
                  <Camera className="w-4 h-4" />{t("camera") || "Camera"}
                </button>
              </div>
            </div>
          )}

          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
          <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileSelect} />

          {/* Results */}
          {result && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h4 className="font-bold text-foreground text-lg">{result.condition_type}</h4>
                  <p className="text-sm text-muted-foreground">{result.affected_area}</p>
                </div>
                <span className={`capsule-btn px-3 py-1 text-xs font-semibold ${
                  result.confidence === "high" ? "bg-accent text-primary" :
                  result.confidence === "medium" ? "bg-accent text-foreground" :
                  "bg-destructive/10 text-destructive"
                }`}>
                   {result.confidence} {t("confidence")}
                </span>
              </div>

              {/* Observations */}
              {result.observations?.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                         <th className="text-left py-2 px-3 text-muted-foreground font-medium">{t("feature")}</th>
                         <th className="text-left py-2 px-3 text-muted-foreground font-medium">{t("observation")}</th>
                         <th className="text-left py-2 px-3 text-muted-foreground font-medium">{t("severity")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.observations.map((o, i) => (
                        <tr key={i} className="border-b border-border/50">
                          <td className="py-2 px-3 font-medium text-foreground">{o.feature}</td>
                          <td className="py-2 px-3 text-muted-foreground">{o.description}</td>
                          <td className={`py-2 px-3 font-semibold capitalize ${severityColor(o.severity)}`}>{o.severity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Possible conditions */}
              {result.possible_conditions?.length > 0 && (
                <div className="p-4 rounded-2xl bg-accent/50">
                  <h5 className="font-semibold text-foreground text-sm mb-2">{t("possibleConditions")}</h5>
                  <div className="flex flex-wrap gap-2">
                    {result.possible_conditions.map((c, i) => (
                      <span key={i} className="capsule-btn px-3 py-1 text-xs bg-background text-foreground">{c}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Care recommendations */}
              {result.care_recommendations?.length > 0 && (
                <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20">
                   <h5 className="font-semibold text-primary text-sm mb-2 flex items-center gap-2">
                     <Heart className="w-4 h-4" /> {t("careRecommendations")}
                   </h5>
                  <ul className="list-disc list-inside text-sm text-foreground space-y-1">
                    {result.care_recommendations.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
              )}

              {/* Home remedies */}
              {result.home_remedies?.length > 0 && (
                <div className="p-4 rounded-2xl bg-accent/50">
                   <h5 className="font-semibold text-foreground text-sm mb-2 flex items-center gap-2">
                     <Scissors className="w-4 h-4" /> {t("homeRemedies")}
                   </h5>
                  <ul className="list-disc list-inside text-sm text-foreground space-y-1">
                    {result.home_remedies.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
              )}

              {/* When to see doctor */}
              {result.when_to_see_doctor && (
                <div className="p-4 rounded-2xl bg-destructive/10 border border-destructive/20">
                   <h5 className="font-semibold text-destructive text-sm mb-2 flex items-center gap-2">
                     <AlertTriangle className="w-4 h-4" /> {t("whenToSeeDoctor")}
                   </h5>
                  <p className="text-sm text-foreground">{result.when_to_see_doctor}</p>
                </div>
              )}

              <p className="text-xs text-muted-foreground italic text-center">
                {result.disclaimer || "This is AI-generated guidance. Always consult a dermatologist for medical advice."}
              </p>

              <VoiceAssistant reportContext={result as unknown as Record<string, any>} itemName={result.condition_type} />
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default SkinHairAnalyzer;
