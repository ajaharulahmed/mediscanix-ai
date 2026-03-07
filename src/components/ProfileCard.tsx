import { X, Mail, MapPin, User as UserIcon, Droplets, Ruler, Weight, Phone, Calendar, Trash2, Pencil, Save } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ProfileCardProps {
  open: boolean;
  onClose: () => void;
}

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const ProfileCard = ({ open, onClose }: ProfileCardProps) => {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    date_of_birth: "",
    blood_group: "",
    weight: "",
    height: "",
    phone: "",
    country: "",
  });

  useEffect(() => {
    if (open && user) {
      supabase.from("profiles").select("*").eq("user_id", user.id).single().then(({ data }) => {
        setProfile(data);
        if (data) {
          setForm({
            full_name: data.full_name || "",
            date_of_birth: data.date_of_birth || "",
            blood_group: data.blood_group || "",
            weight: data.weight ? String(data.weight) : "",
            height: data.height ? String(data.height) : "",
            phone: data.phone || "",
            country: data.country || "",
          });
        }
      });
      setEditing(false);
      setConfirmDelete(false);
    }
  }, [open, user]);

  const handleSave = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: form.full_name || null,
        date_of_birth: form.date_of_birth || null,
        blood_group: form.blood_group || null,
        weight: form.weight ? parseFloat(form.weight) : null,
        height: form.height ? parseFloat(form.height) : null,
        phone: form.phone || null,
        country: form.country || null,
      })
      .eq("user_id", user!.id);

    if (error) {
      toast.error("Failed to update profile.");
    } else {
      toast.success("Profile updated!");
      setProfile({ ...profile, ...form, weight: form.weight ? parseFloat(form.weight) : null, height: form.height ? parseFloat(form.height) : null });
      setEditing(false);
    }
    setSaving(false);
  };

  const handleDeleteAccount = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    const { error } = await supabase.functions.invoke("delete-account");
    if (error) {
      toast.error("Failed to delete account. Please try again.");
      setConfirmDelete(false);
      return;
    }
    await signOut();
    toast.success("Account fully deleted. You have been signed out.");
    onClose();
  };

  if (!open || !user) return null;

  const update = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }));

  const InfoRow = ({ icon: Icon, value }: { icon: any; value: string | number | null }) => {
    if (!value) return null;
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="w-4 h-4 text-primary" />
        <span>{value}</span>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center">
      <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
      <div className="relative neu-card w-full max-w-sm mx-4 max-h-[90vh] overflow-y-auto animate-fade-in text-center">
        <div className="absolute top-4 right-4 flex gap-2">
          {!editing && (
            <button onClick={() => setEditing(true)} className="capsule-btn p-2">
              <Pencil className="w-4 h-4 text-foreground" />
            </button>
          )}
          <button onClick={onClose} className="capsule-btn p-2">
            <X className="w-4 h-4 text-foreground" />
          </button>
        </div>

        <div className="w-20 h-20 rounded-full bg-accent flex items-center justify-center mx-auto mb-4">
          <UserIcon className="w-10 h-10 text-primary" />
        </div>

        <h3 className="font-display text-xl font-bold text-foreground">
          {profile?.full_name || "User"}
        </h3>

        {editing ? (
          <div className="space-y-3 mt-4 text-left">
            <input type="text" placeholder="Full Name" value={form.full_name} onChange={e => update("full_name", e.target.value)} className="neu-input w-full text-foreground placeholder:text-muted-foreground text-sm" />
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Date of Birth</label>
              <input type="date" value={form.date_of_birth} onChange={e => update("date_of_birth", e.target.value)} className="neu-input w-full text-foreground text-sm" />
            </div>
            <select value={form.blood_group} onChange={e => update("blood_group", e.target.value)} className="neu-input w-full text-foreground bg-transparent text-sm">
              <option value="">Select Blood Group</option>
              {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" placeholder="Weight (kg)" value={form.weight} onChange={e => update("weight", e.target.value)} className="neu-input w-full text-foreground placeholder:text-muted-foreground text-sm" min="1" max="500" step="0.1" />
              <input type="number" placeholder="Height (cm)" value={form.height} onChange={e => update("height", e.target.value)} className="neu-input w-full text-foreground placeholder:text-muted-foreground text-sm" min="30" max="300" step="0.1" />
            </div>
            <input type="tel" placeholder="Phone Number" value={form.phone} onChange={e => update("phone", e.target.value)} className="neu-input w-full text-foreground placeholder:text-muted-foreground text-sm" />
            <input type="text" placeholder="Location / Country" value={form.country} onChange={e => update("country", e.target.value)} className="neu-input w-full text-foreground placeholder:text-muted-foreground text-sm" />
            <div className="flex gap-3 justify-center pt-2">
              <button onClick={handleSave} disabled={saving} className="capsule-btn-primary capsule-btn px-6 py-2 text-sm font-semibold flex items-center gap-2">
                <Save className="w-4 h-4" />
                {saving ? "Saving..." : "Save"}
              </button>
              <button onClick={() => setEditing(false)} className="capsule-btn px-6 py-2 text-sm font-semibold text-foreground">
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2 mt-4 text-left">
            <InfoRow icon={Mail} value={user.email} />
            <InfoRow icon={MapPin} value={profile?.country} />
            <InfoRow icon={Calendar} value={profile?.date_of_birth} />
            <InfoRow icon={Droplets} value={profile?.blood_group} />
            <InfoRow icon={Weight} value={profile?.weight ? `${profile.weight} kg` : null} />
            <InfoRow icon={Ruler} value={profile?.height ? `${profile.height} cm` : null} />
            <InfoRow icon={Phone} value={profile?.phone} />
          </div>
        )}

        {!editing && (
          <button
            onClick={handleDeleteAccount}
            className="capsule-btn px-4 py-2 text-xs font-semibold text-destructive flex items-center gap-1.5 mx-auto mt-6"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {confirmDelete ? "Confirm Delete Account" : "Delete Account"}
          </button>
        )}
      </div>
    </div>
  );
};

export default ProfileCard;
