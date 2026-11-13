import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { LogIn, UserPlus, X, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";
import { supabase } from "@/integrations/supabase/client";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

const AuthModal = ({ open, onClose }: AuthModalProps) => {
  const { signIn, signUp } = useAuth();
  const { t } = useLanguage();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);

  if (!open) return null;


  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      toast.error(t("resetFailed"));
    } else {
      toast.success(t("resetLinkSent"));
      setForgotMode(false);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (mode === "signup") {
      const { error } = await signUp(email, password, fullName);
      if (error) {
        if (import.meta.env.DEV) console.error("Signup error:", error.message);
        toast.error(t("couldNotCreate"));
      } else {
        toast.success(t("accountCreated"));
        onClose();
      }
    } else {
      const { error } = await signIn(email, password);
      if (error) {
        if (import.meta.env.DEV) console.error("Login error:", error.message);
        if (error.message.includes("Invalid login credentials") || error.message.includes("Invalid")) {
          toast.error("Invalid email or password. If you are new here, please create an account!", {
            action: {
              label: "Sign Up",
              onClick: () => setMode("signup"),
            },
          });
        } else {
          toast.error(error.message || t("invalidCredentials"));
        }
      } else {
        toast.success(t("welcomeBackToast"));
        onClose();
      }
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center">
      <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
      <div className="relative neu-card w-full max-w-md mx-4 animate-fade-in">
        <button onClick={onClose} className="absolute top-4 right-4 capsule-btn p-2">
          <X className="w-4 h-4 text-foreground" />
        </button>

        <h2 className="font-display text-2xl font-bold text-foreground mb-2">
          {mode === "login" ? t("welcomeBack") : t("createAccount")}
        </h2>
        <p className="text-sm text-muted-foreground mb-6">
          {mode === "login" ? t("signInDesc") : t("signUpDesc")}
        </p>

        {forgotMode ? (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <input type="email" placeholder={t("email")} value={email} onChange={e => setEmail(e.target.value)} className="neu-input w-full text-foreground placeholder:text-muted-foreground" required />
            <button type="submit" disabled={loading} className="capsule-btn-primary capsule-btn w-full py-3 flex items-center justify-center gap-2 text-sm font-semibold">
              {loading ? <span className="animate-pulse">{t("processing")}</span> : t("sendResetLink")}
            </button>
            <p className="text-center text-sm text-muted-foreground">
              <button type="button" onClick={() => setForgotMode(false)} className="text-primary font-medium hover:underline">{t("backToLogin")}</button>
            </p>
          </form>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <input type="text" placeholder={t("fullName")} value={fullName} onChange={e => setFullName(e.target.value)} className="neu-input w-full text-foreground placeholder:text-muted-foreground" required />
              )}
              <input type="email" placeholder={t("email")} value={email} onChange={e => setEmail(e.target.value)} className="neu-input w-full text-foreground placeholder:text-muted-foreground" required />
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder={t("password")}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="neu-input w-full text-foreground placeholder:text-muted-foreground pr-12"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <button type="submit" disabled={loading} className="capsule-btn-primary capsule-btn w-full py-3 flex items-center justify-center gap-2 text-sm font-semibold">
                {loading ? (
                  <span className="animate-pulse">{t("processing")}</span>
                ) : mode === "login" ? (
                  <><LogIn className="w-4 h-4" /> {t("signIn")}</>
                ) : (
                  <><UserPlus className="w-4 h-4" /> {t("createAccount")}</>
                )}
              </button>
            </form>

            {mode === "login" && (
              <p className="text-center text-sm text-muted-foreground mt-2">
                <button onClick={() => setForgotMode(true)} className="text-primary font-medium hover:underline">{t("forgotPassword")}</button>
              </p>
            )}

            <p className="text-center text-sm text-muted-foreground mt-4">
              {mode === "login" ? t("noAccount") : t("haveAccount")}{" "}
              <button onClick={() => setMode(mode === "login" ? "signup" : "login")} className="text-primary font-medium hover:underline">
                {mode === "login" ? t("signUp") : t("signIn")}
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthModal;
