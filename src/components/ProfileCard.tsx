import { X, Mail, MapPin, User as UserIcon } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface ProfileCardProps {
  open: boolean;
  onClose: () => void;
}

const ProfileCard = ({ open, onClose }: ProfileCardProps) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    if (open && user) {
      supabase.from("profiles").select("*").eq("user_id", user.id).single().then(({ data }) => {
        setProfile(data);
      });
    }
  }, [open, user]);

  if (!open || !user) return null;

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

        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mt-2">
          <Mail className="w-4 h-4" />
          {user.email}
        </div>

        {profile?.country && (
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mt-1">
            <MapPin className="w-4 h-4" />
            {profile.country}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfileCard;
