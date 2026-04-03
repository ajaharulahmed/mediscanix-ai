import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const RATE_LIMIT_MAX = 10;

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
      _function_name: "medical-report-analyze",
      _max_calls: RATE_LIMIT_MAX,
    });

    if (!allowed) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { imageBase64, reportType, language } = await req.json();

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

    const VALID_TYPES = ["xray", "mri", "ct_scan", "blood_report", "general"];
    const type = reportType && VALID_TYPES.includes(reportType) ? reportType : "general";

    const ALLOWED_LANGS = ["en", "es", "fr", "de", "ar", "zh", "hi", "pt", "bn", "ta", "te", "kn", "ml", "mr", "gu", "pa", "ur"];
    const lang = language && ALLOWED_LANGS.includes(language) ? language : "en";

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "An internal error occurred. Please try again." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const typeDescriptions: Record<string, string> = {
      xray: "X-Ray radiograph",
      mri: "MRI scan",
      ct_scan: "CT scan",
      blood_report: "blood test / lab report",
      general: "medical report or diagnostic image",
    };

    const systemPrompt = `You are a board-certified radiologist and medical diagnostics AI assistant. You will receive an image of a ${typeDescriptions[type]}.

TASKS:
1. Identify the type of medical report/scan in the image
2. Extract all visible findings, measurements, and annotations
3. Provide a structured diagnostic analysis

CRITICAL RULES:
- FIRST, determine if the image is actually a medical report/scan. If NOT (e.g., food, selfie, random objects), respond ONLY with:
  {"error_message": "This image does not appear to be a medical report or diagnostic scan. Please upload an X-Ray, MRI, CT Scan, or Blood Report."}
- Be thorough but avoid definitive diagnoses — always recommend professional consultation
- Note any abnormalities, areas of concern, and normal findings
- For blood reports, compare values against standard reference ranges
- Always include a medical disclaimer

Respond ONLY with valid JSON (no markdown, no code fences):
{
  "report_type": "X-Ray / MRI / CT Scan / Blood Report / Other",
  "body_region": "the anatomical region or test panel shown",
  "findings": [
    { "area": "specific region/parameter", "observation": "detailed finding", "status": "normal/abnormal/borderline" }
  ],
  "summary": "concise overall interpretation in 2-3 sentences",
  "areas_of_concern": ["list any areas that need attention"],
  "recommendations": ["suggested follow-up actions"],
  "confidence": "high/medium/low",
  "disclaimer": "This is AI-generated guidance. Always consult your doctor for medical advice."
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
              { type: "text", text: `Analyze this ${typeDescriptions[type]} and provide a detailed diagnostic report.` },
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
        report_type: "Unknown",
        body_region: "Unknown",
        findings: [{ area: "General", observation: content, status: "unknown" }],
        summary: "Could not parse the AI response into structured format.",
        areas_of_concern: [],
        recommendations: ["Please consult a medical professional."],
        confidence: "low",
        disclaimer: "This is AI-generated guidance. Always consult your doctor for medical advice.",
      };
    }

    return new Response(JSON.stringify({ success: true, data: parsed }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("medical-report-analyze error:", e);
    return new Response(JSON.stringify({ error: "An internal error occurred. Please try again." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
