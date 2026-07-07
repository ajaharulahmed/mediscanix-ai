import { X, User, History, Star, Globe, Share2, MessageSquare, LogOut, LogIn, Shield, Map, HeartHandshake } from "lucide-react";
import FamilyIcon3D from "@/components/FamilyIcon3D";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import type { User as AuthUser } from "@supabase/supabase-js";
import AdSlot from "@/components/AdSlot";
import { useLanguage } from "@/i18n/LanguageContext";

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  onAction: (action: string) => void;
  user: AuthUser | null;
  isAdmin?: boolean;
}

const MobileMenu = ({ open, onClose, onAction, user, isAdmin }: MobileMenuProps) => {
  const { signOut } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  if (!open) return null;

  const menuItems = [
    ...(user ? [
      { icon: User, label: t("viewProfile"), action: "profile" },
      { icon: History, label: t("searchHistory"), action: "history" },
      { icon: Star, label: t("savedFavorites"), action: "favorites" },
    ] : [
      { icon: LogIn, label: t("loginSignUp"), action: "login" },
    ]),
    { icon: Globe, label: t("languageSettings"), action: "language" },
    { icon: Share2, label: t("shareWebsite"), action: "share" },
    { icon: MessageSquare, label: t("reviewsFeedback"), action: "reviews" },
    { icon: Map, label: "Website Roadmap", action: "roadmap" },
    ...(isAdmin ? [
      { icon: Shield, label: t("adminPanel"), action: "admin" },
    ] : []),
    ...(user ? [
      { icon: HeartHandshake, label: "Family Connection", action: "family-connection", description: "Family ID, QR, members, reminders & vault" },
    ] : []),
  ] as Array<{ icon: typeof Map; label: string; action: string; emoji?: string; description?: string }>;

  const handleAction = (action: string) => {
    if (action === "login") {
      onClose();
      onAction("profile");
      return;
    }
    if (action === "roadmap") {
      onClose();
      navigate("/roadmap");
      return;
    }
    if (action === "family-connection") {
      onClose();
      navigate("/family-connection");
      return;
    }
    onAction(action);
  };

  return (
    <div className="fixed inset-0 z-[100]">
      <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute left-0 top-0 bottom-0 w-80 max-w-[85vw] bg-background shadow-2xl p-6 flex flex-col animate-fade-in">
        <div className="flex items-center justify-between mb-8 mt-2">
          <h2 className="font-display text-lg font-bold text-foreground">{t("menu")}</h2>
          <button onClick={onClose} className="capsule-btn p-2" aria-label={t("close")}>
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
                {item.action === "family-connection" ? (
                  <FamilyIcon3D className="w-4 h-4" />
                ) : item.emoji ? (
                  <span className="text-base leading-none">{item.emoji}</span>
                ) : (
                  <item.icon className="w-4 h-4 text-primary" />
                )}
              </div>
              <div className="min-w-0">
                <span className="text-sm font-medium block truncate">{item.label}</span>
                {item.description && (
                  <span className="text-[11px] text-muted-foreground block truncate">{item.description}</span>
                )}
              </div>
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
            <span className="text-sm font-medium">{t("signOut")}</span>
          </button>
        )}

        <div className="pt-4 border-t border-border mt-4">
          <AdSlot className="mb-3" />
          <p className="text-xs text-muted-foreground text-center">MediScanix AI — {t("versionFull")}</p>
        </div>
      </div>
    </div>
  );
};

export default MobileMenu;
