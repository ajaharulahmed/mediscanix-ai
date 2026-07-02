import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const jwt = authHeader.replace("Bearer ", "");
    const { data: userData, error: userErr } = await supabase.auth.getUser(jwt);
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;

    const body = await req.json().catch(() => ({}));
    const message = (body.message ?? "Emergency! I need help.").toString().slice(0, 500);
    const latitude = typeof body.latitude === "number" ? body.latitude : null;
    const longitude = typeof body.longitude === "number" ? body.longitude : null;
    const eventType = (body.eventType ?? "emergency").toString().slice(0, 40);

    // Find user's family group (owner or member)
    const { data: ownedGroups } = await supabase
      .from("family_groups")
      .select("id")
      .eq("owner_id", userId);

    const { data: memberGroups } = await supabase
      .from("family_members")
      .select("group_id")
      .eq("user_id", userId);

    const groupIds = new Set<string>();
    (ownedGroups ?? []).forEach((g: any) => groupIds.add(g.id));
    (memberGroups ?? []).forEach((g: any) => groupIds.add(g.group_id));

    const primaryGroupId = Array.from(groupIds)[0] ?? null;

    // Count recipients across all groups (exclude self)
    let recipientsCount = 0;
    const recipientIds = new Set<string>();
    if (groupIds.size > 0) {
      const { data: members } = await supabase
        .from("family_members")
        .select("user_id")
        .in("group_id", Array.from(groupIds));
      (members ?? []).forEach((m: any) => {
        if (m.user_id && m.user_id !== userId) recipientIds.add(m.user_id);
      });
      recipientsCount = recipientIds.size;
    }

    // Insert SOS event
    const { data: sos, error: sosErr } = await supabase
      .from("sos_events")
      .insert({
        user_id: userId,
        group_id: primaryGroupId,
        event_type: eventType,
        message,
        latitude,
        longitude,
        recipients_count: recipientsCount,
        status: "active",
      })
      .select()
      .single();

    if (sosErr) throw sosErr;

    // Fan out notifications
    if (recipientIds.size > 0) {
      const senderName = userData.user.user_metadata?.full_name || userData.user.email || "A family member";
      const rows = Array.from(recipientIds).map((rid) => ({
        user_id: rid,
        type: "sos",
        title: `🆘 SOS from ${senderName}`,
        body: message + (latitude && longitude ? ` • Location: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}` : ""),
        data: { sos_id: sos.id, sender_id: userId, latitude, longitude },
      }));
      await supabase.from("notifications").insert(rows);
    }

    return new Response(
      JSON.stringify({ ok: true, sos_id: sos.id, recipients_count: recipientsCount }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error).message ?? e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
