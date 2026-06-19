import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// One-shot bootstrap: ensures the configured ADMIN_EMAIL/ADMIN_PASSWORD account
// exists, has confirmed email, the right password, and the 'admin' role.
// Credentials live in Lovable Cloud secrets — never in code.
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const ADMIN_EMAIL = Deno.env.get("ADMIN_EMAIL");
    const ADMIN_PASSWORD = Deno.env.get("ADMIN_PASSWORD");
    const BOOTSTRAP_SECRET = Deno.env.get("BOOTSTRAP_SECRET");
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !BOOTSTRAP_SECRET) {
      return new Response(JSON.stringify({ error: "Admin credentials not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Shared-secret gate: prevents unauthenticated callers from probing or
    // resetting the admin account and leaking the admin UUID.
    const provided = req.headers.get("x-bootstrap-secret") || "";
    if (provided !== BOOTSTRAP_SECRET) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Find existing user by email (paginate just in case)
    let foundId: string | null = null;
    let page = 1;
    while (page < 20 && !foundId) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      if (error) {
        console.error("listUsers error", error);
        break;
      }
      const match = data.users.find(u => (u.email || "").toLowerCase() === ADMIN_EMAIL.toLowerCase());
      if (match) { foundId = match.id; break; }
      if (data.users.length < 200) break;
      page++;
    }

    let userId: string;
    let mode: "created" | "updated";
    if (foundId) {
      const { error: updErr } = await admin.auth.admin.updateUserById(foundId, {
        password: ADMIN_PASSWORD,
        email_confirm: true,
      });
      if (updErr) {
        console.error("updateUserById error", updErr);
        return new Response(JSON.stringify({ error: "Failed to update admin password" }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      userId = foundId;
      mode = "updated";
    } else {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: "MediScanix Admin" },
      });
      if (createErr || !created.user) {
        console.error("createUser error", createErr);
        return new Response(JSON.stringify({ error: "Failed to create admin user" }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      userId = created.user.id;
      mode = "created";
    }

    // Ensure profile row exists and is marked complete
    await admin.from("profiles").upsert({
      user_id: userId,
      full_name: "MediScanix Admin",
      onboarding_complete: true,
    }, { onConflict: "user_id" });

    // Ensure admin role exists
    const { data: existingRole } = await admin
      .from("user_roles")
      .select("id")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();

    if (!existingRole) {
      const { error: roleErr } = await admin
        .from("user_roles")
        .insert({ user_id: userId, role: "admin" });
      if (roleErr) {
        console.error("role insert error", roleErr);
        return new Response(JSON.stringify({ error: "Failed to assign admin role" }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    return new Response(JSON.stringify({ success: true, mode, userId }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("admin-bootstrap error", e);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
