import { X, Mail, MapPin, User as UserIcon, Droplets, Ruler, Weight, Phone, Calendar, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ProfileCardProps {
  open: boolean;
  onClose: () => void;
}

const ProfileCard = ({ open, onClose }: ProfileCardProps) => {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (open && user) {
      supabase.from("profiles").select("*").eq("user_id", user.id).single().then(({ data }) => {
        setProfile(data);
      });
    }
  }, [open, user]);

  const handleDeleteAccount = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    // Delete profile data (cascade will handle related tables)
    await supabase.from("profiles").delete().eq("user_id", user!.id);
    await supabase.from("search_history").delete().eq("user_id", user!.id);
    await supabase.from("favorites").delete().eq("user_id", user!.id);
    await signOut();
    toast.success("Account data deleted. You have been signed out.");
    onClose();
  };

  if (!open || !user) return null;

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
      <div className="relative neu-card w-full max-w-sm mx-4 animate-fade-in text-center">
        <button onClick={onClose} className="absolute top-4 right-4 capsule-btn p-2">
          <X className="w-4 h-4 text-foreground" />
        </button>

        <div className="w-20 h-20 rounded-full bg-accent flex items-center justify-center mx-auto mb-4">
          <UserIcon className="w-10 h-10 text-primary" />
        </div>

        <h3 className="font-display text-xl font-bold text-foreground">
          {profile?.full_name || "User"}
        </h3>

        <div className="space-y-2 mt-4 text-left">
          <InfoRow icon={Mail} value={user.email} />
          <InfoRow icon={MapPin} value={profile?.country} />
          <InfoRow icon={Calendar} value={profile?.date_of_birth} />
          <InfoRow icon={Droplets} value={profile?.blood_group} />
          <InfoRow icon={Weight} value={profile?.weight ? `${profile.weight} kg` : null} />
          <InfoRow icon={Ruler} value={profile?.height ? `${profile.height} cm` : null} />
          <InfoRow icon={Phone} value={profile?.phone} />
        </div>

        <button
          onClick={handleDeleteAccount}
          className="capsule-btn px-4 py-2 text-xs font-semibold text-destructive flex items-center gap-1.5 mx-auto mt-6"
        >
          <Trash2 className="w-3.5 h-3.5" />
          {confirmDelete ? "Confirm Delete Account" : "Delete Account"}
        </button>
      </div>
    </div>
  );
};

export default ProfileCard;
