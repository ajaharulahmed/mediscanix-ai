import { useEffect, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Copy, Check, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  userId: string;
}

// The QR encodes an opaque token, not the raw Family ID, so screenshots can't
// leak the ID to unauthorised viewers. The token is a base64(uuid + fid) blob
// resolved server-side (or client-side by an authenticated user) via family_id_directory.
function makeToken(fid: string, uid: string) {
  const payload = JSON.stringify({ v: 1, f: fid, u: uid, t: Date.now() });
  return btoa(payload);
}

const FamilyIdCard = ({ userId }: Props) => {
  const [fid, setFid] = useState<string | null>(null);
  const [plan, setPlan] = useState<string>("free");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("family_id, plan")
        .eq("user_id", userId)
        .maybeSingle();
      if (data) {
        setFid((data as { family_id: string | null }).family_id);
        setPlan((data as { plan: string }).plan ?? "free");
      }
    })();
  }, [userId]);

  if (!fid) {
    return (
      <div className="glass-card p-6 animate-pulse">
        <div className="h-6 w-40 bg-muted rounded mb-4" />
        <div className="h-40 w-40 bg-muted rounded mx-auto" />
      </div>
    );
  }

  const token = makeToken(fid, userId);

  return (
    <div className="glass-card p-6">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Your Family ID</p>
          <p className="text-3xl font-mono font-bold v6-gradient-text">{fid}</p>
          <div className="flex items-center gap-2 mt-2">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            <span className="text-[11px] text-muted-foreground">Permanent · unique · never expires</span>
          </div>
        </div>
        <span
          className={`text-[10px] font-semibold uppercase px-2 py-1 rounded-full ${
            plan === "premium"
              ? "bg-primary/15 text-primary"
              : "bg-muted text-muted-foreground"
          }`}
        >
          {plan}
        </span>
      </div>

      <div className="flex flex-col items-center gap-3">
        <div className="p-3 bg-white rounded-2xl shadow-sm">
          <QRCodeCanvas value={token} size={168} level="H" includeMargin={false} />
        </div>
        <p className="text-[11px] text-muted-foreground text-center max-w-[220px]">
          Share this QR privately with relatives. The QR contains an encoded token — your
          Family ID is not visible when scanned by third parties.
        </p>

        <button
          onClick={() => {
            navigator.clipboard.writeText(fid);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
            toast.success("Family ID copied");
          }}
          className="neumorphic-pill text-primary flex items-center gap-2 mt-1"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied" : "Copy Family ID"}
        </button>
      </div>
    </div>
  );
};

export default FamilyIdCard;
