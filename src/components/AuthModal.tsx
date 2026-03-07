import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { LogIn, UserPlus, X } from "lucide-react";
import { toast } from "sonner";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

const AuthModal = ({ open, onClose }: AuthModalProps) => {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (mode === "signup") {
      const { error } = await signUp(email, password, fullName);
      if (error) {
        if (import.meta.env.DEV) console.error("Signup error:", error.message);
        toast.error("Could not create account. Please try again.");
      } else {
        toast.success("Check your email to confirm your account!");
        onClose();
      }
    } else {
      const { error } = await signIn(email, password);
      if (error) {
        if (import.meta.env.DEV) console.error("Login error:", error.message);
        toast.error("Invalid email or password.");
      } else {
        toast.success("Welcome back!");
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
          {mode === "login" ? "Welcome Back" : "Create Account"}
        </h2>
        <p className="text-sm text-muted-foreground mb-6">
          {mode === "login" ? "Sign in to access your health data" : "Join MediScanix AI for personalized health tracking"}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <input
              type="text"
              placeholder="Full Name"
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              className="neu-input w-full text-foreground placeholder:text-muted-foreground"
              required
            />
          )}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="neu-input w-full text-foreground placeholder:text-muted-foreground"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="neu-input w-full text-foreground placeholder:text-muted-foreground"
            required
            minLength={6}
          />

          <button
            type="submit"
            disabled={loading}
            className="capsule-btn-primary capsule-btn w-full py-3 flex items-center justify-center gap-2 text-sm font-semibold"
          >
            {loading ? (
              <span className="animate-pulse">Processing...</span>
            ) : mode === "login" ? (
              <><LogIn className="w-4 h-4" /> Sign In</>
            ) : (
              <><UserPlus className="w-4 h-4" /> Create Account</>
            )}
          </button>
        </form>

        <p className="text-center text-sm text-muted-foreground mt-4">
          {mode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
          <button
            onClick={() => setMode(mode === "login" ? "signup" : "login")}
            className="text-primary font-medium hover:underline"
          >
            {mode === "login" ? "Sign Up" : "Sign In"}
          </button>
        </p>
      </div>
    </div>
  );
};

export default AuthModal;
