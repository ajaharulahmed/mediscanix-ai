import { Helmet } from "react-helmet-async";
import { Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Pill, Plus, Trash2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import V6Header from "@/components/V6Header";
import Footer from "@/components/Footer";
import FloatingSOS from "@/components/FloatingSOS";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type Medicine = {
  id: string;
  name: string;
  dosage: string | null;
  frequency: string;
  schedule: string[];
  duration_days: number;
  stock: number;
  expiry: string | null;
  notes: string | null;
};

const Medicines = () => {
  const { user, loading } = useAuth();
  const [meds, setMeds] = useState<Medicine[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: "",
    dosage: "",
    frequency: "daily",
    schedule: "morning",
    duration_days: 30,
    stock: 30,
    expiry: "",
    notes: "",
  });

  useEffect(() => {
    if (!user) return;
    supabase
      .from("medicines")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => setMeds(((data as unknown) as Medicine[]) || []));
  }, [user]);

  const addMed = async () => {
    if (!user || !form.name.trim()) return;
    const { data, error } = await supabase
      .from("medicines")
      .insert({
        user_id: user.id,
        name: form.name.trim(),
        dosage: form.dosage || null,
        frequency: form.frequency,
        schedule: [form.schedule],
        duration_days: form.duration_days,
        stock: form.stock,
        expiry: form.expiry || null,
        notes: form.notes || null,
      })
      .select()
      .single();
    if (error) return toast.error(error.message);
    setMeds((prev) => [data as unknown as Medicine, ...prev]);
    setShowAdd(false);
    setForm({ name: "", dosage: "", frequency: "daily", schedule: "morning", duration_days: 30, stock: 30, expiry: "", notes: "" });
    toast.success("Medicine added");
  };

  const remove = async (id: string) => {
    await supabase.from("medicines").delete().eq("id", id);
    setMeds((prev) => prev.filter((m) => m.id !== id));
    toast.success("Removed");
  };

  if (!loading && !user) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen v6-bg">
      <Helmet>
        <title>Medicines | MediScanix AI v0.6.0</title>
        <meta name="description" content="Track your medicines, stock, expiry, and daily schedule." />
      </Helmet>
      <V6Header onMenuToggle={() => {}} user={user} onAuthClick={() => {}} />

      <main className="container mx-auto px-4 py-8 pb-32">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Pill className="w-8 h-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold v6-gradient-text">Medicines</h1>
              <p className="text-muted-foreground text-sm">Stock, schedule & expiry tracking</p>
            </div>
          </div>
          <button onClick={() => setShowAdd(true)} className="neumorphic-pill text-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add medicine
          </button>
        </div>

        {meds.length === 0 ? (
          <div className="glass-card p-8 text-center">
            <Pill className="w-12 h-12 text-primary mx-auto mb-3" />
            <p className="font-semibold">No medicines yet</p>
            <p className="text-sm text-muted-foreground mt-1">Add your first prescription to start tracking.</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {meds.map((m) => {
              const lowStock = m.stock <= 7;
              const expirySoon = m.expiry && new Date(m.expiry).getTime() - Date.now() < 7 * 86400000;
              return (
                <div key={m.id} className="glass-card p-5">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">{m.name}</p>
                      {m.dosage && <p className="text-xs text-muted-foreground">{m.dosage}</p>}
                    </div>
                    <button onClick={() => remove(m.id)} aria-label="Remove" className="p-1.5 rounded-full hover:bg-destructive/10 text-destructive">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{m.frequency}</span>
                    <span className="px-2 py-0.5 rounded-full bg-foreground/5">{Array.isArray(m.schedule) ? m.schedule.join(", ") : ""}</span>
                    <span className={`px-2 py-0.5 rounded-full ${lowStock ? "bg-amber-500/20 text-amber-600" : "bg-foreground/5"}`}>
                      Stock: {m.stock}
                    </span>
                    {expirySoon && (
                      <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> Expiring soon
                      </span>
                    )}
                  </div>
                  {m.notes && <p className="text-xs text-muted-foreground mt-3">{m.notes}</p>}
                </div>
              );
            })}
          </div>
        )}

        <p className="text-xs text-muted-foreground italic mt-6 text-center">
          This is AI-generated guidance. Always consult your doctor for medical advice.
        </p>
      </main>

      {showAdd && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <div className="glass-card w-full max-w-md p-6 v6-slide-down" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-4">Add medicine</h2>
            <div className="space-y-3">
              <input className="neu-input w-full" placeholder="Name (e.g. Paracetamol)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input className="neu-input w-full" placeholder="Dosage (e.g. 500mg)" value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <select className="neu-input w-full" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })}>
                  <option value="daily">Daily</option>
                  <option value="twice-daily">Twice daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="as-needed">As needed</option>
                </select>
                <select className="neu-input w-full" value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })}>
                  <option value="morning">Morning</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="evening">Evening</option>
                  <option value="night">Night</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" min={1} className="neu-input w-full" placeholder="Stock" value={form.stock} onChange={(e) => setForm({ ...form, stock: parseInt(e.target.value) || 0 })} />
                <input type="date" className="neu-input w-full" value={form.expiry} onChange={(e) => setForm({ ...form, expiry: e.target.value })} />
              </div>
              <textarea className="neu-input w-full" rows={2} placeholder="Notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={() => setShowAdd(false)} className="neumorphic-pill flex-1 text-muted-foreground">Cancel</button>
              <button onClick={addMed} className="neumorphic-pill flex-1 text-primary">Save</button>
            </div>
          </div>
        </div>
      )}

      <Footer />
      <FloatingSOS />
    </div>
  );
};

export default Medicines;
