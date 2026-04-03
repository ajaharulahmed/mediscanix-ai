import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: allowed } = await serviceClient.rpc("check_rate_limit", {
      _user_id: user.id,
      _function_name: "skin-hair-analyze",
      _max_calls: 10,
    });

    if (!allowed) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { imageBase64, analysisType, language } = await req.json();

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

    const VALID_TYPES = ["skin", "hair", "nail", "general"];
    const type = analysisType && VALID_TYPES.includes(analysisType) ? analysisType : "general";

    const ALLOWED_LANGS = ["en", "es", "fr", "de", "ar", "zh", "hi", "pt", "bn", "ta", "te", "kn", "ml", "mr", "gu", "pa", "ur"];
    const lang = language && ALLOWED_LANGS.includes(language) ? language : "en";

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "An internal error occurred." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const typeDesc: Record<string, string> = {
      skin: "skin condition",
      hair: "hair/scalp condition",
      nail: "nail condition",
      general: "dermatological condition",
    };

    const systemPrompt = `You are a board-certified dermatologist AI assistant. You will receive a photo for ${typeDesc[type]} analysis.

CRITICAL RULES:
- FIRST determine if the image shows skin, hair, nails, or a related dermatological area.
- If NOT (e.g., food, objects, landscapes), respond ONLY with:
  {"error_message": "This image does not appear to show a skin, hair, or nail condition. Please upload a relevant photo."}
- Never provide a definitive diagnosis — always recommend professional consultation.
- Be empathetic and non-alarmist in your language.

Respond ONLY with valid JSON (no markdown, no code fences):
{
  "condition_type": "Skin / Hair / Nail / Scalp",
  "affected_area": "description of the area shown",
  "observations": [
    { "feature": "specific visual feature", "description": "detailed observation", "severity": "mild/moderate/severe/normal" }
  ],
  "possible_conditions": ["list of possible conditions this could indicate"],
  "care_recommendations": ["actionable care tips"],
  "when_to_see_doctor": "guidance on when professional help is needed",
  "home_remedies": ["safe home remedies if applicable"],
  "confidence": "high/medium/low",
  "disclaimer": "This is AI-generated guidance. Always consult a dermatologist for medical advice."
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
              { type: "text", text: `Analyze this ${typeDesc[type]} photo and provide a detailed assessment.` },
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
      return new Response(JSON.stringify({ error: "An internal error occurred." }), {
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
        condition_type: "Unknown",
        affected_area: "Unknown",
        observations: [{ feature: "General", description: content, severity: "unknown" }],
        possible_conditions: [],
        care_recommendations: ["Please consult a dermatologist."],
        when_to_see_doctor: "As soon as possible if you have concerns.",
        home_remedies: [],
        confidence: "low",
        disclaimer: "This is AI-generated guidance. Always consult a dermatologist for medical advice.",
      };
    }

    return new Response(JSON.stringify({ success: true, data: parsed }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("skin-hair-analyze error:", e);
    return new Response(JSON.stringify({ error: "An internal error occurred." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
