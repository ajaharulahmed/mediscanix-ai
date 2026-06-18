import { useState } from "react";
import { X, Loader2, Droplet, Phone, Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageContext";
import { BLOOD_GROUPS, GENDERS, lookupPin } from "@/data/pinCodes";

interface Props { open: boolean; onClose: () => void; }
type Donor = {
  id: string; name: string; blood_group: string; gender: string;
  age: number; phone: string; pin_code: string; city: string | null;
};

const BloodReceiveModal = ({ open, onClose }: Props) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [gender, setGender] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<Donor[] | null>(null);

  if (!open) return null;
  const cityHint = pin.length === 6 ? lookupPin(pin) : "";

  const reset = () => {
    setName(""); setGender(""); setBloodGroup(""); setPhone(""); setPin(""); setResults(null);
  };

  const search = async () => {
    if (!user?.id) { toast.error("Please sign in to continue"); return; }
    if (!name.trim() || !gender || !bloodGroup || !phone.trim() || !pin.trim()) {
      toast.error(t("fillAllFields")); return;
    }
    if (pin.length !== 6) { toast.error(t("invalidPin")); return; }
    if (!/^\d{10}$/.test(phone.replace(/\D/g, ""))) { toast.error(t("invalidPhone")); return; }

    setSearching(true);
    // Log the request (best-effort)
    await supabase.from("blood_receivers").insert({
      user_id: user.id,
      name: name.trim(),
      gender,
      required_blood_group: bloodGroup,
      phone: phone.trim(),
      pin_code: pin,
    });

    const { data, error } = await supabase
      .from("blood_donors")
      .select("id, name, blood_group, gender, age, phone, pin_code, city")
      .eq("blood_group", bloodGroup)
      .eq("pin_code", pin)
      .order("created_at", { ascending: false })
      .limit(50);
    setSearching(false);
    if (error) { toast.error(t("submitFailed")); return; }
    setResults((data as any) || []);
    toast.success(t("receiverLogged"));
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center">
      <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
      <div className="relative neu-card w-full h-full sm:h-auto sm:max-w-lg sm:mx-4 sm:max-h-[92vh] overflow-y-auto rounded-none sm:rounded-3xl animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-foreground inline-flex items-center gap-2">
            <Droplet className="w-5 h-5 text-destructive" fill="currentColor" /> {t("needBlood")}
          </h2>
          <button onClick={onClose} className="capsule-btn p-2"><X className="w-4 h-4 text-foreground" /></button>
        </div>

        {!results ? (
          <div className="space-y-3">
            <Field label={t("name")}>
              <input value={name} onChange={e => setName(e.target.value)} maxLength={80}
                className="neu-input w-full text-sm text-foreground" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("gender")}>
                <select value={gender} onChange={e => setGender(e.target.value)} className="neu-input w-full text-sm text-foreground">
                  <option value="">—</option>
                  {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </Field>
              <Field label={t("requiredBloodGroup")}>
                <select value={bloodGroup} onChange={e => setBloodGroup(e.target.value)} className="neu-input w-full text-sm text-foreground">
                  <option value="">—</option>
                  {BLOOD_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("phone")}>
                <input type="tel" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} maxLength={15} className="neu-input w-full text-sm text-foreground" />
              </Field>
              <Field label={t("pinCode")}>
                <input inputMode="numeric" value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} maxLength={6}
                  className="neu-input w-full text-sm text-foreground" />
                {cityHint && <p className="text-[10px] text-muted-foreground mt-1">{cityHint}</p>}
              </Field>
            </div>

            <button onClick={search} disabled={searching}
              className="capsule-btn capsule-btn-primary w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60">
              {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              {searching ? t("sending") : t("searchDonors")}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm text-foreground">
                {results.length} {results.length === 1 ? "donor" : "donors"} · {bloodGroup} · {pin}
              </p>
              <button onClick={() => setResults(null)} className="capsule-btn px-3 py-1.5 text-xs font-semibold">
                {t("searchAgain")}
              </button>
            </div>
            {results.length === 0 ? (
              <p className="text-center text-muted-foreground py-8 text-sm">{t("noDonorsFound")}</p>
            ) : (
              <div className="space-y-2">
                {results.map(d => (
                  <div key={d.id} className="p-3 rounded-2xl bg-background border border-border flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{d.name}</p>
                      <p className="text-xs text-muted-foreground">
                        <span className="font-bold text-destructive">{d.blood_group}</span> · {d.gender} · {d.age} · {d.city || d.pin_code}
                      </p>
                    </div>
                    <a href={`tel:${d.phone}`}
                      className="capsule-btn capsule-btn-primary px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap">
                      <Phone className="w-3.5 h-3.5" /> {t("callDonor")}
                    </a>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[11px] text-muted-foreground text-center">{t("aiDisclaimer")}</p>
          </div>
        )}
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

export default BloodReceiveModal;
