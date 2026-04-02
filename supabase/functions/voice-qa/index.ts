import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { question, reportContext, language } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const langMap: Record<string, string> = {
      en: "English", hi: "Hindi", bn: "Bengali", as: "Assamese",
      ta: "Tamil", te: "Telugu", ml: "Malayalam", kn: "Kannada",
      gu: "Gujarati", mr: "Marathi", pa: "Punjabi", or: "Odia",
      ur: "Urdu", ne: "Nepali", ar: "Arabic", fr: "French",
      es: "Spanish", de: "German", pt: "Portuguese", ja: "Japanese",
      ko: "Korean", zh: "Chinese",
    };
    const langName = langMap[language] || "English";

    const sanitize = (s: string) => s.replace(/[`'"\\<>{}[\]]/g, "");

    const systemPrompt = `You are MediScanix AI Voice Assistant, a helpful healthcare guide. You answer follow-up questions about medical reports, prescriptions, medicine dosages, fruit/vegetable nutrition, and health queries.

RULES:
- Answer ONLY in ${langName}.
- Base your answer on the provided report context.
- Keep answers concise (2-4 sentences) for voice readback.
- Always end with: "This is AI guidance. Please consult your doctor."
- If the question is unrelated to health, politely redirect.`;

    const userPrompt = `Report Context:\n${sanitize(JSON.stringify(reportContext))}\n\nUser Question: ${sanitize(question)}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) return new Response(JSON.stringify({ error: "Rate limited. Please try again later." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (status === 402) return new Response(JSON.stringify({ error: "Credits exhausted. Please add funds." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI gateway error: ${status}`);
    }

    const data = await response.json();
    const answer = data.choices?.[0]?.message?.content || "Sorry, I could not process your question.";

    return new Response(JSON.stringify({ answer }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("voice-qa error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
