// Admin AI Copilot — natural-language admin operations via Lovable AI.
// JWT-verified, role-gated (admin only), tool-calling agent over Supabase tables.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;

const tools = [
  {
    type: "function",
    function: {
      name: "list_blood_donors",
      description: "List blood donors, optionally filtered by blood_group (e.g. 'B+') or city.",
      parameters: {
        type: "object",
        properties: {
          blood_group: { type: "string" },
          city: { type: "string" },
          limit: { type: "number" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_search_logs",
      description: "List recent search activity logs. Optional since_hours (default 24) and limit.",
      parameters: {
        type: "object",
        properties: {
          since_hours: { type: "number" },
          limit: { type: "number" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_users",
      description: "List user profiles. Optional country filter and limit.",
      parameters: {
        type: "object",
        properties: { country: { type: "string" }, limit: { type: "number" } },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_feedback",
      description: "List recent user feedback. Optional min_rating, max_rating, limit.",
      parameters: {
        type: "object",
        properties: {
          min_rating: { type: "number" },
          max_rating: { type: "number" },
          limit: { type: "number" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "count_users",
      description: "Return total registered users.",
      parameters: { type: "object", properties: {} },
    },
  },
];

async function execTool(name: string, args: any, admin: ReturnType<typeof createClient>) {
  const lim = Math.min(Math.max(Number(args?.limit) || 25, 1), 100);
  if (name === "list_blood_donors") {
    let q = admin.from("blood_donors").select("name,blood_group,gender,age,phone,city,pin_code,created_at").order("created_at", { ascending: false }).limit(lim);
    if (args?.blood_group) q = q.eq("blood_group", String(args.blood_group));
    if (args?.city) q = q.ilike("city", `%${args.city}%`);
    const { data, error } = await q;
    return error ? { error: error.message } : { rows: data, count: data?.length ?? 0 };
  }
  if (name === "list_search_logs") {
    const since = new Date(Date.now() - (Number(args?.since_hours) || 24) * 3600_000).toISOString();
    const { data, error } = await admin.from("search_logs").select("created_at,search_type,query,user_id").gte("created_at", since).order("created_at", { ascending: false }).limit(lim);
    return error ? { error: error.message } : { rows: data, count: data?.length ?? 0 };
  }
  if (name === "list_users") {
    let q = admin.from("profiles").select("user_id,full_name,country,blood_group,created_at").order("created_at", { ascending: false }).limit(lim);
    if (args?.country) q = q.ilike("country", `%${args.country}%`);
    const { data, error } = await q;
    return error ? { error: error.message } : { rows: data, count: data?.length ?? 0 };
  }
  if (name === "list_feedback") {
    let q = admin.from("feedback").select("created_at,rating,comment,user_id").order("created_at", { ascending: false }).limit(lim);
    if (args?.min_rating) q = q.gte("rating", Number(args.min_rating));
    if (args?.max_rating) q = q.lte("rating", Number(args.max_rating));
    const { data, error } = await q;
    return error ? { error: error.message } : { rows: data, count: data?.length ?? 0 };
  }
  if (name === "count_users") {
    const { count, error } = await admin.from("profiles").select("user_id", { count: "exact", head: true });
    return error ? { error: error.message } : { total: count ?? 0 };
  }
  return { error: `unknown tool: ${name}` };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization") || "";
    const userClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { data: roleRow } = await admin.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
    if (!roleRow) return new Response(JSON.stringify({ error: "forbidden" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const { messages } = await req.json();
    if (!Array.isArray(messages)) return new Response(JSON.stringify({ error: "messages required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const systemMsg = {
      role: "system",
      content:
        "You are the MediScanix AI Admin Copilot. You help the verified admin query and analyze platform data via the provided tools (blood donors, search logs, users, feedback, totals). Always call a tool when the admin asks for data. Respond in clear, concise markdown tables or bullet lists. Never invent rows. Append: 'This is AI-generated guidance. Always consult your doctor for medical advice.' only when discussing medical content.",
    };

    // Tool loop (max 4 steps)
    const convo: any[] = [systemMsg, ...messages];
    for (let step = 0; step < 4; step++) {
      const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${LOVABLE_API_KEY}` },
        body: JSON.stringify({ model: "google/gemini-2.5-flash", messages: convo, tools, tool_choice: "auto" }),
      });
      if (!aiRes.ok) {
        const txt = await aiRes.text();
        return new Response(JSON.stringify({ error: `AI error ${aiRes.status}: ${txt.slice(0, 200)}` }), { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const ai = await aiRes.json();
      const msg = ai.choices?.[0]?.message;
      if (!msg) return new Response(JSON.stringify({ error: "no response" }), { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      convo.push(msg);
      const calls = msg.tool_calls || [];
      if (calls.length === 0) {
        return new Response(JSON.stringify({ reply: msg.content || "" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      for (const call of calls) {
        let args: any = {};
        try { args = JSON.parse(call.function.arguments || "{}"); } catch {}
        const result = await execTool(call.function.name, args, admin);
        convo.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result).slice(0, 6000) });
      }
    }
    return new Response(JSON.stringify({ reply: "Reached step limit." }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error).message || e) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
