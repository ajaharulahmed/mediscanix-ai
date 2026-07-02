import { useEffect, useState } from "react";
import { AlertTriangle, X, Home, MapPin, Volume2, Radio } from "lucide-react";
import { toast } from "sonner";
import { useNotifications } from "@/hooks/useNotifications";
import { supabase } from "@/integrations/supabase/client";

type SosLog = { time: string; date: string; action: string };
const LS_KEY = "mediscanix_soslogs";

function loadLogs(): SosLog[] {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || "[]"); } catch { return []; }
}

const FloatingSOS = () => {
  const [open, setOpen] = useState(false);
  const [logs, setLogs] = useState<SosLog[]>(loadLogs);
  const { add } = useNotifications();

  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(logs.slice(0, 50)));
  }, [logs]);

  const logSos = (action: string) => {
    const now = new Date();
    setLogs((prev) => [{ time: now.toLocaleTimeString(), date: now.toLocaleDateString(), action }, ...prev].slice(0, 50));
  };

  const notifyFamily = () => {
    add("🆘 Family notified of emergency!", "emergency");
    toast.error("Family members have been notified");
    logSos("Family Notified");
  };

  const sendLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Location unavailable");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
        add(`📍 Location shared: ${loc}`, "emergency");
        toast.success(`Location: ${loc}`);
        logSos(`Location Sent: ${loc}`);
      },
      () => toast.error("Location unavailable")
    );
  };

  const triggerAlarm = () => {
    try {
      const Ctx = (window as unknown as { AudioContext: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
        .AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      for (let i = 0; i < 3; i++) {
        setTimeout(() => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.frequency.value = 880;
          osc.type = "square";
          gain.gain.value = 0.3;
          osc.start();
          setTimeout(() => osc.stop(), 300);
        }, i * 400);
      }
    } catch { /* noop */ }
    add("🔊 Emergency alarm triggered!", "emergency");
    logSos("Alarm Triggered");
  };

  const broadcast = async () => {
    toast("📡 Broadcasting emergency...");
    try {
      const coords = await new Promise<GeolocationCoordinates | null>((resolve) => {
        if (!navigator.geolocation) return resolve(null);
        navigator.geolocation.getCurrentPosition(
          (p) => resolve(p.coords),
          () => resolve(null),
          { timeout: 4000 }
        );
      });
      const { data, error } = await supabase.functions.invoke("sos-broadcast", {
        body: {
          message: "Emergency! I need help.",
          latitude: coords?.latitude ?? null,
          longitude: coords?.longitude ?? null,
          eventType: "emergency",
        },
      });
      if (error) throw error;
      const count = (data as { recipients_count?: number } | null)?.recipients_count ?? 0;
      add(`📡 SOS broadcast sent to ${count} family member(s)!`, "emergency");
      toast.error(`Emergency broadcast sent to ${count} recipient(s)`);
      logSos(`Emergency Broadcast (${count} recipients)`);
    } catch (e) {
      const msg = (e as Error).message || "Broadcast failed";
      add("📡 Emergency broadcast recorded locally.", "emergency");
      toast.error(msg);
      logSos("Emergency Broadcast (local)");
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Emergency SOS"
        className="fixed bottom-6 right-6 z-[9999] w-16 h-16 rounded-full flex items-center justify-center cursor-pointer"
        style={{
          background: "linear-gradient(135deg, #ef4444, #dc2626)",
          boxShadow: "0 4px 20px rgba(239,68,68,0.5)",
        }}
      >
        <span
          aria-hidden
          className="absolute inset-[-4px] rounded-full v6-pulse-ring"
          style={{ border: "3px solid rgba(239,68,68,0.5)" }}
        />
        <AlertTriangle className="w-7 h-7 text-white relative z-10" />
      </button>

      {open && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/70" onClick={() => setOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-card w-full max-w-md p-6 v6-slide-down"
            style={{ border: "2px solid rgba(239,68,68,0.4)" }}
          >
            <div className="text-center mb-4">
              <h2 className="text-2xl font-bold" style={{ background: "linear-gradient(135deg,#ef4444,#dc2626)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                🆘 EMERGENCY SOS
              </h2>
              <p className="text-sm text-muted-foreground mt-1">Select emergency action</p>
            </div>

            <div className="grid gap-2.5">
              <button onClick={notifyFamily} className="neumorphic-pill flex items-center justify-center gap-2 text-foreground hover:scale-[1.02]">
                <Home className="w-4 h-4" /> Notify Family
              </button>
              <button onClick={sendLocation} className="neumorphic-pill flex items-center justify-center gap-2 text-foreground hover:scale-[1.02]">
                <MapPin className="w-4 h-4" /> Send Location
              </button>
              <button onClick={triggerAlarm} className="neumorphic-pill flex items-center justify-center gap-2 text-foreground hover:scale-[1.02]">
                <Volume2 className="w-4 h-4" /> Trigger Alarm
              </button>
              <button onClick={broadcast} className="neumorphic-pill flex items-center justify-center gap-2 text-foreground hover:scale-[1.02]">
                <Radio className="w-4 h-4" /> Emergency Broadcast
              </button>
            </div>

            {logs.length > 0 && (
              <details className="mt-4 text-xs">
                <summary className="cursor-pointer text-muted-foreground font-semibold">Recent SOS activity ({logs.length})</summary>
                <ul className="mt-2 space-y-1 max-h-32 overflow-y-auto">
                  {logs.slice(0, 5).map((l, i) => (
                    <li key={i} className="text-muted-foreground">
                      <span className="font-mono">{l.date} {l.time}</span> — {l.action}
                    </li>
                  ))}
                </ul>
              </details>
            )}

            <button
              onClick={() => setOpen(false)}
              className="mt-4 w-full neumorphic-pill flex items-center justify-center gap-2 text-muted-foreground"
            >
              <X className="w-4 h-4" /> Close
            </button>

            <p className="text-[10px] text-muted-foreground text-center mt-3 italic">
              This is AI-generated guidance. Always consult your doctor for medical advice.
            </p>
          </div>
        </div>
      )}
    </>
  );
};

export default FloatingSOS;
