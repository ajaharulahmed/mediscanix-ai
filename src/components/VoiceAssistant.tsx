import { useState, useRef, useCallback, useEffect } from "react";
import { Mic, MicOff, Volume2, VolumeX, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/i18n/LanguageContext";
import { toast } from "sonner";

interface VoiceAssistantProps {
  reportContext: Record<string, any> | null;
  itemName: string;
}

const LANG_SPEECH_MAP: Record<string, string> = {
  en: "en-US", hi: "hi-IN", bn: "bn-IN", as: "as-IN",
  ta: "ta-IN", te: "te-IN", ml: "ml-IN", kn: "kn-IN",
  gu: "gu-IN", mr: "mr-IN", pa: "pa-IN", or: "or-IN",
  ur: "ur-PK", ne: "ne-NP", ar: "ar-SA", fr: "fr-FR",
  es: "es-ES", de: "de-DE", pt: "pt-BR", ja: "ja-JP",
  ko: "ko-KR", zh: "zh-CN",
};

const VoiceAssistant = ({ reportContext, itemName }: VoiceAssistantProps) => {
  const { language, t } = useLanguage();
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [answer, setAnswer] = useState("");
  const recognitionRef = useRef<any>(null);
  const synthRef = useRef(window.speechSynthesis);

  const speechLang = LANG_SPEECH_MAP[language] || "en-US";

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) recognitionRef.current.abort();
      synthRef.current.cancel();
    };
  }, []);

  const startListening = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Speech recognition not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = speechLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = async (event: any) => {
      const text = event.results[0][0].transcript;
      setTranscript(text);
      setListening(false);
      await askQuestion(text);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      setListening(false);
      if (event.error === "not-allowed") {
        toast.error("Microphone access denied. Please allow microphone access.");
      }
    };

    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    setTranscript("");
    setAnswer("");
    setListening(true);
    recognition.start();
  }, [speechLang, reportContext, language]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) recognitionRef.current.stop();
    setListening(false);
  }, []);

  const askQuestion = async (question: string) => {
    setProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke("voice-qa", {
        body: { question, reportContext: { ...reportContext, itemName }, language },
      });
      if (error) throw error;
      if (data?.error) { toast.error(data.error); return; }
      const ans = data?.answer || "Sorry, I could not answer that.";
      setAnswer(ans);
      speakAnswer(ans);
    } catch (e: any) {
      console.error("Voice QA error:", e);
      toast.error("Failed to get answer. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  const speakAnswer = (text: string) => {
    synthRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLang;
    utterance.rate = 0.95;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    synthRef.current.speak(utterance);
  };

  const stopSpeaking = () => {
    synthRef.current.cancel();
    setSpeaking(false);
  };

  if (!reportContext) return null;

  return (
    <div className="max-w-2xl mx-auto mt-6 mb-4">
      <div className="neu-card relative overflow-hidden">
        {/* Audio wave animation */}
        {(listening || speaking) && (
          <div className="absolute inset-0 pointer-events-none">
            <div className="flex items-center justify-center h-full gap-1 opacity-20">
              {Array.from({ length: 20 }).map((_, i) => (
                <div
                  key={i}
                  className="w-1 bg-primary rounded-full"
                  style={{
                    height: `${Math.random() * 60 + 10}%`,
                    animation: `pulse 0.${3 + (i % 5)}s ease-in-out infinite alternate`,
                    animationDelay: `${i * 0.05}s`,
                  }}
                />
              ))}
            </div>
          </div>
        )}

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-3">
            <Volume2 className="w-5 h-5 text-primary" />
            <h3 className="font-display font-bold text-foreground text-sm">
              {t("voiceAssistant") || "Voice Assistant"}
            </h3>
            <span className="text-xs text-muted-foreground ml-auto">
              {t("askAboutReport") || "Ask about this report"}
            </span>
          </div>

          {/* Transcript display */}
          {transcript && (
            <p className="text-xs text-muted-foreground mb-2 italic">
              🎙️ "{transcript}"
            </p>
          )}

          {/* Answer display */}
          {answer && (
            <div className="bg-accent/50 rounded-xl p-3 mb-3 text-sm text-foreground leading-relaxed">
              {answer}
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center justify-center gap-4">
            {processing ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                {t("analyzing") || "Analyzing..."}
              </div>
            ) : (
              <>
                <button
                  onClick={listening ? stopListening : startListening}
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${
                    listening
                      ? "bg-destructive text-destructive-foreground animate-pulse"
                      : "bg-primary text-primary-foreground hover:scale-110"
                  }`}
                  aria-label={listening ? "Stop listening" : "Start listening"}
                >
                  {listening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                </button>

                {speaking && (
                  <button
                    onClick={stopSpeaking}
                    className="w-10 h-10 rounded-full bg-muted flex items-center justify-center hover:scale-110 transition-transform"
                    aria-label="Stop speaking"
                  >
                    <VolumeX className="w-5 h-5 text-foreground" />
                  </button>
                )}
              </>
            )}
          </div>

          <p className="text-[10px] text-muted-foreground text-center mt-3">
            ⚠️ {t("aiDisclaimer") || "This is AI-generated guidance. Always consult your doctor."}
          </p>
        </div>
      </div>
    </div>
  );
};

export default VoiceAssistant;
