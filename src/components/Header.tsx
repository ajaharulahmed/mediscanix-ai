import { Menu, LogIn, User, Moon, Sun } from "lucide-react";
import logoImg from "@/assets/logo.jpg";
import type { User as AuthUser } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { useLanguage } from "@/i18n/LanguageContext";

interface HeaderProps {
  onMenuToggle: () => void;
  user: AuthUser | null;
  onAuthClick: () => void;
  onProfileClick?: () => void;
}

const Header = ({ onMenuToggle, user, onAuthClick, onProfileClick }: HeaderProps) => {
  const { t } = useLanguage();
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    if (saved === "dark") setDark(true);
  }, []);

  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-background/80 border-b border-border safe-top">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between" style={{ marginTop: "25px" }}>
        <button onClick={onMenuToggle} className="capsule-btn p-3" aria-label={t("openMenu")}>
          <Menu className="w-5 h-5 text-foreground" />
        </button>

        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center animate-pulse-glow">
            <Search className="w-4 h-4 text-primary-foreground" />
          </div>
          <h1 className="font-display text-xl font-bold tracking-tight text-foreground">
            Medi<span className="text-primary">Scanix</span> <span className="text-xs text-muted-foreground font-sans">AI</span>
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => setDark(!dark)} className="capsule-btn p-2.5" aria-label={t("toggleTheme")}>
            {dark ? <Sun className="w-4 h-4 text-primary" /> : <Moon className="w-4 h-4 text-foreground" />}
          </button>

          {user ? (
            <button onClick={onProfileClick} className="w-9 h-9 rounded-full bg-accent flex items-center justify-center">
              <User className="w-4 h-4 text-primary" />
            </button>
          ) : (
            <button onClick={onAuthClick} className="capsule-btn px-4 py-2 text-xs font-semibold text-foreground flex items-center gap-1.5">
              <LogIn className="w-3.5 h-3.5" /> {t("login")}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
