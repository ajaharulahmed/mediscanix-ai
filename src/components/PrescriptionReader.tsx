import { useState, useRef } from "react";
import { Camera, ImagePlus, FileText, Loader2, Sparkles, AlertTriangle, Pill, Clock, CalendarDays, ChevronDown, ChevronUp, User, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import VoiceAssistant from "./VoiceAssistant";

interface Medicine {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  timing: string;
  purpose: string;
  precautions: string;
}

interface PrescriptionResult {
  raw_text: string;
  doctor_name: string | null;
  patient_name: string | null;
  date: string | null;
  medicines: Medicine[];
  additional_instructions: string;
  confidence: string;
  disclaimer: string;
  error_message?: string;
}

const PrescriptionReader = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PrescriptionResult | null>(null);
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

  const analyzePrescription = async () => {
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

      const { data, error } = await supabase.functions.invoke("prescription-ocr", {
        body: { imageBase64: base64, language },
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
          search_type: "prescription_ocr",
          query: "Prescription OCR Analysis",
        });
      } else {
        throw new Error(data?.error || "Analysis failed");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to analyze prescription");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="max-w-2xl mx-auto mb-8">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full neu-card flex items-center justify-between px-6 py-4 cursor-pointer hover:shadow-lg transition-shadow"
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl">🧾</span>
          <div className="text-left">
            <h3 className="font-bold text-foreground">{t("prescriptionReader") || "Prescription Reader (OCR)"}</h3>
            <p className="text-xs text-muted-foreground">{t("prescriptionDesc") || "Upload doctor's handwriting for AI-powered text extraction"}</p>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-5 h-5 text-muted-foreground" /> : <ChevronDown className="w-5 h-5 text-muted-foreground" />}
      </button>

      {expanded && (
        <div className="neu-card mt-3 p-6 space-y-6">
          {/* Upload area */}
          {previewUrl ? (
            <div className="flex flex-col items-center gap-4">
              <img src={previewUrl} alt="Prescription" className="w-full max-w-sm rounded-2xl shadow-lg" />
              <div className="flex gap-3">
                <button
                  onClick={analyzePrescription}
                  disabled={loading}
                  className="capsule-btn-primary capsule-btn px-8 py-3 text-sm font-semibold flex items-center gap-2"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {loading ? (t("analyzing") || "Analyzing...") : (t("readPrescription") || "Read Prescription")}
                </button>
                <button onClick={clearPreview} className="capsule-btn px-6 py-3 text-sm font-semibold text-foreground">
                  {t("chooseAnother") || "Choose Another"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="w-16 h-16 rounded-full bg-accent flex items-center justify-center animate-float">
                <FileText className="w-8 h-8 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground text-center">
                {t("uploadPrescriptionPrompt") || "Upload or capture a photo of your prescription"}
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
              {/* Header info */}
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="space-y-1">
                  {result.doctor_name && (
                    <p className="text-sm text-foreground flex items-center gap-2">
                      <Stethoscope className="w-4 h-4 text-primary" /> Dr. {result.doctor_name}
                    </p>
                  )}
                  {result.patient_name && (
                    <p className="text-sm text-muted-foreground flex items-center gap-2">
                      <User className="w-4 h-4 text-muted-foreground" /> {result.patient_name}
                    </p>
                  )}
                  {result.date && (
                    <p className="text-sm text-muted-foreground flex items-center gap-2">
                      <CalendarDays className="w-4 h-4 text-muted-foreground" /> {result.date}
                    </p>
                  )}
                </div>
                <span className={`capsule-btn px-3 py-1 text-xs font-semibold ${
                  result.confidence === "high" ? "bg-accent text-primary" :
                  result.confidence === "medium" ? "bg-accent text-foreground" :
                  "bg-destructive/10 text-destructive"
                }`}>
                  {result.confidence} {t("confidence")}
                </span>
              </div>

              {/* Raw text */}
              {result.raw_text && (
                <details className="group">
                   <summary className="text-sm font-semibold text-muted-foreground cursor-pointer flex items-center gap-2">
                     <FileText className="w-4 h-4" /> {t("extractedRawText")}
                  </summary>
                  <div className="mt-2 p-3 rounded-xl bg-accent/50 text-xs text-foreground whitespace-pre-wrap font-mono">
                    {result.raw_text}
                  </div>
                </details>
              )}

              {/* Medicines */}
              {result.medicines?.length > 0 && (
                <div className="space-y-3">
                   <h5 className="font-semibold text-foreground text-sm flex items-center gap-2">
                     <Pill className="w-4 h-4 text-primary" /> {t("medicinesFound")} ({result.medicines.length})
                   </h5>
                  {result.medicines.map((med, i) => (
                    <div key={i} className="p-4 rounded-2xl bg-accent/30 border border-border space-y-2">
                      <h6 className="font-bold text-foreground flex items-center gap-2">
                        <Pill className="w-4 h-4 text-primary" /> {med.name}
                        {med.dosage && <span className="text-xs text-muted-foreground font-normal">({med.dosage})</span>}
                      </h6>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {med.frequency && (
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Clock className="w-3.5 h-3.5 text-primary" /> {med.frequency}
                          </div>
                        )}
                        {med.duration && (
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <CalendarDays className="w-3.5 h-3.5 text-primary" /> {med.duration}
                          </div>
                        )}
                      </div>
                      {med.timing && <p className="text-xs text-muted-foreground">⏰ {med.timing}</p>}
                      {med.purpose && <p className="text-xs text-foreground">💊 {med.purpose}</p>}
                      {med.precautions && (
                        <p className="text-xs text-destructive flex items-start gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" /> {med.precautions}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Additional instructions */}
              {result.additional_instructions && (
                <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20">
                  <h5 className="font-semibold text-primary text-sm mb-1">{t("additionalInstructions")}</h5>
                  <p className="text-sm text-foreground">{result.additional_instructions}</p>
                </div>
              )}

              {/* Disclaimer */}
              <p className="text-xs text-muted-foreground italic text-center">
                {result.disclaimer || "This is AI-generated guidance. Always follow your doctor's specific instructions."}
              </p>

              <VoiceAssistant reportContext={result as unknown as Record<string, any>} itemName="Prescription" />
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default PrescriptionReader;
