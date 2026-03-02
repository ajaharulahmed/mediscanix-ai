import { Menu, Search, LogIn, User } from "lucide-react";
import type { User as AuthUser } from "@supabase/supabase-js";

interface HeaderProps {
  onMenuToggle: () => void;
  user: AuthUser | null;
  onAuthClick: () => void;
}

const Header = ({ onMenuToggle, user, onAuthClick }: HeaderProps) => {
  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-background/80 border-b border-border">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <button onClick={onMenuToggle} className="capsule-btn p-3" aria-label="Open menu">
          <Menu className="w-5 h-5 text-foreground" />
        </button>

        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center animate-pulse-glow">
            <Search className="w-4 h-4 text-primary-foreground" />
          </div>
          <h1 className="font-display text-xl font-bold tracking-tight text-foreground">
            Medi<span className="text-primary">Search</span>
          </h1>
        </div>

        {user ? (
          <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center">
            <User className="w-4 h-4 text-primary" />
          </div>
        ) : (
          <button onClick={onAuthClick} className="capsule-btn px-4 py-2 text-xs font-semibold text-foreground flex items-center gap-1.5">
            <LogIn className="w-3.5 h-3.5" /> Login
          </button>
        )}
      </div>
    </header>
  );
};

export default Header;
