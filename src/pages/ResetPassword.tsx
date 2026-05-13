import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";

const ResetPassword = () => {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Listen for the PASSWORD_RECOVERY event
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setReady(true);
      }
    });
    // Also check hash for type=recovery
    if (window.location.hash.includes("type=recovery")) {
      setReady(true);
    }
    return () => subscription.unsubscribe();
  }, []);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      toast.error("Failed to reset password. Please try again.");
    } else {
      toast.success("Password updated successfully! You can now log in.");
      navigate("/");
    }
    setLoading(false);
  };

  return (
    <>
      <Helmet>
        <title>Reset Password — MediScanix AI</title>
        <meta name="description" content="Securely reset your MediScanix AI account password to regain access to your personalized health dashboard." />
        <meta name="robots" content="noindex, follow" />
        <link rel="canonical" href="https://mediscanix-ai.lovable.app/reset-password" />
        <meta property="og:title" content="Reset Password — MediScanix AI" />
        <meta property="og:description" content="Reset your MediScanix AI account password." />
        <meta property="og:url" content="https://mediscanix-ai.lovable.app/reset-password" />
      </Helmet>
      <main className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="neu-card w-full max-w-md">
        <h2 className="font-display text-2xl font-bold text-foreground mb-2">Reset Password</h2>
        {!ready ? (
          <p className="text-muted-foreground text-sm">Processing your reset link...</p>
        ) : (
          <form onSubmit={handleReset} className="space-y-4 mt-4">
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="New password (min 6 characters)"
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
            <button type="submit" disabled={loading} className="capsule-btn-primary capsule-btn w-full py-3 text-sm font-semibold">
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        )}
        </div>
      </main>
    </>
  );
};

export default ResetPassword;
