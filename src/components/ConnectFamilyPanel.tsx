import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { UserPlus, ScanLine, X, Check, Link2, Copy, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  userId: string;
  onConnected?: () => void;
  onPremiumRequired?: () => void;
  initialFamilyId?: string | null;
}

type Preview = {
  user_id: string;
  family_id: string;
  full_name: string | null;
  avatar_url: string | null;
};

// Accepts the current MSX-######  format and legacy XX-###### ids.
export const FID_RX = /^[A-Z]{2,4}-\d{6,7}$/;

export const RELATIONSHIPS = [
  "Parent",
  "Child",
  "Spouse",
  "Sibling",
  "Grandparent",
  "Caregiver",
  "Other",
] as const;

export const FREE_PLAN_LIMIT = 3;

type Mode = "id" | "qr" | "invite";

const ConnectFamilyPanel = ({ userId, onConnected, onPremiumRequired, initialFamilyId }: Props) => {
  const [mode, setMode] = useState<Mode>("id");
  const [input, setInput] = useState(initialFamilyId ?? "");
  const [relationship, setRelationship] = useState<string>("Other");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [myFid, setMyFid] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("family_id")
        .eq("user_id", userId)
        .maybeSingle();
      setMyFid(((data as { family_id: string | null } | null)?.family_id) ?? null);
    })();
  }, [userId]);

  const verifyId = async (raw: string) => {
    const fid = raw.trim().toUpperCase();
    if (!FID_RX.test(fid)) {
      toast.error("Family ID looks like MSX-123456");
      return;
    }
    if (myFid && fid === myFid) {
      toast.error("That's your own Family ID");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase
      .from("family_id_directory" as never)
      .select("user_id, family_id, full_name, avatar_url")
      .eq("family_id", fid)
      .maybeSingle();
    setBusy(false);
    if (error || !data) {
      toast.error("Family ID not found");
      return;
    }
    setPreview(data as Preview);
  };

  const decodeToken = (raw: string): string | null => {
    try {
      const parsed = JSON.parse(atob(raw));
      if (parsed && typeof parsed.f === "string" && FID_RX.test(parsed.f)) return parsed.f;
    } catch {
      // fall through
    }
    return null;
  };

  const startScan = async () => {
    setMode("qr");
    setScanning(true);
    setTimeout(async () => {
      try {
        const el = document.getElementById("qr-reader");
        if (!el) return;
        const scanner = new Html5Qrcode("qr-reader");
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: 220 },
          async (decoded) => {
            const fid = decodeToken(decoded) ?? decoded.trim().toUpperCase();
            await scanner.stop().catch(() => {});
            scannerRef.current = null;
            setScanning(false);
            setInput(fid);
            verifyId(fid);
          },
          () => {}
        );
      } catch (e) {
        console.error(e);
        toast.error("Could not start camera");
        setScanning(false);
      }
    }, 50);
  };

  const stopScan = async () => {
    try {
      await scannerRef.current?.stop();
    } catch {
      // ignore
    }
    scannerRef.current = null;
    setScanning(false);
  };

  useEffect(() => () => { stopScan(); }, []);

  const inviteLink = myFid
    ? `${window.location.origin}/family-connection?add=${encodeURIComponent(myFid)}`
    : "";

  const shareInvite = async () => {
    if (!inviteLink) return;
    const text = `Connect with me on MediScanix AI — my Family ID is ${myFid}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "MediScanix AI Family", text, url: inviteLink });
        return;
      } catch {
        // user cancelled — fall back to copy
      }
    }
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    toast.success("Invite link copied");
  };

  const confirmConnect = async () => {
    if (!preview) return;
    setBusy(true);

    const { data: myProfile } = await supabase
      .from("profiles")
      .select("plan")
      .eq("user_id", userId)
      .maybeSingle();
    const plan = (myProfile as { plan: string } | null)?.plan ?? "free";

    if (plan !== "premium") {
      const { count } = await supabase
        .from("family_connections" as never)
        .select("id", { count: "exact", head: true })
        .eq("admin_id", userId)
        .in("status", ["accepted", "pending"]);
      if ((count ?? 0) >= FREE_PLAN_LIMIT) {
        setBusy(false);
        toast.error(`Free plan is limited to ${FREE_PLAN_LIMIT} family members`);
        onPremiumRequired?.();
        return;
      }
    }

    const { error } = await (supabase.from("family_connections" as never) as any)
      .insert({ admin_id: userId, member_id: preview.user_id, status: "pending", relationship });

    setBusy(false);
    if (error) {
      toast.error(error.message.includes("duplicate") ? "Already connected or requested" : error.message);
      return;
    }

    await (supabase.from("notifications") as any).insert({
      user_id: preview.user_id,
      title: "New family connection request",
      body: `A user wants to connect with your Family ID ${preview.family_id}`,
      type: "info",
    });

    toast.success("Connection request sent");
    setPreview(null);
    setInput("");
    onConnected?.();
  };

  const MODES: { key: Mode; label: string; icon: any }[] = [
    { key: "id", label: "Enter Family ID", icon: KeyRound },
    { key: "qr", label: "Scan QR", icon: ScanLine },
    { key: "invite", label: "Send invite link", icon: Link2 },
  ];

  return (
    <div className="glass-card p-6">
      <h2 className="font-semibold text-foreground mb-1 flex items-center gap-2">
        <UserPlus className="w-4 h-4 text-primary" /> Add a family member
      </h2>
      <p className="text-sm text-muted-foreground mb-4">
        Connect by Family ID, QR code, or by sharing your invite link.
      </p>

      <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
        {MODES.map((m) => (
          <button
            key={m.key}
            onClick={() => {
              if (m.key === "qr") { startScan(); return; }
              if (scanning) stopScan();
              setMode(m.key);
            }}
            className={`neumorphic-pill inline-flex items-center gap-2 text-xs whitespace-nowrap ${
              mode === m.key ? "text-primary font-semibold" : "text-muted-foreground"
            }`}
          >
            <m.icon className="w-3.5 h-3.5" /> {m.label}
          </button>
        ))}
      </div>

      {mode !== "invite" && (
        <label className="text-xs text-muted-foreground block mb-3">
          Relationship
          <select
            value={relationship}
            onChange={(e) => setRelationship(e.target.value)}
            className="neumorphic-pill w-full mt-1 bg-transparent px-3 py-2 text-sm text-foreground"
          >
            {RELATIONSHIPS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </label>
      )}

      {mode === "id" && (
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="MSX-123456"
            className="neu-input flex-1 font-mono uppercase"
          />
          <button
            onClick={() => verifyId(input)}
            disabled={busy || !input.trim()}
            className="neumorphic-pill text-primary disabled:opacity-50"
          >
            Verify
          </button>
        </div>
      )}

      {mode === "qr" && (
        <div>
          <button
            onClick={scanning ? stopScan : startScan}
            className="w-full neumorphic-pill text-primary flex items-center justify-center gap-2"
          >
            {scanning ? <X className="w-4 h-4" /> : <ScanLine className="w-4 h-4" />}
            {scanning ? "Stop scanner" : "Start scanner"}
          </button>
          {scanning && <div id="qr-reader" className="mt-4 rounded-lg overflow-hidden" />}
        </div>
      )}

      {mode === "invite" && (
        <div>
          {myFid ? (
            <>
              <p className="text-xs text-muted-foreground mb-2">
                Share this link. When they open it, your Family ID is pre-filled and they can send you a request.
              </p>
              <div className="p-3 rounded-xl border border-border bg-background text-[11px] break-all font-mono mb-3">
                {inviteLink}
              </div>
              <button
                onClick={shareInvite}
                className="capsule-btn-primary capsule-btn w-full py-2 text-sm font-semibold inline-flex items-center justify-center gap-2"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copied" : "Share invite link"}
              </button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Loading your Family ID…</p>
          )}
        </div>
      )}

      {preview && (
        <div className="mt-5 p-4 rounded-xl border border-primary/30 bg-primary/5">
          <p className="text-xs text-muted-foreground mb-2">Preview — confirm to send request</p>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center overflow-hidden">
              {preview.avatar_url ? (
                <img src={preview.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                (preview.full_name || "?")[0]?.toUpperCase()
              )}
            </div>
            <div>
              <p className="font-semibold text-foreground">{preview.full_name || "Family member"}</p>
              <p className="text-xs text-muted-foreground font-mono">{preview.family_id}</p>
              <p className="text-[11px] text-primary">{relationship}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={confirmConnect}
              disabled={busy}
              className="capsule-btn-primary capsule-btn flex-1 py-2 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Check className="w-4 h-4" /> Send request
            </button>
            <button
              onClick={() => setPreview(null)}
              className="neumorphic-pill text-muted-foreground"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConnectFamilyPanel;
