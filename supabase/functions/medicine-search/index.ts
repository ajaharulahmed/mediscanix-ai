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
  if (error) { console.error("Rate limit check error:", error); return true; }
  return data === true;
}

const MEDICINE_PROMPT = `You are a professional medical information assistant. When given a medicine name, provide accurate information.

CRITICAL RULES:
- FIRST, determine if the input is a valid pharmaceutical medicine, drug, or salt composition.
- If the input is NOT a medicine (e.g., food items like tomato, potato, fruits, vegetables, random objects, animals, etc.), respond ONLY with this JSON:
  {"error_message": "Please select the correct category to analyze this item. MediScanix AI only provides medicine information in this category."}
- Cross-reference your knowledge to ensure accuracy
- If unsure, say so explicitly

Respond ONLY with a valid JSON object (no markdown, no code fences):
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

const FRUIT_PROMPT = `You are a professional nutrition expert. When given a fruit name, provide accurate nutritional analysis.

CRITICAL RULES:
- FIRST, determine if the input is a valid fruit.
- If the input is NOT a fruit (e.g., medicines, vegetables, random objects), respond ONLY with this JSON:
  {"error_message": "Please select the correct category to analyze this item. This category is for fruits only."}
- Be specific and evidence-based

Respond ONLY with a valid JSON object (no markdown, no code fences):
{
  "best_time_to_eat": "optimal time to eat (e.g., Morning on empty stomach, Between meals)",
  "benefits": "what happens to the body after eating this regularly (2-3 key benefits)",
  "nutrients": "key nutrients with approximate values (Protein, Calcium, Vitamins, Fiber etc.)",
  "usage": "should it be eaten with skin or without? Juice vs whole? Best ways to consume",
  "description": "one-line description of this fruit",
  "warnings": "any allergies or overconsumption warnings"
}

If the language is not English, translate ALL values to that language while keeping JSON keys in English.`;

const VEGETABLE_PROMPT = `You are a professional nutrition and cooking expert. When given a vegetable name, provide accurate health and cooking guidance.

CRITICAL RULES:
- FIRST, determine if the input is a valid vegetable.
- If the input is NOT a vegetable (e.g., medicines, fruits, random objects), respond ONLY with this JSON:
  {"error_message": "Please select the correct category to analyze this item. This category is for vegetables only."}
- Be specific and evidence-based

Respond ONLY with a valid JSON object (no markdown, no code fences):
{
  "consumption_method": "can it be eaten raw/salad or must be cooked? Best preparation methods",
  "key_benefits": "which diseases or conditions does it help prevent? (2-3 key health benefits)",
  "nutrients": "key nutrients with approximate values (Calories, Minerals, Iron, Vitamins etc.)",
  "pro_tip": "practical cooking/health tip (e.g., 'Do not overcook to keep vitamins intact')",
  "description": "one-line description of this vegetable",
  "warnings": "any important warnings about preparation or consumption"
}

If the language is not English, translate ALL values to that language while keeping JSON keys in English.`;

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
    const serviceClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const allowed = await checkRateLimit(serviceClient, userId, "medicine-search", RATE_LIMIT_MAX);
    if (!allowed) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { medicineName, language, category, userProfile } = await req.json();

    if (!medicineName || typeof medicineName !== "string" || medicineName.trim().length === 0) {
      return new Response(JSON.stringify({ error: "Name is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (medicineName.length > 200) {
      return new Response(JSON.stringify({ error: "Name is too long" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const lang = language && ALLOWED_LANGS.includes(language) ? language : "en";
    const cat = ["medicines", "fruits", "vegetables"].includes(category) ? category : "medicines";

    let systemPrompt = MEDICINE_PROMPT;
    if (cat === "fruits") systemPrompt = FRUIT_PROMPT;
    else if (cat === "vegetables") systemPrompt = VEGETABLE_PROMPT;

    // Add personalization context if profile data is available
    let personalizationNote = "";
    if (userProfile && cat === "medicines") {
      const parts: string[] = [];
      if (userProfile.date_of_birth) {
        const age = Math.floor((Date.now() - new Date(userProfile.date_of_birth).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
        if (age > 0 && age < 150) parts.push(`Age: ${age} years`);
      }
      if (userProfile.weight) parts.push(`Weight: ${userProfile.weight} kg`);
      if (userProfile.height) parts.push(`Height: ${userProfile.height} cm`);
      if (userProfile.blood_group) parts.push(`Blood Group: ${userProfile.blood_group}`);
      if (parts.length > 0) {
        personalizationNote = `\n\nIMPORTANT: The patient has the following profile: ${parts.join(", ")}. Adjust dosage recommendations based on their age and weight. Mention any blood-group-specific precautions if relevant.`;
      }
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "An internal error occurred. Please try again." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const sanitizedName = medicineName.trim().replace(/["`${}<>\\]/g, "");
    const itemLabel = cat === "fruits" ? "fruit" : cat === "vegetables" ? "vegetable" : "medicine";
    const userPrompt = `Provide information for the following ${itemLabel}: ${JSON.stringify(sanitizedName)}${lang !== "en" ? `\nRespond in language code: ${lang}` : ""}${personalizationNote}`;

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
