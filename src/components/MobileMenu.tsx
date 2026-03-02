import { X, User, History, Star, Globe, Share2, MessageSquare } from "lucide-react";

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
}

const menuItems = [
  { icon: User, label: "View Profile" },
  { icon: History, label: "Search History" },
  { icon: Star, label: "Saved / Favorites" },
  { icon: Globe, label: "Language Settings" },
  { icon: Share2, label: "Share Website" },
  { icon: MessageSquare, label: "Reviews & Feedback" },
];

const MobileMenu = ({ open, onClose }: MobileMenuProps) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100]">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="absolute left-0 top-0 bottom-0 w-80 max-w-[85vw] bg-background shadow-2xl animate-slide-in-right p-6 flex flex-col" style={{ animationDirection: "reverse", transform: "translateX(0)" }}>
        <div className="flex items-center justify-between mb-8">
          <h2 className="font-display text-lg font-bold text-foreground">Menu</h2>
          <button onClick={onClose} className="capsule-btn p-2" aria-label="Close menu">
            <X className="w-5 h-5 text-foreground" />
          </button>
        </div>

        <nav className="flex-1 space-y-2">
          {menuItems.map(item => (
            <button
              key={item.label}
              className="w-full flex items-center gap-4 px-4 py-3 rounded-2xl text-left text-foreground hover:bg-accent transition-colors"
            >
              <div className="capsule-btn p-2.5">
                <item.icon className="w-4 h-4 text-primary" />
              </div>
              <span className="text-sm font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="pt-4 border-t border-border">
          <p className="text-xs text-muted-foreground text-center">MediSearch v1.0</p>
        </div>
      </div>
    </div>
  );
};

export default MobileMenu;
