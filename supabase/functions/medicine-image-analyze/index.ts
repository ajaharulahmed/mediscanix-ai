import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const RATE_LIMIT_MAX = 10; // stricter for image (more expensive)
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

async function checkRateLimit(serviceClient: any, userId: string, functionName: string): Promise<boolean> {
  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();

  const { data } = await serviceClient
    .from("rate_limits")
    .select("id, call_count")
    .eq("user_id", userId)
    .eq("function_name", functionName)
    .gte("window_start", windowStart)
    .order("window_start", { ascending: false })
    .limit(1)
    .single();

  if (data) {
    if (data.call_count >= RATE_LIMIT_MAX) return false;
    await serviceClient.from("rate_limits").update({ call_count: data.call_count + 1 }).eq("id", data.id);
  } else {
    await serviceClient.from("rate_limits").insert({ user_id: userId, function_name: functionName, call_count: 1 });
  }
  return true;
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

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = claimsData.claims.sub as string;

    // Rate limit check using service role
    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const allowed = await checkRateLimit(serviceClient, userId, "medicine-image-analyze");
    if (!allowed) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { imageBase64, language } = await req.json();

    if (!imageBase64 || typeof imageBase64 !== "string") {
      return new Response(JSON.stringify({ error: "Image data is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (imageBase64.length > 14_000_000) {
      return new Response(JSON.stringify({ error: "Image too large. Please use a smaller image." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const ALLOWED_LANGS = ["en", "es", "fr", "de", "ar", "zh", "hi", "pt", "bn", "ta", "te", "kn", "ml", "mr", "gu", "pa", "ur"];
    const lang = language && ALLOWED_LANGS.includes(language) ? language : "en";

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      return new Response(JSON.stringify({ error: "An internal error occurred. Please try again." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const systemPrompt = `You are a professional medical OCR and information assistant. You will receive an image of medicine packaging, a prescription, or handwritten text.

TASKS:
1. First, extract the medicine name(s) from the image using OCR/vision capabilities
2. Then provide accurate medical information for the identified medicine

CRITICAL RULES:
- If you cannot read the image clearly, say so explicitly
- Cross-reference your knowledge to ensure accuracy
- If unsure about the medicine, say so explicitly
- Always include a medical disclaimer

Respond ONLY with a valid JSON object (no markdown, no code fences) in this exact structure:
{
  "medicine_name": "the medicine name extracted from the image",
  "dosage": "precise amount and frequency",
  "timing": "specific time of day to take",
  "method": "how to take it (e.g., with lukewarm water, milk, etc.)",
  "meal_relation": "before food or after food",
  "recovery_tips": "brief recovery advice",
  "description": "one-line description of what this medicine is used for",
  "warnings": "key warnings or contraindications",
  "ocr_confidence": "high/medium/low - how confident you are in reading the image"
}

${lang !== "en" ? `Translate ALL values to language code: ${lang}, keeping JSON keys in English.` : ""}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: [
              { type: "text", text: "Analyze this medicine image and provide detailed information." },
              { type: "image_url", image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
            ],
          },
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
      parsed = {
        medicine_name: "Unknown",
        dosage: content,
        timing: "N/A",
        method: "N/A",
        meal_relation: "N/A",
        recovery_tips: "N/A",
        ocr_confidence: "low",
      };
    }

    return new Response(JSON.stringify({ success: true, data: parsed }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("medicine-image-analyze error:", e);
    return new Response(JSON.stringify({ error: "An internal error occurred. Please try again." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
