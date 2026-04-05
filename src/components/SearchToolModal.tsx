import { useState, useRef } from "react";
import { Camera, ImagePlus, Search, ScanLine, Loader2, Sparkles } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { X } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useMedicineSearch } from "@/hooks/useMedicineSearch";
import type { MedicineResult, FruitResult, VegetableResult } from "@/hooks/useMedicineSearch";
import MedicineTable from "./MedicineTable";
import FruitTable from "./FruitTable";
import VegetableTable from "./VegetableTable";
import VoiceAssistant from "./VoiceAssistant";
import type { SearchCategory } from "./CategorySelector";

interface SearchToolModalProps {
  open: boolean;
  onClose: () => void;
  category: SearchCategory;
  title: string;
}

const SUGGESTIONS: Record<SearchCategory, string[]> = {
  medicines: ["Paracetamol", "Amoxicillin", "Ibuprofen", "Cetirizine", "Metformin", "Omeprazole"],
  fruits: ["Apple", "Banana", "Mango", "Orange", "Grapes", "Watermelon"],
  vegetables: ["Spinach", "Broccoli", "Carrot", "Tomato", "Potato", "Onion"],
};

const SearchToolModal = ({ open, onClose, category, title }: SearchToolModalProps) => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { result, medicineName, loading, search, analyzeImage, activeCategory } = useMedicineSearch();

  const [activeTab, setActiveTab] = useState<"camera" | "upload" | "text">("text");
  const [query, setQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const suggestions = SUGGESTIONS[category];
  const filteredSuggestions = query.length > 0
    ? suggestions.filter(s => s.toLowerCase().includes(query.toLowerCase()))
    : [];

  const handleSearch = async (name: string) => {
    if (!user) {
      toast.error(t("loginToSearch"));
      return;
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("date_of_birth, weight, height, blood_group")
      .eq("user_id", user.id)
      .single();

    search(name, language, category, profile || undefined);
    await supabase.from("search_logs").insert({
      user_id: user.id,
      search_type: "text",
      query: `[${category}] ${name}`,
    });
  };

  const handleImageAnalyze = async () => {
    if (!pendingFile) return;
    if (!user) {
      toast.error(t("loginToAnalyze"));
      return;
    }
    analyzeImage(pendingFile, language);
    await supabase.from("search_logs").insert({
      user_id: user.id,
      search_type: "image",
      query: "Image upload",
    });
  };

  const handleSubmit = () => {
    if (query.trim()) {
      handleSearch(query.trim());
      setShowSuggestions(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPreviewUrl(URL.createObjectURL(file));
      setPendingFile(file);
    }
  };

  const clearPreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPendingFile(null);
  };

  const openCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      setCameraStream(stream);
      setCapturing(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      }, 100);
    } catch {
      cameraInputRef.current?.click();
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext("2d")?.drawImage(videoRef.current, 0, 0);
    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
        setPreviewUrl(URL.createObjectURL(blob));
        setPendingFile(file);
      }
      stopCamera();
    }, "image/jpeg", 0.9);
  };

  const stopCamera = () => {
    cameraStream?.getTracks().forEach(t => t.stop());
    setCameraStream(null);
    setCapturing(false);
  };

  const renderResult = () => {
    if (!loading && !result) return null;
    const emptyMedicine: MedicineResult = { dosage: "", timing: "", method: "", meal_relation: "", recovery_tips: "" };
    const emptyFruit: FruitResult = { best_time_to_eat: "", benefits: "", nutrients: "", usage: "" };
    const emptyVeg: VegetableResult = { consumption_method: "", key_benefits: "", nutrients: "", pro_tip: "" };

    switch (activeCategory) {
      case "fruits":
        return <FruitTable itemName={medicineName} result={(result as FruitResult) || emptyFruit} loading={loading} />;
      case "vegetables":
        return <VegetableTable itemName={medicineName} result={(result as VegetableResult) || emptyVeg} loading={loading} />;
      default:
        return <MedicineTable medicineName={medicineName} result={(result as MedicineResult) || emptyMedicine} loading={loading} />;
    }
  };

  const tabs = [
    { id: "text" as const, label: t("search"), icon: Search },
    { id: "camera" as const, label: t("camera"), icon: Camera },
    { id: "upload" as const, label: t("photo"), icon: ImagePlus },
  ];

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl w-[95vw] max-h-[90vh] overflow-y-auto p-0 gap-0 bg-background border-border">
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 border-b border-border bg-background/95 backdrop-blur-sm">
          <h2 className="font-display font-bold text-foreground text-lg">{title}</h2>
          <button onClick={onClose} className="capsule-btn p-2">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Tabs */}
          <div className="flex justify-center gap-3">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id !== "camera") stopCamera();
                  if (tab.id === "text") clearPreview();
                }}
                className={`capsule-btn px-5 py-2.5 flex items-center gap-2 text-sm font-semibold transition-all duration-200 ${
                  activeTab === tab.id ? "capsule-btn-primary" : "text-muted-foreground"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Text Search */}
          {activeTab === "text" && (
            <div className="neu-card">
              <div className="relative">
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={query}
                    onChange={e => { setQuery(e.target.value); setShowSuggestions(true); }}
                    onKeyDown={e => e.key === "Enter" && handleSubmit()}
                    placeholder={
                      category === "medicines" ? (t("typeMedicineName") || "Type medicine name...")
                      : category === "fruits" ? "Type fruit name..."
                      : "Type vegetable name..."
                    }
                    className="neu-input flex-1 text-foreground placeholder:text-muted-foreground"
                  />
                  <button onClick={handleSubmit} disabled={loading} className="capsule-btn-primary capsule-btn px-6 py-3 flex items-center gap-2 text-sm font-semibold">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    {t("search")}
                  </button>
                </div>
                {showSuggestions && filteredSuggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-2 neu-card p-2 z-10 space-y-1">
                    {filteredSuggestions.map(s => (
                      <button
                        key={s}
                        onClick={() => { setQuery(s); setShowSuggestions(false); handleSearch(s); }}
                        className="w-full text-left px-4 py-2 rounded-full text-sm text-foreground hover:bg-accent transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick suggestions */}
              <div className="flex flex-wrap gap-2 mt-4">
                {suggestions.slice(0, 4).map(s => (
                  <button
                    key={s}
                    onClick={() => { setQuery(s); handleSearch(s); }}
                    className="capsule-btn px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Camera */}
          {activeTab === "camera" && (
            <div className="neu-card flex flex-col items-center gap-4 py-6">
              {previewUrl && !capturing ? (
                <>
                  <img src={previewUrl} alt="Captured" className="w-full max-w-sm rounded-2xl shadow-lg" />
                  <div className="flex gap-3">
                    <button onClick={handleImageAnalyze} disabled={loading} className="capsule-btn-primary capsule-btn px-8 py-3 text-sm font-semibold flex items-center gap-2">
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      {loading ? t("analyzing") : t("analyzeMedicine")}
                    </button>
                    <button onClick={clearPreview} className="capsule-btn px-6 py-3 text-sm font-semibold text-foreground">
                      {t("retake")}
                    </button>
                  </div>
                </>
              ) : capturing ? (
                <>
                  <video ref={videoRef} className="w-full max-w-sm rounded-2xl" autoPlay playsInline muted />
                  <div className="flex gap-3">
                    <button onClick={capturePhoto} className="capsule-btn-primary capsule-btn px-8 py-3 text-sm font-semibold">{t("capture")}</button>
                    <button onClick={stopCamera} className="capsule-btn px-6 py-3 text-sm font-semibold text-foreground">{t("cancel")}</button>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 rounded-full bg-accent flex items-center justify-center animate-float">
                    <ScanLine className="w-10 h-10 text-primary" />
                  </div>
                  <p className="text-muted-foreground text-center">{t("pointCamera")}</p>
                  <button onClick={openCamera} className="capsule-btn-primary capsule-btn px-8 py-3 text-sm font-semibold">{t("openCamera")}</button>
                  <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileSelect} />
                </>
              )}
            </div>
          )}

          {/* Upload */}
          {activeTab === "upload" && (
            <div className="neu-card flex flex-col items-center gap-4 py-6">
              {previewUrl ? (
                <>
                  <img src={previewUrl} alt="Selected" className="w-full max-w-sm rounded-2xl shadow-lg" />
                  <div className="flex gap-3">
                    <button onClick={handleImageAnalyze} disabled={loading} className="capsule-btn-primary capsule-btn px-8 py-3 text-sm font-semibold flex items-center gap-2">
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      {loading ? t("analyzing") : t("analyzeMedicine")}
                    </button>
                    <button onClick={() => { clearPreview(); fileInputRef.current?.click(); }} className="capsule-btn px-6 py-3 text-sm font-semibold text-foreground">
                      {t("chooseAnother")}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 rounded-full bg-accent flex items-center justify-center animate-float">
                    <ImagePlus className="w-10 h-10 text-primary" />
                  </div>
                  <p className="text-muted-foreground text-center">{t("uploadPhoto")}</p>
                  <button onClick={() => fileInputRef.current?.click()} className="capsule-btn-primary capsule-btn px-8 py-3 text-sm font-semibold">{t("chooseFile")}</button>
                </>
              )}
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
            </div>
          )}

          {/* Results */}
          {(loading || result) && (
            <div className="mt-4">
              {renderResult()}
              {result && <VoiceAssistant reportContext={result as Record<string, any>} itemName={medicineName} />}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SearchToolModal;
