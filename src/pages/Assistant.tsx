import { Helmet } from "react-helmet-async";
import { useEffect, useRef, useState } from "react";
import { Send, Sparkles, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import V6Header from "@/components/V6Header";
import Footer from "@/components/Footer";
import FloatingSOS from "@/components/FloatingSOS";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type Msg = { role: "user" | "assistant"; content: string; error?: boolean };

const WELCOME: Msg = {
  role: "assistant",
  content: "👋 Hello! I'm MediScanix AI Assistant. How can I help with your health today?",
};

const Assistant = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  // Load history once
  useEffect(() => {
    if (!user) return;
    supabase
      .from("assistant_messages")
      .select("role, content")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true })
      .limit(50)
      .then(({ data }) => {
        if (data && data.length) {
          setMessages([
            WELCOME,
            ...data.map((d) => ({ role: d.role as "user" | "assistant", content: d.content })),
          ]);
        }
      });
  }, [user]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setInput("");
    setMessages((p) => [...p, { role: "user", content: trimmed }]);
    setLoading(true);

    if (user) {
      await supabase.from("assistant_messages").insert({ user_id: user.id, role: "user", content: trimmed });
    }

    try {
      // Use existing health-chat edge function — already deployed, rate-limited, profile-injected.
      const { data, error } = await supabase.functions.invoke("health-chat", {
        body: {
          messages: [...messages, { role: "user", content: trimmed }].map((m) => ({
            role: m.role,
            content: m.content,
          })),
        },
      });
      if (error) throw error;
      const reply =
        (data as { reply?: string; message?: string; content?: string })?.reply ||
        (data as { message?: string })?.message ||
        (data as { content?: string })?.content ||
        "I couldn't process that. Please try again.";
      setMessages((p) => [...p, { role: "assistant", content: reply }]);
      if (user) {
        await supabase.from("assistant_messages").insert({ user_id: user.id, role: "assistant", content: reply });
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Connection failed";
      setMessages((p) => [...p, { role: "assistant", content: `⚠️ ${msg}`, error: true }]);
      toast.error(msg);
    }
    setLoading(false);
  };

  const reset = async () => {
    setMessages([WELCOME]);
    if (user) await supabase.from("assistant_messages").delete().eq("user_id", user.id);
  };

  return (
    <div className="min-h-screen v6-bg flex flex-col">
      <Helmet>
        <title>AI Assistant | MediScanix AI v0.6.0</title>
        <meta name="description" content="Chat with the MediScanix AI Health Assistant for guidance on medicines, symptoms, and nutrition." />
      </Helmet>
      <V6Header onMenuToggle={() => {}} user={user} onAuthClick={() => {}} />

      <main className="container mx-auto px-4 py-6 flex-1 flex flex-col max-w-3xl w-full">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Sparkles className="w-7 h-7 text-primary" />
            <div>
              <h1 className="text-2xl font-bold v6-gradient-text">AI Assistant</h1>
              <p className="text-xs text-muted-foreground">Empathetic, medically-informed guidance</p>
            </div>
          </div>
          <button onClick={reset} className="neumorphic-pill text-muted-foreground flex items-center gap-1.5 text-xs">
            <RotateCcw className="w-3.5 h-3.5" /> New chat
          </button>
        </div>

        <div ref={scrollRef} className="glass-card flex-1 p-4 overflow-y-auto mb-3 min-h-[400px] max-h-[60vh]">
          <div className="space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : m.error
                      ? "bg-red-500/10 text-red-600 rounded-bl-sm"
                      : "bg-foreground/5 text-foreground rounded-bl-sm"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-foreground/5 text-muted-foreground px-4 py-2.5 rounded-2xl rounded-bl-sm text-sm">
                  <span className="inline-flex gap-1">
                    <span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" />
                    <span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: "0.15s" }} />
                    <span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: "0.3s" }} />
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex gap-2"
        >
          <input
            className="neu-input flex-1"
            placeholder="Ask about a symptom, medicine, or report…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
          />
          <button type="submit" disabled={loading || !input.trim()} className="neumorphic-pill text-primary disabled:opacity-50">
            <Send className="w-4 h-4" />
          </button>
        </form>

        <p className="text-[11px] text-muted-foreground italic mt-3 text-center">
          This is AI-generated guidance. Always consult your doctor for medical advice.
        </p>
      </main>

      <Footer />
      <FloatingSOS />
    </div>
  );
};

export default Assistant;
