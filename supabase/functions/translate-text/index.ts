import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const LANG_NAME: Record<string, string> = {
  en: "English", hi: "Hindi", bn: "Bengali", ta: "Tamil", te: "Telugu",
  kn: "Kannada", ml: "Malayalam", mr: "Marathi", gu: "Gujarati", pa: "Punjabi",
  ur: "Urdu", as: "Assamese", or: "Odia", es: "Spanish", fr: "French",
  de: "German", ar: "Arabic", zh: "Chinese (Simplified)", pt: "Portuguese",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const { items, target } = await req.json();
    if (!Array.isArray(items) || !target || !LANG_NAME[target]) {
      return new Response(JSON.stringify({ error: "Invalid request" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    // Sanitize: limit total payload
    const safe = items.slice(0, 30).map((s: unknown) => String(s ?? "").slice(0, 2000));
    if (safe.every((s) => !s.trim())) {
      return new Response(JSON.stringify({ translations: safe }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "Service unavailable" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const targetName = LANG_NAME[target];
    const prompt = `Translate each numbered string into ${targetName}. Preserve emojis, numbers, and units exactly. Return STRICT JSON only: {"translations":["...","..."]} with same length and order as input. No explanations.\n\nInput:\n${safe.map((s, i) => `${i + 1}. ${s}`).join("\n")}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You are a precise translation engine. Output strict JSON only." },
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!response.ok) {
      if (response.status === 429)
        return new Response(JSON.stringify({ error: "Rate limit exceeded." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402)
        return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      return new Response(JSON.stringify({ error: "Translation failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const data = await response.json();
    const content: string = data?.choices?.[0]?.message?.content ?? "";
    const jsonStart = content.indexOf("{");
    const jsonEnd = content.lastIndexOf("}");
    let parsed: { translations?: string[] } = {};
    if (jsonStart >= 0 && jsonEnd > jsonStart) {
      try { parsed = JSON.parse(content.slice(jsonStart, jsonEnd + 1)); } catch { /* noop */ }
    }
    const translations = Array.isArray(parsed.translations) && parsed.translations.length === safe.length
      ? parsed.translations.map((s) => String(s))
      : safe;

    return new Response(JSON.stringify({ translations }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("translate-text error:", e);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
