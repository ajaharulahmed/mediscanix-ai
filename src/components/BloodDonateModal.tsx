import { useState } from "react";
import { X, Loader2, Droplet } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageContext";
import { BLOOD_GROUPS, GENDERS, lookupPin } from "@/data/pinCodes";

interface Props { open: boolean; onClose: () => void; }

const BloodDonateModal = ({ open, onClose }: Props) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [gender, setGender] = useState("");
  const [age, setAge] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [city, setCity] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const onPinChange = (v: string) => {
    const digits = v.replace(/\D/g, "").slice(0, 6);
    setPin(digits);
    if (digits.length === 6) {
      const found = lookupPin(digits);
      if (found) setCity(found);
    }
  };

  const reset = () => {
    setName(""); setBloodGroup(""); setGender(""); setAge("");
    setPhone(""); setPin(""); setCity("");
  };

  const submit = async () => {
    if (!user?.id) { toast.error(t("signInRequired") || "Please sign in to continue"); return; }
    const ageNum = parseInt(age, 10);
    if (!name.trim() || !bloodGroup || !gender || !ageNum || !phone.trim() || !pin.trim()) {
      toast.error(t("fillAllFields")); return;
    }
    if (ageNum < 18 || ageNum > 65) { toast.error(t("ageRange18to65")); return; }
    if (!/^\d{10}$/.test(phone.replace(/\D/g, ""))) { toast.error(t("invalidPhone")); return; }
    if (pin.length !== 6) { toast.error(t("invalidPin")); return; }

    setSubmitting(true);
    const { error } = await supabase.from("blood_donors").insert({
      user_id: user.id,
      name: name.trim(),
      blood_group: bloodGroup,
      gender,
      age: ageNum,
      phone: phone.trim(),
      pin_code: pin,
      city: city.trim() || null,
    });
    setSubmitting(false);
    if (error) { toast.error(t("submitFailed")); return; }
    toast.success(t("donorRegistered"));
    reset(); onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center">
      <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
      <div className="relative neu-card w-full h-full sm:h-auto sm:max-w-lg sm:mx-4 sm:max-h-[92vh] overflow-y-auto rounded-none sm:rounded-3xl animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-foreground inline-flex items-center gap-2">
            <Droplet className="w-5 h-5 text-destructive" fill="currentColor" /> {t("donateBlood")}
          </h2>
          <button onClick={onClose} className="capsule-btn p-2"><X className="w-4 h-4 text-foreground" /></button>
        </div>

        <div className="space-y-3">
          <Field label={t("name")}>
            <input value={name} onChange={e => setName(e.target.value)} maxLength={80}
              className="neu-input w-full text-sm text-foreground" />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label={t("bloodGroup")}>
              <select value={bloodGroup} onChange={e => setBloodGroup(e.target.value)}
                className="neu-input w-full text-sm text-foreground">
                <option value="">—</option>
                {BLOOD_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </Field>
            <Field label={t("gender")}>
              <select value={gender} onChange={e => setGender(e.target.value)}
                className="neu-input w-full text-sm text-foreground">
                <option value="">—</option>
                {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label={t("age")}>
              <input type="number" inputMode="numeric" value={age} onChange={e => setAge(e.target.value)}
                min={18} max={65} className="neu-input w-full text-sm text-foreground" />
            </Field>
            <Field label={t("phone")}>
              <input type="tel" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)}
                maxLength={15} className="neu-input w-full text-sm text-foreground" />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label={t("pinCode")}>
              <input inputMode="numeric" value={pin} onChange={e => onPinChange(e.target.value)} maxLength={6}
                className="neu-input w-full text-sm text-foreground" />
            </Field>
            <Field label={t("cityArea")}>
              <input value={city} onChange={e => setCity(e.target.value)} placeholder={t("autoFromPin")}
                className="neu-input w-full text-sm text-foreground" />
            </Field>
          </div>

          <p className="text-[11px] text-muted-foreground">
            {t("aiDisclaimer")}
          </p>

          <button onClick={submit} disabled={submitting}
            className="capsule-btn capsule-btn-primary w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Droplet className="w-4 h-4" fill="currentColor" />}
            {submitting ? t("sending") : t("registerAsDonor")}
          </button>
        </div>
      </div>
    </div>
  );
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="text-xs font-semibold text-foreground block mb-1">{label}</span>
    {children}
  </label>
);

export default BloodDonateModal;
