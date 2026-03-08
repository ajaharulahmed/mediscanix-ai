import { X, User, History, Star, Globe, Share2, MessageSquare, LogOut, LogIn, Shield } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import type { User as AuthUser } from "@supabase/supabase-js";
import AdSlot from "@/components/AdSlot";

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  onAction: (action: string) => void;
  user: AuthUser | null;
  isAdmin?: boolean;
}

const MobileMenu = ({ open, onClose, onAction, user, isAdmin }: MobileMenuProps) => {
  const { signOut } = useAuth();

  if (!open) return null;

  const menuItems = [
    ...(user ? [
      { icon: User, label: "View Profile", action: "profile" },
      { icon: History, label: "Search History", action: "history" },
      { icon: Star, label: "Saved / Favorites", action: "favorites" },
    ] : [
      { icon: LogIn, label: "Login / Sign Up", action: "login" },
    ]),
    { icon: Globe, label: "Language Settings", action: "language" },
    { icon: Share2, label: "Share Website", action: "share" },
    { icon: MessageSquare, label: "Reviews & Feedback", action: "reviews" },
    ...(isAdmin ? [
      { icon: Shield, label: "Admin Panel", action: "admin" },
    ] : []),
  ];

  const handleAction = (action: string) => {
    if (action === "login") {
      onClose();
      onAction("profile");
      return;
    }
    onAction(action);
  };

  return (
    <div className="fixed inset-0 z-[100]">
      <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute left-0 top-0 bottom-0 w-80 max-w-[85vw] bg-background shadow-2xl p-6 flex flex-col animate-fade-in">
        <div className="flex items-center justify-between mb-8 mt-2">
          <h2 className="font-display text-lg font-bold text-foreground">Menu</h2>
          <button onClick={onClose} className="capsule-btn p-2" aria-label="Close">
            <X className="w-5 h-5 text-foreground" />
          </button>
        </div>

        <nav className="flex-1 space-y-2">
          {menuItems.map(item => (
            <button
              key={item.label}
              onClick={() => handleAction(item.action)}
              className="w-full flex items-center gap-4 px-4 py-3 rounded-2xl text-left text-foreground hover:bg-accent transition-colors"
            >
              <div className="capsule-btn p-2.5">
                <item.icon className="w-4 h-4 text-primary" />
              </div>
              <span className="text-sm font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        {user && (
          <button
            onClick={async () => { await signOut(); onClose(); }}
            className="w-full flex items-center gap-4 px-4 py-3 rounded-2xl text-left text-destructive hover:bg-destructive/10 transition-colors mt-4"
          >
            <div className="capsule-btn p-2.5">
              <LogOut className="w-4 h-4 text-destructive" />
            </div>
            <span className="text-sm font-medium">Sign Out</span>
          </button>
        )}

        <div className="pt-4 border-t border-border mt-4">
          <AdSlot className="mb-3" />
          <p className="text-xs text-muted-foreground text-center">MediScanix AI v0.2</p>
        </div>
      </div>
    </div>
  );
};

export default MobileMenu;
