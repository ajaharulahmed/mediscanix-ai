import { useState, useRef } from "react";
import { Camera, ImagePlus, ScanLine, Loader2, Sparkles, AlertTriangle, CheckCircle2, XCircle, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import VoiceAssistant from "./VoiceAssistant";

type ReportType = "xray" | "mri" | "ct_scan" | "blood_report" | "general";

interface Finding {
  area: string;
  observation: string;
  status: "normal" | "abnormal" | "borderline" | string;
}

interface ReportResult {
  report_type: string;
  body_region: string;
  findings: Finding[];
  summary: string;
  areas_of_concern: string[];
  recommendations: string[];
  confidence: string;
  disclaimer: string;
  error_message?: string;
}

const MedicalReportAnalyzer = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();

  const REPORT_TYPES: { id: ReportType; label: string; emoji: string }[] = [
    { id: "xray", label: t("xray"), emoji: "🩻" },
    { id: "mri", label: t("mri"), emoji: "🧠" },
    { id: "ct_scan", label: t("ctScan"), emoji: "📡" },
    { id: "blood_report", label: t("bloodReport"), emoji: "🩸" },
    { id: "general", label: t("general"), emoji: "📋" },
  ];


  const [reportType, setReportType] = useState<ReportType>("general");
  const { user } = useAuth();
  const [reportType, setReportType] = useState<ReportType>("general");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ReportResult | null>(null);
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

  const analyzeReport = async () => {
    if (!user) {
      toast.error(t("loginToAnalyze"));
      return;
    }
    if (!pendingFile) return;

    setLoading(true);
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result.split(",")[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(pendingFile);
      });

      const { data, error } = await supabase.functions.invoke("medical-report-analyze", {
        body: { imageBase64: base64, reportType, language },
      });

      if (error) throw error;

      if (data?.data?.error_message) {
        toast.error(data.data.error_message);
        setResult(null);
      } else if (data?.success) {
        setResult(data.data);
        setExpanded(true);
        await supabase.from("search_logs").insert({
          user_id: user.id,
          search_type: "medical_report",
          query: `[${reportType}] Medical Report Analysis`,
        });
      } else {
        throw new Error(data?.error || "Analysis failed");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to analyze report");
    } finally {
      setLoading(false);
    }
  };

  const statusIcon = (status: string) => {
    if (status === "normal") return <CheckCircle2 className="w-4 h-4 text-primary" />;
    if (status === "abnormal") return <XCircle className="w-4 h-4 text-destructive" />;
    return <AlertTriangle className="w-4 h-4 text-accent-foreground" />;
  };

  return (
    <section className="max-w-2xl mx-auto mb-8">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full neu-card flex items-center justify-between px-6 py-4 cursor-pointer hover:shadow-lg transition-shadow"
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl">🩻</span>
          <div className="text-left">
            <h3 className="font-bold text-foreground">{t("medicalReportAnalyzer") || "Medical Report Analyzer"}</h3>
            <p className="text-xs text-muted-foreground">{t("medicalReportDesc") || "Upload X-Ray, MRI, CT Scan, or Blood Reports for AI analysis"}</p>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-5 h-5 text-muted-foreground" /> : <ChevronDown className="w-5 h-5 text-muted-foreground" />}
      </button>

      {expanded && (
        <div className="neu-card mt-3 p-6 space-y-6">
          {/* Report type selector */}
          <div className="flex flex-wrap gap-2 justify-center">
            {REPORT_TYPES.map(rt => (
              <button
                key={rt.id}
                onClick={() => setReportType(rt.id)}
                className={`capsule-btn px-4 py-2 text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  reportType === rt.id ? "capsule-btn-primary" : "text-muted-foreground"
                }`}
              >
                <span>{rt.emoji}</span>
                {rt.label}
              </button>
            ))}
          </div>

          {/* Upload area */}
          {previewUrl ? (
            <div className="flex flex-col items-center gap-4">
              <img src={previewUrl} alt="Report" className="w-full max-w-sm rounded-2xl shadow-lg" />
              <div className="flex gap-3">
                <button
                  onClick={analyzeReport}
                  disabled={loading}
                  className="capsule-btn-primary capsule-btn px-8 py-3 text-sm font-semibold flex items-center gap-2"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {loading ? (t("analyzing") || "Analyzing...") : (t("analyzeReport") || "Analyze Report")}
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
              <p className="text-sm text-muted-foreground text-center">
                {t("uploadReportPrompt") || "Upload or capture a medical report image"}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="capsule-btn-primary capsule-btn px-6 py-3 text-sm font-semibold flex items-center gap-2"
                >
                  <ImagePlus className="w-4 h-4" />
                  {t("chooseFile") || "Choose File"}
                </button>
                <button
                  onClick={() => cameraInputRef.current?.click()}
                  className="capsule-btn px-6 py-3 text-sm font-semibold text-foreground flex items-center gap-2"
                >
                  <Camera className="w-4 h-4" />
                  {t("camera") || "Camera"}
                </button>
              </div>
            </div>
          )}

          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
          <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileSelect} />

          {/* Results */}
          {result && (
            <div className="space-y-4 animate-fade-in">
              {/* Header */}
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h4 className="font-bold text-foreground text-lg">{result.report_type}</h4>
                  <p className="text-sm text-muted-foreground">{result.body_region}</p>
                </div>
                <span className={`capsule-btn px-3 py-1 text-xs font-semibold ${
                  result.confidence === "high" ? "bg-accent text-primary" :
                  result.confidence === "medium" ? "bg-accent text-foreground" :
                  "bg-destructive/10 text-destructive"
                }`}>
                 {result.confidence} {t("confidence")}
                </span>
              </div>

              {/* Summary */}
              <div className="p-4 rounded-2xl bg-accent/50">
                <p className="text-sm text-foreground">{result.summary}</p>
              </div>

              {/* Findings table */}
              {result.findings?.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 px-3 text-muted-foreground font-medium">{t("status")}</th>
                        <th className="text-left py-2 px-3 text-muted-foreground font-medium">{t("area")}</th>
                        <th className="text-left py-2 px-3 text-muted-foreground font-medium">{t("observation")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.findings.map((f, i) => (
                        <tr key={i} className="border-b border-border/50">
                          <td className="py-2 px-3">{statusIcon(f.status)}</td>
                          <td className="py-2 px-3 font-medium text-foreground">{f.area}</td>
                          <td className="py-2 px-3 text-muted-foreground">{f.observation}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Areas of concern */}
              {result.areas_of_concern?.length > 0 && (
                <div className="p-4 rounded-2xl bg-destructive/10 border border-destructive/20">
                   <h5 className="font-semibold text-destructive text-sm mb-2 flex items-center gap-2">
                     <AlertTriangle className="w-4 h-4" />
                     {t("areasOfConcern")}
                   </h5>
                  <ul className="list-disc list-inside text-sm text-foreground space-y-1">
                    {result.areas_of_concern.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </div>
              )}

              {/* Recommendations */}
              {result.recommendations?.length > 0 && (
                <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20">
                  <h5 className="font-semibold text-primary text-sm mb-2">{t("recommendations")}</h5>
                  <ul className="list-disc list-inside text-sm text-foreground space-y-1">
                    {result.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
              )}

              {/* Disclaimer */}
              <p className="text-xs text-muted-foreground italic text-center">
                {result.disclaimer || "This is AI-generated guidance. Always consult your doctor for medical advice."}
              </p>

              {/* Voice Assistant for follow-up */}
              <VoiceAssistant reportContext={result as unknown as Record<string, any>} itemName={result.report_type} />
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default MedicalReportAnalyzer;
