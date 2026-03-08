import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ALLOWED_LANGS = ["en", "es", "fr", "de", "ar", "zh", "hi", "pt", "bn", "ta", "te", "kn", "ml", "mr", "gu", "pa", "ur"];
const RATE_LIMIT_MAX = 20;

async function checkRateLimit(serviceClient: any, userId: string, functionName: string, maxCalls: number): Promise<boolean> {
  const { data, error } = await serviceClient.rpc("check_rate_limit", {
    _user_id: userId,
    _function_name: functionName,
    _max_calls: maxCalls,
  });
  if (error) {
    console.error("Rate limit check error:", error);
    return true; // fail open on error
  }
  return data === true;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user?.id) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = user.id;

    // Rate limit check using service role
    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const allowed = await checkRateLimit(serviceClient, userId, "medicine-search", RATE_LIMIT_MAX);
    if (!allowed) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { medicineName, language } = await req.json();

    if (!medicineName || typeof medicineName !== "string" || medicineName.trim().length === 0) {
      return new Response(JSON.stringify({ error: "Medicine name is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (medicineName.length > 200) {
      return new Response(JSON.stringify({ error: "Medicine name is too long" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const lang = language && ALLOWED_LANGS.includes(language) ? language : "en";

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      return new Response(JSON.stringify({ error: "An internal error occurred. Please try again." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const systemPrompt = `You are a professional medical information assistant. When given a medicine name, provide accurate information based on your medical knowledge.

CRITICAL RULES:
- FIRST, determine if the input is a valid pharmaceutical medicine, drug, or salt composition.
- If the input is NOT a medicine (e.g., food items like tomato, potato, random objects, animals, etc.), respond ONLY with this JSON:
  {"error_message": "This item is not recognized as a pharmaceutical medicine. MediScanix AI only provides information for medical prescriptions and drugs."}
- Cross-reference your knowledge to ensure accuracy
- If unsure, say so explicitly
- Always include a medical disclaimer

Respond ONLY with a valid JSON object (no markdown, no code fences) in this exact structure:
{
  "dosage": "precise amount and frequency",
  "timing": "specific time of day to take",
  "method": "how to take it (e.g., with lukewarm water, milk, etc.)",
  "meal_relation": "before food or after food",
  "recovery_tips": "brief recovery advice",
  "description": "one-line description of what this medicine is used for",
  "warnings": "key warnings or contraindications"
}

If the language is not English, translate ALL values to that language while keeping JSON keys in English.`;

    const sanitizedName = medicineName.trim().replace(/["`${}<>\\]/g, "");
    const userPrompt = `Provide information for the following medicine: ${JSON.stringify(sanitizedName)}${lang !== "en" ? `\nRespond in language code: ${lang}` : ""}`;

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
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "An internal error occurred. Please try again." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    let parsed;
    try {
      const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = { dosage: content, timing: "N/A", method: "N/A", meal_relation: "N/A", recovery_tips: "N/A" };
    }

    return new Response(JSON.stringify({ success: true, data: parsed }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("medicine-search error:", e);
    return new Response(JSON.stringify({ error: "An internal error occurred. Please try again." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
