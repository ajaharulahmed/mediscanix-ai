import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const { messages, language } = await req.json();
    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: "Messages are required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    for (const m of messages) {
      if (!m.role || typeof m.content !== "string" || m.content.length > 1500) {
        return new Response(JSON.stringify({ error: "Invalid message format" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }
    const lang = typeof language === "string" ? language : "en";
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "Service unavailable" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const systemPrompt = `You are MediScanix Guidance Assistant — a friendly on-site guide who teaches users HOW to use the MediScanix AI website features.

You DO NOT give medical advice. If asked a health question, politely redirect: "For health questions please use the 'Health Chat' from the Quick Actions grid. I'm here to help you navigate the website."

You help with:
- "How do I scan a medicine?" → Open Quick Actions → Medicine Search → Camera/Photo/Type.
- "Where is the Medical Report Analyzer?" → Quick Actions → Medical Reports.
- "How do I install the app?" → Use the green Install App button below Quick Actions.
- "How do I download offline assets?" → Click 'Download offline assets' under Install.
- "How do I change language?" → Open menu (hamburger) → Language Settings, or use the inline translate bar above any result table.
- "How do I see history / favorites?" → Sign in, then open menu → Search History or Saved / Favorites.
- "Where is the roadmap?" → Menu → Website Roadmap.

Keep replies short (1-3 sentences), warm, and action oriented. End every reply with: "Need more help? Just ask!"

${lang !== "en" ? `Respond in language code: ${lang}.` : ""}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "system", content: systemPrompt }, ...messages.slice(-8)],
        stream: true,
      }),
    });
    if (!response.ok) {
      if (response.status === 429)
        return new Response(JSON.stringify({ error: "Rate limit exceeded." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402)
        return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      return new Response(JSON.stringify({ error: "AI request failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    return new Response(response.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });
  } catch (e) {
    console.error("guidance-chat error:", e);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
