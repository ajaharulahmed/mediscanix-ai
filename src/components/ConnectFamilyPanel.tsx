import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { UserPlus, ScanLine, X, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  userId: string;
  onConnected?: () => void;
  onPremiumRequired?: () => void;
}

type Preview = {
  user_id: string;
  family_id: string;
  full_name: string | null;
  avatar_url: string | null;
};

const FID_RX = /^[A-Z]{2}-\d{6,7}$/;

const ConnectFamilyPanel = ({ userId, onConnected, onPremiumRequired }: Props) => {
  const [input, setInput] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const verifyId = async (raw: string) => {
    const fid = raw.trim().toUpperCase();
    if (!FID_RX.test(fid)) {
      toast.error("Family ID looks like AB-123456 (2 letters + 6 digits)");
      return;
    }
    if (fid === (await currentFid())) {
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

  const currentFid = async (): Promise<string | null> => {
    const { data } = await supabase
      .from("profiles")
      .select("family_id")
      .eq("user_id", userId)
      .maybeSingle();
    return ((data as { family_id: string | null } | null)?.family_id) ?? null;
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

  const confirmConnect = async () => {
    if (!preview) return;
    setBusy(true);

    // Free-plan cap: 2 accepted connections max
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
      if ((count ?? 0) >= 2) {
        setBusy(false);
        toast.error("Free plan is limited to 2 family members");
        onPremiumRequired?.();
        return;
      }
    }

    const { error } = await (supabase.from("family_connections" as never) as any)
      .insert({ admin_id: userId, member_id: preview.user_id, status: "pending" });

    setBusy(false);
    if (error) {
      toast.error(error.message.includes("duplicate") ? "Already connected or requested" : error.message);
      return;
    }

    // Notify target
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

  return (
    <div className="glass-card p-6">
      <h2 className="font-semibold text-foreground mb-1 flex items-center gap-2">
        <UserPlus className="w-4 h-4 text-primary" /> Connect a family member
      </h2>
      <p className="text-sm text-muted-foreground mb-4">
        Enter their Family ID (AJ-XXXXXX) or scan their QR code.
      </p>

      <div className="flex gap-2 mb-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="AJ-123456"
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

      <button
        onClick={scanning ? stopScan : startScan}
        className="w-full neumorphic-pill text-primary flex items-center justify-center gap-2"
      >
        {scanning ? <X className="w-4 h-4" /> : <ScanLine className="w-4 h-4" />}
        {scanning ? "Stop scanner" : "Scan QR code"}
      </button>

      {scanning && (
        <div id="qr-reader" className="mt-4 rounded-lg overflow-hidden" />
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
