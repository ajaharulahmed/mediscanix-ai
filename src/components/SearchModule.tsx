import { useState, useRef } from "react";
import { Camera, ImagePlus, Search, ScanLine, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface SearchModuleProps {
  onSearch: (medicine: string) => void;
  onImageAnalyze?: (file: File) => void;
  loading?: boolean;
}

const SUGGESTIONS = [
  "Paracetamol", "Amoxicillin", "Ibuprofen", "Cetirizine",
  "Metformin", "Omeprazole", "Azithromycin", "Pantoprazole",
];

const SearchModule = ({ onSearch, onImageAnalyze, loading }: SearchModuleProps) => {
  const [activeTab, setActiveTab] = useState<"camera" | "upload" | "text">("text");
  const [query, setQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const filteredSuggestions = query.length > 0
    ? SUGGESTIONS.filter(s => s.toLowerCase().includes(query.toLowerCase()))
    : [];

  const handleSubmit = () => {
    if (query.trim()) {
      onSearch(query.trim());
      setShowSuggestions(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setPendingFile(file);
    }
  };

  const handleAnalyze = () => {
    if (pendingFile && onImageAnalyze) {
      onImageAnalyze(pendingFile);
      // Don't clear preview so user can see what was analyzed
    } else if (pendingFile) {
      toast.info("Please log in to analyze images.");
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
    } catch (err) {
      console.error("Camera error:", err);
      // Fallback to file input with capture attribute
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
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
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

  const tabs = [
    { id: "camera" as const, label: "Camera", icon: Camera },
    { id: "upload" as const, label: "Photo", icon: ImagePlus },
    { id: "text" as const, label: "Search", icon: Search },
  ];

  return (
    <section className="max-w-2xl mx-auto mb-12">
      <div className="flex justify-center gap-3 mb-8">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              if (tab.id !== "camera") stopCamera();
              if (tab.id === "text") clearPreview();
            }}
            className={`capsule-btn px-6 py-3 flex items-center gap-2 text-sm font-semibold transition-all duration-200 ${
              activeTab === tab.id ? "capsule-btn-primary" : "text-muted-foreground"
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="neu-card">
        {activeTab === "camera" && (
          <div className="flex flex-col items-center gap-4 py-6">
            {previewUrl && !capturing ? (
              <>
                <img src={previewUrl} alt="Captured" className="w-full max-w-sm rounded-2xl shadow-lg" />
                <div className="flex gap-3">
                  <button
                    onClick={handleAnalyze}
                    disabled={loading}
                    className="capsule-btn-primary capsule-btn px-8 py-3 text-sm font-semibold flex items-center gap-2"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    {loading ? "Analyzing..." : "Analyze Medicine"}
                  </button>
                  <button onClick={clearPreview} className="capsule-btn px-6 py-3 text-sm font-semibold text-foreground">
                    Retake
                  </button>
                </div>
              </>
            ) : capturing ? (
              <>
                <video ref={videoRef} className="w-full max-w-sm rounded-2xl" autoPlay playsInline muted />
                <div className="flex gap-3">
                  <button onClick={capturePhoto} className="capsule-btn-primary capsule-btn px-8 py-3 text-sm font-semibold">
                    Capture
                  </button>
                  <button onClick={stopCamera} className="capsule-btn px-6 py-3 text-sm font-semibold text-foreground">
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="w-20 h-20 rounded-full bg-accent flex items-center justify-center animate-float">
                  <ScanLine className="w-10 h-10 text-primary" />
                </div>
                <p className="text-muted-foreground text-center">
                  Point your camera at medicine packaging or a prescription
                </p>
                <button onClick={openCamera} className="capsule-btn-primary capsule-btn px-8 py-3 text-sm font-semibold">
                  Open Camera
                </button>
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handleFileSelect}
                />
              </>
            )}
          </div>
        )}

        {activeTab === "upload" && (
          <div className="flex flex-col items-center gap-4 py-6">
            {previewUrl ? (
              <>
                <img src={previewUrl} alt="Selected" className="w-full max-w-sm rounded-2xl shadow-lg" />
                <div className="flex gap-3">
                  <button
                    onClick={handleAnalyze}
                    disabled={loading}
                    className="capsule-btn-primary capsule-btn px-8 py-3 text-sm font-semibold flex items-center gap-2"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    {loading ? "Analyzing..." : "Analyze Medicine"}
                  </button>
                  <button onClick={() => { clearPreview(); fileInputRef.current?.click(); }} className="capsule-btn px-6 py-3 text-sm font-semibold text-foreground">
                    Choose Another
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="w-20 h-20 rounded-full bg-accent flex items-center justify-center animate-float">
                  <ImagePlus className="w-10 h-10 text-primary" />
                </div>
                <p className="text-muted-foreground text-center">
                  Upload a photo of medicine or handwritten prescription
                </p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="capsule-btn-primary capsule-btn px-8 py-3 text-sm font-semibold"
                >
                  Choose File
                </button>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileSelect}
            />
          </div>
        )}

        {activeTab === "text" && (
          <div className="relative">
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={query}
                onChange={e => { setQuery(e.target.value); setShowSuggestions(true); }}
                onKeyDown={e => e.key === "Enter" && handleSubmit()}
                placeholder="Type a medicine name..."
                className="neu-input flex-1 text-foreground placeholder:text-muted-foreground"
              />
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="capsule-btn-primary capsule-btn px-6 py-3 flex items-center gap-2 text-sm font-semibold"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Search
              </button>
            </div>

            {showSuggestions && filteredSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 neu-card p-2 z-10 space-y-1">
                {filteredSuggestions.map(s => (
                  <button
                    key={s}
                    onClick={() => { setQuery(s); setShowSuggestions(false); onSearch(s); }}
                    className="w-full text-left px-4 py-2 rounded-full text-sm text-foreground hover:bg-accent transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default SearchModule;
