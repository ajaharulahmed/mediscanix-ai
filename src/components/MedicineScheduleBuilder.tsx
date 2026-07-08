import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Props = {
  ownerId: string;
  creatorId: string;
  onCreated: () => void;
};

const TYPES = ["Tablet", "Capsule", "Syrup", "Injection", "Drops", "Inhaler", "Cream", "Other"];
const FOOD = ["Before Food", "After Food", "With Food", "Empty Stomach"];
const REPEAT = ["daily", "weekly", "monthly", "custom"];

const MedicineScheduleBuilder = ({ ownerId, creatorId, onCreated }: Props) => {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({
    medicine_name: "",
    medicine_type: "Tablet",
    purpose: "",
    strength: "",
    dosage: "",
    quantity: 1,
    morning: false,
    afternoon: false,
    evening: false,
    night: false,
    exact_times: "",
    food_relation: "After Food",
    duration_days: 7,
    start_date: new Date().toISOString().slice(0, 10),
    end_date: "",
    repeat_schedule: "daily",
    reminder_frequency_min: 0,
    instructions: "",
    notes: "",
    doctor_name: "",
  });

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));

  const submit = async () => {
    if (!f.medicine_name.trim()) return toast.error("Medicine name required");
    setBusy(true);
    const payload = {
      owner_id: ownerId,
      created_by: creatorId,
      ...f,
      exact_times: f.exact_times.split(",").map((s) => s.trim()).filter(Boolean),
      end_date: f.end_date || null,
    };
    const { error } = await (supabase as unknown as { from: (t: string) => { insert: (r: unknown) => Promise<{ error: { message: string } | null }> } })
      .from("medicine_schedules")
      .insert(payload);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Medicine schedule added");
    setOpen(false);
    onCreated();
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="neumorphic-pill inline-flex items-center gap-2 text-sm bg-primary/10 text-primary font-semibold">
        <Plus className="w-4 h-4" /> Add medicine schedule
      </button>
    );
  }

  const Input = ({ label, k, type = "text", full = false }: { label: string; k: keyof typeof f; type?: string; full?: boolean }) => (
    <label className={`text-xs ${full ? "col-span-2" : ""}`}>
      {label}
      <input
        type={type}
        value={f[k] as string | number}
        onChange={(e) => set(k, (type === "number" ? Number(e.target.value) : e.target.value) as never)}
        className="neumorphic-pill w-full mt-1 bg-transparent px-3 py-2 text-sm"
      />
    </label>
  );

  return (
    <div className="glass-card p-4 space-y-3">
      <p className="font-semibold text-sm">New medicine schedule</p>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Medicine name" k="medicine_name" full />
        <label className="text-xs">Type
          <select value={f.medicine_type} onChange={(e) => set("medicine_type", e.target.value)} className="neumorphic-pill w-full mt-1 bg-transparent px-3 py-2 text-sm">
            {TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <Input label="Purpose" k="purpose" />
        <Input label="Strength (e.g. 500mg)" k="strength" />
        <Input label="Dosage (e.g. 1 tablet)" k="dosage" />
        <Input label="Quantity" k="quantity" type="number" />
        <label className="col-span-2 text-xs">Time of day
          <div className="grid grid-cols-4 gap-2 mt-1">
            {(["morning", "afternoon", "evening", "night"] as const).map((k) => (
              <label key={k} className="neumorphic-pill flex items-center gap-1 !cursor-pointer text-xs justify-center capitalize">
                <input type="checkbox" checked={f[k]} onChange={(e) => set(k, e.target.checked)} /> {k}
              </label>
            ))}
          </div>
        </label>
        <Input label="Exact times (comma-separated, HH:MM)" k="exact_times" full />
        <label className="text-xs">Food
          <select value={f.food_relation} onChange={(e) => set("food_relation", e.target.value)} className="neumorphic-pill w-full mt-1 bg-transparent px-3 py-2 text-sm">
            {FOOD.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className="text-xs">Repeat
          <select value={f.repeat_schedule} onChange={(e) => set("repeat_schedule", e.target.value)} className="neumorphic-pill w-full mt-1 bg-transparent px-3 py-2 text-sm">
            {REPEAT.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <Input label="Duration (days)" k="duration_days" type="number" />
        <Input label="Reminder every (min, 0=off)" k="reminder_frequency_min" type="number" />
        <Input label="Start date" k="start_date" type="date" />
        <Input label="End date" k="end_date" type="date" />
        <Input label="Instructions" k="instructions" full />
        <Input label="Notes" k="notes" full />
        <Input label="Doctor name (optional)" k="doctor_name" full />
      </div>
      <div className="flex gap-2 pt-2">
        <button onClick={() => setOpen(false)} className="neumorphic-pill flex-1 text-sm">Cancel</button>
        <button disabled={busy} onClick={submit} className="neumorphic-pill flex-1 text-sm bg-primary/10 text-primary font-semibold">
          {busy ? "Saving..." : "Save schedule"}
        </button>
      </div>
    </div>
  );
};

export default MedicineScheduleBuilder;
