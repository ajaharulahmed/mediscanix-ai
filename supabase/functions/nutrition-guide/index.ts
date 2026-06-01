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

    const { data: ok } = await supabase.rpc("check_rate_limit", {
      _user_id: user.id, _function_name: "nutrition-guide", _max_calls: 30, _window_ms: 3600000,
    });
    if (ok === false) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const item = sanitize(String(body.item || "").trim());
    const language = String(body.language || "en");

    if (!item) {
      return new Response(JSON.stringify({ error: "item required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const sys = `You are a certified nutritionist. Reply ONLY in language code: ${language}. Aggregate from USDA FoodData Central, FAO, NIN India, WHO. Be accurate. Reject non-fruit/non-vegetable items with a clear error. Never invent values.`;

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: sys },
          { role: "user", content: `Fruit or vegetable: "${item}". Provide a comprehensive nutrition profile for a standard serving (100g unless more typical, e.g. 1 banana).` },
        ],
        tools: [{
          type: "function",
          function: {
            name: "nutrition_profile",
            description: "Return comprehensive fruit/vegetable nutrition profile",
            parameters: {
              type: "object",
              properties: {
                item_name: { type: "string" },
                category: { type: "string", description: "fruit | vegetable | other" },
                serving: { type: "string", description: "Standard serving analyzed (e.g. '100g', '1 medium')" },
                calories_kcal: { type: "string" },
                protein_g: { type: "string" },
                carbs_g: { type: "string" },
                fat_g: { type: "string" },
                fiber_g: { type: "string" },
                sugar_g: { type: "string" },
                vitamins: {
                  type: "array",
                  description: "Key vitamins with % of recommended daily value",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      amount: { type: "string" },
                      percent_rda: { type: "number", description: "Percent of recommended daily allowance (0-200)" },
                    },
                    required: ["name", "amount", "percent_rda"],
                    additionalProperties: false,
                  },
                },
                minerals: {
                  type: "array",
                  description: "Key minerals with % of recommended daily value",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      amount: { type: "string" },
                      percent_rda: { type: "number" },
                    },
                    required: ["name", "amount", "percent_rda"],
                    additionalProperties: false,
                  },
                },
                health_impact: { type: "array", items: { type: "string" }, description: "Specific body benefits" },
                benefits: { type: "array", items: { type: "string" } },
                side_effects: { type: "array", items: { type: "string" }, description: "Overconsumption risks / cautions" },
                best_time_to_eat: { type: "string" },
                consumption_tips: { type: "string", description: "How to consume for max benefit" },
                disclaimer: { type: "string" },
              },
              required: ["item_name", "category", "serving", "calories_kcal", "protein_g", "carbs_g", "fat_g", "vitamins", "minerals", "health_impact", "benefits", "side_effects", "best_time_to_eat", "disclaimer"],
              additionalProperties: false,
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "nutrition_profile" } },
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

    if (parsed.category && !["fruit", "vegetable"].includes(String(parsed.category).toLowerCase())) {
      return new Response(JSON.stringify({ error: "Please search a fruit or vegetable only. For cooked meals use the Food Calories tool." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    parsed.disclaimer = parsed.disclaimer || "This is AI-generated guidance. Always consult your doctor for medical advice.";

    await supabase.from("search_logs").insert({
      user_id: user.id,
      search_type: "nutrition-guide",
      query: `[${parsed.category || "nutrition"}] ${item}`,
    });

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("nutrition-guide error:", e);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
