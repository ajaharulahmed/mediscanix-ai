import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Navigate } from "react-router-dom";
import { Users, Shield } from "lucide-react";
import { toast } from "sonner";
import V6Header from "@/components/V6Header";
import Footer from "@/components/Footer";
import FloatingSOS from "@/components/FloatingSOS";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type Perm = {
  id: string;
  caregiver_id: string;
  can_view_medicines: boolean;
  can_manage_medicines: boolean;
  can_view_vault: boolean;
  can_manage_vault: boolean;
  can_view_reminders: boolean;
  can_receive_sos: boolean;
  can_book_appointments: boolean;
  caregiver_name?: string;
};

const FIELDS: Array<{ key: keyof Perm; label: string }> = [
  { key: "can_view_medicines", label: "View medicines" },
  { key: "can_manage_medicines", label: "Manage medicines" },
  { key: "can_view_reminders", label: "View reminders" },
  { key: "can_view_vault", label: "View vault" },
  { key: "can_manage_vault", label: "Manage vault" },
  { key: "can_receive_sos", label: "Receive SOS" },
  { key: "can_book_appointments", label: "Book appointments" },
];

const Caregivers = () => {
  const { user, loading } = useAuth();
  const [perms, setPerms] = useState<Perm[]>([]);
  const [searchName, setSearchName] = useState("");

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("caregiver_permissions")
        .select("*")
        .eq("owner_id", user.id);
      if (!data) return;
      const ids = (data as Perm[]).map((d) => d.caregiver_id);
      const { data: profs } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
      const nameMap = new Map((profs ?? []).map((p: { user_id: string; full_name: string }) => [p.user_id, p.full_name]));
      setPerms((data as Perm[]).map((p) => ({ ...p, caregiver_name: nameMap.get(p.caregiver_id) || "Caregiver" })));
    })();
  }, [user]);

  if (!loading && !user) return <Navigate to="/" replace />;

  const addCaregiver = async () => {
    if (!user || !searchName.trim()) return;
    const { data: profile } = await supabase
      .from("profiles")
      .select("user_id, full_name")
      .ilike("full_name", `%${searchName.trim()}%`)
      .limit(1)
      .maybeSingle();
    if (!profile) return toast.error("No matching user found (search by name).");
    const { data, error } = await supabase
      .from("caregiver_permissions")
      .insert({ owner_id: user.id, caregiver_id: (profile as { user_id: string }).user_id })
      .select()
      .single();
    if (error) return toast.error(error.message);
    setPerms((prev) => [...prev, { ...(data as Perm), caregiver_name: (profile as { full_name: string }).full_name }]);
    setSearchName("");
    toast.success("Caregiver added with default permissions");
  };

  const toggle = async (p: Perm, key: keyof Perm) => {
    const next = !p[key];
    const { error } = await supabase.from("caregiver_permissions").update({ [key]: next }).eq("id", p.id);
    if (error) return toast.error(error.message);
    setPerms((prev) => prev.map((x) => (x.id === p.id ? { ...x, [key]: next } : x)));
  };

  const removeCaregiver = async (id: string) => {
    await supabase.from("caregiver_permissions").delete().eq("id", id);
    setPerms((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="min-h-screen v6-bg">
      <Helmet>
        <title>Caregiver Permissions | MediScanix AI</title>
        <meta name="description" content="Control what each caregiver can view and manage on your health account." />
      </Helmet>
      <V6Header onMenuToggle={() => {}} user={user} onAuthClick={() => {}} />

      <main className="container mx-auto px-4 py-8 pb-32">
        <div className="mb-6 flex items-center gap-3">
          <Shield className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold v6-gradient-text">Caregiver Permissions</h1>
            <p className="text-sm text-muted-foreground">Grant granular access. Changes apply immediately.</p>
          </div>
        </div>

        <div className="glass-card p-5 mb-6">
          <label className="text-xs text-muted-foreground">Add caregiver by name</label>
          <div className="flex gap-2 mt-2">
            <input
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              placeholder="Search full name..."
              className="neumorphic-pill flex-1 bg-transparent px-4 py-2 text-sm"
            />
            <button onClick={addCaregiver} className="neumorphic-pill text-sm bg-primary/10 text-primary font-semibold">Add</button>
          </div>
        </div>

        <div className="grid gap-3">
          {perms.length === 0 && (
            <div className="glass-card p-8 text-center text-muted-foreground">
              <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
              No caregivers yet. Add one to grant scoped access.
            </div>
          )}
          {perms.map((p) => (
            <div key={p.id} className="glass-card p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="font-semibold text-foreground">{p.caregiver_name}</p>
                <button onClick={() => removeCaregiver(p.id)} className="text-xs text-red-500 hover:underline">Remove</button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {FIELDS.map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(p[key])}
                      onChange={() => toggle(p, key)}
                      className="w-4 h-4 accent-primary"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        <p className="text-xs text-muted-foreground italic mt-6 text-center">
          This is AI-generated guidance. Always consult your doctor for medical advice.
        </p>
      </main>

      <Footer />
      <FloatingSOS />
    </div>
  );
};

export default Caregivers;
