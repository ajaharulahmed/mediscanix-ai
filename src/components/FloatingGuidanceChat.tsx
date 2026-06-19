import { useEffect, useRef, useState } from "react";
import { MessageCircleHeart, X, Send, Loader2, LifeBuoy } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { toast } from "sonner";

const SUPPORT_EMAIL = "mrajaharulahmed.business@gmail.com";

type Msg = { role: "user" | "assistant"; content: string };

const FloatingGuidanceChat = () => {
  const { language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "Hi! I'm your MediScanix guide. Ask me how to use any feature — like 'How do I scan a medicine?' or 'Where is the roadmap?'  Need more help? Just ask!" },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/guidance-chat`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ messages: next, language }),
      });
      if (!resp.ok || !resp.body) {
        toast.error("Guidance assistant unavailable");
        setBusy(false);
        return;
      }
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      setMessages((m) => [...m, { role: "assistant", content: "" }]);
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        for (const raw of chunk.split("\n")) {
          const line = raw.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (payload === "[DONE]") continue;
          try {
            const json = JSON.parse(payload);
            const delta = json?.choices?.[0]?.delta?.content;
            if (delta) {
              acc += delta;
              setMessages((m) => {
                const copy = [...m];
                copy[copy.length - 1] = { role: "assistant", content: acc };
                return copy;
              });
            }
          } catch { /* ignore parse */ }
        }
      }
    } catch {
      toast.error("Network error");
    } finally {
      setBusy(false);
    }
  };
  const escalate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content || "(no question typed yet)";
    const transcript = messages
      .slice(-6)
      .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
      .join("\n\n");
    const subject = `MediScanix Support — Help with: ${lastUser.slice(0, 80)}`;
    const body = [
      "Hi MediScanix Support team,",
      "",
      "I need help with the following question:",
      lastUser,
      "",
      "--- Recent conversation with Guidance Assistant ---",
      transcript,
      "",
      "Please reach out at your earliest convenience.",
      "Thank you.",
    ].join("\n");
    const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
    toast.success("Opening your email app with a prefilled support request");
  };


  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open Guidance Assistant"
          className="fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-teal-500 to-sky-600 text-white shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-transform"
          style={{ boxShadow: "0 12px 28px rgba(13,148,136,0.45), inset 0 -4px 8px rgba(0,0,0,0.15)" }}
        >
          <MessageCircleHeart className="w-7 h-7" strokeWidth={2.4} />
        </button>
      )}

      {open && (
        <div className="fixed bottom-5 right-5 z-50 w-[min(380px,calc(100vw-2rem))] h-[min(560px,calc(100vh-2rem))] rounded-3xl bg-background border border-border shadow-2xl flex flex-col overflow-hidden animate-fade-in">
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-teal-500 to-sky-600 text-white">
            <div className="flex items-center gap-2">
              <MessageCircleHeart className="w-5 h-5" />
              <div>
                <div className="text-sm font-bold">Guidance Assistant</div>
                <div className="text-[10px] opacity-90">How to use MediScanix AI</div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close" className="p-1 rounded-full hover:bg-white/15">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm whitespace-pre-wrap leading-relaxed ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : "bg-muted text-foreground rounded-bl-sm"
                  }`}
                >
                  {m.content || (busy ? "…" : "")}
                </div>
              </div>
            ))}
          </div>

          <div className="px-3 py-2 border-t border-border bg-muted/30 flex items-center justify-between gap-2">
            <span className="text-[10px] text-muted-foreground">Still need help?</span>
            <button
              onClick={escalate}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow hover:scale-[1.03] transition-transform"
              title="Email human support with your question prefilled"
            >
              <LifeBuoy className="w-3 h-3" />
              Talk to a human
            </button>
          </div>



          <div className="p-2 border-t border-border bg-card">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
                }}
                placeholder="Ask how to use a feature…"
                rows={1}
                className="flex-1 resize-none rounded-2xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <button
                onClick={send}
                disabled={busy || !input.trim()}
                aria-label="Send"
                className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-50"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FloatingGuidanceChat;
