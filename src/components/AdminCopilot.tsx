import { useState, useRef, useEffect } from "react";
import { Sparkles, Send, Loader2, Bot, User as UserIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type Msg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "Show all B+ blood donors",
  "List today's search logs",
  "Total registered users?",
  "Latest 1-star feedback",
];

const AdminCopilot = () => {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    const next: Msg[] = [...messages, { role: "user", content: trimmed }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("admin-copilot", {
        body: { messages: next.map(m => ({ role: m.role, content: m.content })) },
      });
      if (error || data?.error) {
        toast.error(data?.error || error?.message || "Copilot error");
        setMessages(prev => [...prev, { role: "assistant", content: `⚠️ ${data?.error || error?.message || "Error"}` }]);
      } else {
        setMessages(prev => [...prev, { role: "assistant", content: data?.reply || "(no reply)" }]);
      }
    } catch (e: any) {
      toast.error(e?.message || "Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-[420px]">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-primary" />
        </div>
        <div>
          <h3 className="font-display font-bold text-foreground">Admin Copilot</h3>
          <p className="text-xs text-muted-foreground">Natural-language access to donors, users, logs & feedback.</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">Try:</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map(s => (
                <button key={s} onClick={() => send(s)} className="capsule-btn px-3 py-1.5 text-xs text-foreground">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex gap-2 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
            <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-accent text-primary"}`}>
              {m.role === "user" ? <UserIcon className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
            </div>
            <div className={`rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap max-w-[85%] ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-background border border-border text-foreground"}`}>
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-2">
            <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center"><Bot className="w-3.5 h-3.5 text-primary" /></div>
            <div className="rounded-2xl px-3 py-2 bg-background border border-border"><Loader2 className="w-4 h-4 animate-spin text-primary" /></div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="mt-3 flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask the copilot…"
          className="neu-input flex-1 text-sm text-foreground placeholder:text-muted-foreground"
          disabled={loading}
        />
        <button type="submit" disabled={loading || !input.trim()} className="capsule-btn capsule-btn-primary p-3" aria-label="Send">
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

export default AdminCopilot;
