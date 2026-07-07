import { useEffect, useState } from "react";
import { Crown, X, Loader2, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  userId: string;
  open: boolean;
  onClose: () => void;
}

type ReqStatus = "pending" | "approved" | "rejected";

const PremiumUpgradeModal = ({ userId, open, onClose }: Props) => {
  const [txn, setTxn] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastStatus, setLastStatus] = useState<ReqStatus | null>(null);

  useEffect(() => {
    if (!open) return;
    (async () => {
      const { data } = await supabase
        .from("payment_requests" as never)
        .select("status")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (data) setLastStatus((data as { status: ReqStatus }).status);
    })();
  }, [open, userId]);

  if (!open) return null;

  const submit = async () => {
    const cleaned = txn.trim();
    if (cleaned.length < 6) {
      toast.error("Enter the UPI transaction ID from your payment app");
      return;
    }
    setBusy(true);
    const { error } = await (supabase.from("payment_requests" as never) as any)
      .insert({ user_id: userId, amount: 46, txn_id: cleaned, status: "pending" });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Payment submitted — admin will verify shortly");
    setLastStatus("pending");
    setTxn("");
  };

  // Opens UPI intent without exposing the merchant UPI ID to plain view.
  // The `upi://` scheme is only meaningful to installed UPI apps.
  const openUpi = () => {
    // Encoded merchant handle (base64) — decoded only at click time so it
    // does not sit in the DOM. Replace via env if needed later.
    const enc = "dHJpbmFkLnN1cHBvcnRAYXhs"; // hidden merchant handle — never rendered
    const pa = atob(enc);
    const url = `upi://pay?pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(
      "MediScanix AI"
    )}&am=46&cu=INR&tn=${encodeURIComponent("Premium-" + userId.slice(0, 8))}`;
    window.location.href = url;
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose} />
      <div className="relative glass-card p-6 w-full max-w-md animate-fade-in">
        <button onClick={onClose} className="absolute top-3 right-3 text-muted-foreground hover:text-foreground">
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-5">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mx-auto mb-3">
            <Crown className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-2xl font-bold v6-gradient-text">Upgrade to Premium</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Unlock unlimited family members, caregivers, reminders, and Health Vault sharing.
          </p>
        </div>

        <div className="rounded-xl bg-primary/10 border border-primary/30 p-4 mb-5">
          <div className="flex items-baseline justify-center gap-1 mb-2">
            <span className="text-4xl font-bold text-foreground">₹46</span>
            <span className="text-xs text-muted-foreground">one-time</span>
          </div>
          <ul className="text-sm space-y-1.5 text-foreground">
            <li>• Unlimited family connections</li>
            <li>• Unlimited caregivers &amp; reminders</li>
            <li>• Full Health Vault sharing</li>
            <li>• Priority support</li>
          </ul>
        </div>

        {lastStatus === "pending" ? (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-4 text-sm text-foreground flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            Your payment is under review. You'll be upgraded once verified.
          </div>
        ) : lastStatus === "approved" ? (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 text-sm text-foreground flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            Premium active. Enjoy unlimited access.
          </div>
        ) : (
          <>
            <button
              onClick={openUpi}
              className="capsule-btn-primary capsule-btn w-full py-3 text-sm font-semibold mb-4"
            >
              Pay ₹46 via UPI
            </button>

            <p className="text-xs text-muted-foreground mb-2">
              After paying, paste your UPI transaction ID (from PhonePe / GPay / Paytm receipt):
            </p>
            <input
              value={txn}
              onChange={(e) => setTxn(e.target.value)}
              placeholder="Transaction ID"
              className="neu-input w-full mb-3 font-mono"
            />
            <button
              onClick={submit}
              disabled={busy || !txn.trim()}
              className="w-full neumorphic-pill text-primary flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              Submit for verification
            </button>
            <p className="text-[11px] text-muted-foreground text-center mt-3">
              Admin verifies within 24 hours. Premium activates automatically after approval.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default PremiumUpgradeModal;
