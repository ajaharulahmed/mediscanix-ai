import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const sanitize = (s: string) => s.replace(/[<>{}`$]/g, "").slice(0, 200);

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
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.id) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Rate limit: 30/hr
    const { data: ok } = await supabase.rpc("check_rate_limit", {
      _user_id: user.id, _function_name: "food-calories", _max_calls: 30, _window_ms: 3600000,
    });
    if (ok === false) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const food = sanitize(String(body.food || "").trim());
    const language = String(body.language || "en");
    const portion = sanitize(String(body.portion || "100g"));

    if (!food) {
      return new Response(JSON.stringify({ error: "food required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const sys = `You are a certified nutritionist. Always reply ONLY in the user's language code: ${language}. Aggregate from at least 3 trusted nutrition sources (USDA FoodData Central, FAO, NIN India, MyFitnessPal). Be accurate. Never invent values.`;

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: sys },
          { role: "user", content: `Food: "${food}". Portion: ${portion}. Provide nutrition breakdown.` },
        ],
        tools: [{
          type: "function",
          function: {
            name: "food_nutrition",
            description: "Return nutrition breakdown",
            parameters: {
              type: "object",
              properties: {
                food_name: { type: "string" },
                portion: { type: "string", description: "Portion size analyzed" },
                calories_kcal: { type: "string", description: "Calories per portion (e.g. '250 kcal')" },
                protein_g: { type: "string" },
                carbs_g: { type: "string" },
                fat_g: { type: "string" },
                fiber_g: { type: "string" },
                sugar_g: { type: "string" },
                sodium_mg: { type: "string" },
                key_vitamins: { type: "string", description: "Key vitamins/minerals" },
                health_rating: { type: "string", description: "Healthy / Moderate / Junk" },
                best_time_to_eat: { type: "string" },
                benefits: { type: "string" },
                warnings: { type: "string" },
                disclaimer: { type: "string" },
              },
              required: ["food_name","calories_kcal","protein_g","carbs_g","fat_g","health_rating","disclaimer"],
              additionalProperties: false,
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "food_nutrition" } },
      }),
    });

    if (resp.status === 429) {
      return new Response(JSON.stringify({ error: "Rate limits exceeded" }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (resp.status === 402) {
      return new Response(JSON.stringify({ error: "AI credits exhausted" }), {
        status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!resp.ok) {
      const t = await resp.text();
      console.error("AI error:", resp.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await resp.json();
    const args = data.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    const parsed = args ? JSON.parse(args) : null;
    if (!parsed) {
      return new Response(JSON.stringify({ error: "No data" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Always enforce disclaimer
    parsed.disclaimer = parsed.disclaimer || "This is AI-generated guidance. Always consult your doctor for medical advice.";

    await supabase.from("search_logs").insert({
      user_id: user.id,
      search_type: "food-calories",
      query: `[food] ${food} (${portion})`,
    });

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("food-calories error:", e);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
