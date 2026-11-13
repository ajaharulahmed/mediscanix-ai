import { Menu, Bell, Moon, Sun, User, Download, LogOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import logoImg from "@/assets/logo.png";
import type { User as AuthUser } from "@supabase/supabase-js";
import { usePWAInstall } from "@/hooks/usePWAInstall";
import { useNotifications } from "@/hooks/useNotifications";
import NotificationCenter from "@/components/NotificationCenter";
import { useAuth } from "@/hooks/useAuth";

interface Props {
  onMenuToggle: () => void;
  user: AuthUser | null;
  onAuthClick: () => void;
  onProfileClick?: () => void;
}

const NAV = [
  { to: "/", label: "Home" },
  { to: "/dashboard", label: "Dashboard", auth: true },
  { to: "/family-connection", label: "Family Connection", auth: true },
  { to: "/medicines", label: "Medicines", auth: true },
  { to: "/assistant", label: "Assistant" },
  { to: "/roadmap", label: "Roadmap" },
];

const V6Header = ({ onMenuToggle, user, onAuthClick, onProfileClick }: Props) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { installed, canInstall, promptInstall } = usePWAInstall();
  const { items, unreadCount, markAllRead, markRead, add } = useNotifications();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [dark, setDark] = useState(() =>
    typeof document !== "undefined" &&
    (localStorage.getItem("mediscanix_theme") || localStorage.getItem("theme")) === "dark"
  );
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("mediscanix_theme", dark ? "dark" : "light");
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    if (!profileOpen) return;
    const onClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    setTimeout(() => document.addEventListener("mousedown", onClick), 0);
    return () => document.removeEventListener("mousedown", onClick);
  }, [profileOpen]);

  const handleInstall = async () => {
    const r = await promptInstall();
    if (r === "accepted") add("✅ App installed successfully!", "success");
    setProfileOpen(false);
  };

  const showInstall = !installed && canInstall && !!user;
  const showInstallInMenu = !installed && !!user;

  const initials = user?.email?.[0]?.toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-[100] glass-header safe-top">
      <div className="container mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2 relative">
        {/* Left: logo + version */}
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <img src={logoImg} alt="MediScanix AI" className="h-9 w-9 rounded-full object-cover" />
          <div className="hidden sm:flex items-baseline gap-1.5">
            <span className="font-display text-lg font-bold tracking-tight">
              Medi<span className="text-primary">Scanix</span>
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">v0.6.0</span>
          </div>
        </Link>

        {/* Center: desktop nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV.filter((n) => !n.auth || user).map((n) => {
            const active = pathname === n.to;
            return (
              <Link
                key={n.to}
                to={n.to}
                className={`px-3 py-1.5 text-sm rounded-full transition ${
                  active ? "text-primary font-semibold border-b-2 border-primary rounded-none" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        {/* Right cluster */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {showInstall && (
            <button
              onClick={handleInstall}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-primary text-primary text-xs font-semibold hover:bg-primary/10 transition"
            >
              <Download className="w-3.5 h-3.5" /> Install App
            </button>
          )}

          {/* Bell */}
          <div className="relative">
            <button
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Notifications"
              className="relative capsule-btn p-2.5"
            >
              <Bell className="w-4 h-4 text-foreground" />
              {unreadCount > 0 && (
                <span className="absolute top-0 right-0 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>
            <NotificationCenter
              open={notifOpen}
              onClose={() => setNotifOpen(false)}
              items={items}
              onMarkAllRead={markAllRead}
              onItemClick={(n) => {
                markRead(n.id);
                const meta = (n.meta || {}) as { kind?: string; connection_id?: string };
                if (meta.kind === "family_request" && meta.connection_id) {
                  window.location.href = `/family-connection/requests/${meta.connection_id}`;
                }
              }}
            />
          </div>

          {/* Theme */}
          <button onClick={() => setDark((d) => !d)} aria-label="Toggle theme" className="capsule-btn p-2.5">
            {dark ? <Sun className="w-4 h-4 text-primary" /> : <Moon className="w-4 h-4 text-foreground" />}
          </button>

          {/* Profile */}
          {user ? (
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setProfileOpen((v) => !v)}
                aria-label="Profile menu"
                className="w-9 h-9 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center"
              >
                {initials}
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 glass-card v6-slide-down p-2 z-[200]">
                  <button
                    onClick={() => { setProfileOpen(false); onProfileClick?.(); }}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-foreground/5 flex items-center gap-2"
                  >
                    <User className="w-4 h-4" /> Profile
                  </button>
                  <button
                    onClick={() => { setProfileOpen(false); navigate("/dashboard"); }}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-foreground/5"
                  >
                    Dashboard
                  </button>
                  {showInstallInMenu && (
                    <button
                      onClick={handleInstall}
                      disabled={!canInstall}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-foreground/5 flex items-center gap-2 disabled:opacity-50"
                    >
                      <Download className="w-4 h-4" /> Install App
                      {!canInstall && <span className="text-[10px] text-muted-foreground ml-auto">unavailable</span>}
                    </button>
                  )}
                  <hr className="my-1 border-border" />
                  <button
                    onClick={async () => { await signOut(); setProfileOpen(false); }}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-destructive/10 text-destructive flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button onClick={onAuthClick} className="capsule-btn px-4 py-2 text-xs font-semibold">
              Login
            </button>
          )}

          {/* Hamburger (mobile/tablet) */}
          <button onClick={onMenuToggle} aria-label="Open menu" className="lg:hidden capsule-btn p-2.5">
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default V6Header;
