import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

interface OnboardingFormProps {
  userId: string;
  onComplete: () => void;
}

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const GENDERS = ["Male", "Female", "Other", "Prefer not to say"];

const OnboardingForm = ({ userId, onComplete }: OnboardingFormProps) => {
  const { t } = useLanguage();
  const [form, setForm] = useState({
    full_name: "",
    date_of_birth: "",
    gender: "",
    blood_group: "",
    weight: "",
    height: "",
    phone: "",
    country: "",
    medical_conditions: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: form.full_name,
        date_of_birth: form.date_of_birth || null,
        gender: form.gender || null,
        blood_group: form.blood_group || null,
        weight: form.weight ? parseFloat(form.weight) : null,
        height: form.height ? parseFloat(form.height) : null,
        phone: form.phone || null,
        country: form.country || null,
        medical_conditions: form.medical_conditions || null,
        onboarding_complete: true,
      })
      .eq("user_id", userId);

    if (error) {
      toast.error(t("failedSaveProfile"));
      if (import.meta.env.DEV) console.error(error);
    } else {
      toast.success(t("profileComplete"));
      onComplete();
    }
    setLoading(false);
  };

  const update = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }));

  return (
    <div className="fixed inset-0 z-[250] flex items-center justify-center">
      <div className="absolute inset-0 bg-foreground/30 backdrop-blur-md" />
      <div className="relative neu-card w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto animate-fade-in">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center mx-auto mb-3">
            <UserPlus className="w-8 h-8 text-primary-foreground" />
          </div>
          <h2 className="font-display text-2xl font-bold text-foreground">{t("completeProfile")}</h2>
          <p className="text-sm text-muted-foreground mt-1">{t("personalizeDesc")}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text" placeholder={`${t("fullName")} *`} required value={form.full_name} onChange={e => update("full_name", e.target.value)} className="neu-input w-full text-foreground placeholder:text-muted-foreground" />
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">{t("dateOfBirth")}</label>
            <input type="date" value={form.date_of_birth} onChange={e => update("date_of_birth", e.target.value)} className="neu-input w-full text-foreground" />
          </div>
          <select value={form.gender} onChange={e => update("gender", e.target.value)} className="neu-input w-full text-foreground bg-transparent">
            <option value="">{t("selectGender") || "Select Gender"}</option>
            {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
          <select value={form.blood_group} onChange={e => update("blood_group", e.target.value)} className="neu-input w-full text-foreground bg-transparent">
            <option value="">{t("selectBloodGroup")}</option>
            {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input type="number" placeholder={`${t("weight")} (kg)`} value={form.weight} onChange={e => update("weight", e.target.value)} className="neu-input w-full text-foreground placeholder:text-muted-foreground" min="1" max="500" step="0.1" />
            <input type="number" placeholder={`${t("height")} (cm)`} value={form.height} onChange={e => update("height", e.target.value)} className="neu-input w-full text-foreground placeholder:text-muted-foreground" min="30" max="300" step="0.1" />
          </div>
          <input type="tel" placeholder={t("phoneNumber")} value={form.phone} onChange={e => update("phone", e.target.value)} className="neu-input w-full text-foreground placeholder:text-muted-foreground" />
          <input type="text" placeholder={t("locationCountry")} value={form.country} onChange={e => update("country", e.target.value)} className="neu-input w-full text-foreground placeholder:text-muted-foreground" />
          <textarea placeholder={t("medicalConditions") || "Existing medical conditions / diseases (optional)"} value={form.medical_conditions} onChange={e => update("medical_conditions", e.target.value)} rows={2} className="neu-input w-full text-foreground placeholder:text-muted-foreground resize-none" />
          <button type="submit" disabled={loading || !form.full_name} className="capsule-btn-primary capsule-btn w-full py-3 text-sm font-semibold mt-2">
            {loading ? t("saving") : t("saveAndContinue")}
          </button>
        </form>
      </div>
    </div>
  );
};

export default OnboardingForm;
