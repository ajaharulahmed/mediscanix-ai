import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Navigate, Link } from "react-router-dom";
import { AlertTriangle, MapPin, Users, Clock, ArrowLeft } from "lucide-react";
import V6Header from "@/components/V6Header";
import Footer from "@/components/Footer";
import FloatingSOS from "@/components/FloatingSOS";
import EmergencyCallButtons from "@/components/EmergencyCallButtons";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type SosEvent = {
  id: string;
  event_type: string;
  status: string;
  message: string | null;
  latitude: number | null;
  longitude: number | null;
  recipients_count: number;
  created_at: string;
  resolved_at: string | null;
};

const SosEvents = () => {
  const { user, loading } = useAuth();
  const [events, setEvents] = useState<SosEvent[] | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("sos_events")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);
      setEvents((data as SosEvent[]) ?? []);
    })();
  }, [user]);

  if (!loading && !user) return <Navigate to="/" replace />;

  const statusBadge = (s: string) => {
    const map: Record<string, string> = {
      active: "bg-red-500/15 text-red-600",
      resolved: "bg-emerald-500/15 text-emerald-600",
      cancelled: "bg-muted text-muted-foreground",
    };
    return map[s] ?? "bg-primary/15 text-primary";
  };

  return (
    <div className="min-h-screen v6-bg">
      <Helmet>
        <title>SOS Broadcast History | MediScanix AI</title>
        <meta name="description" content="Timeline of your SOS broadcasts, recipient counts, and GPS location details." />
        <link rel="canonical" href={`${window.location.origin}/sos-events`} />
      </Helmet>

      <V6Header onMenuToggle={() => {}} user={user} onAuthClick={() => {}} />

      <main className="container mx-auto px-4 py-8 pb-32">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="mb-6 flex items-center gap-3">
          <AlertTriangle className="w-8 h-8 text-red-500" />
          <div>
            <h1 className="text-3xl font-bold v6-gradient-text">SOS Broadcast History</h1>
            <p className="text-muted-foreground text-sm">Every emergency broadcast fanned out to your family.</p>
          </div>
        </div>
        <div className="mb-6">
          <EmergencyCallButtons />
        </div>

        {events === null ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-28 w-full rounded-2xl" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="glass-card p-10 text-center">
            <AlertTriangle className="w-10 h-10 text-muted-foreground/60 mx-auto mb-3" />
            <p className="font-semibold text-foreground">No SOS events yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Trigger an SOS from the floating red button and it will appear here with recipients and GPS.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {events.map((e) => {
              const mapsUrl =
                e.latitude != null && e.longitude != null
                  ? `https://www.google.com/maps?q=${e.latitude},${e.longitude}`
                  : null;
              return (
                <li key={e.id} className="glass-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[11px] font-semibold px-2 py-1 rounded-full ${statusBadge(e.status)}`}>
                          {e.status.toUpperCase()}
                        </span>
                        <span className="text-[11px] font-semibold px-2 py-1 rounded-full bg-muted text-muted-foreground">
                          {e.event_type}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-foreground">
                        {e.message || <span className="italic text-muted-foreground">No message</span>}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {new Date(e.created_at).toLocaleString()}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {e.recipients_count} recipient{e.recipients_count === 1 ? "" : "s"} notified
                        </span>
                        {mapsUrl ? (
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            {e.latitude!.toFixed(4)}, {e.longitude!.toFixed(4)} — open in Maps
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" /> No GPS
                          </span>
                        )}
                        {e.resolved_at && (
                          <span className="text-emerald-600">
                            Resolved {new Date(e.resolved_at).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <Footer />
      <FloatingSOS />
    </div>
  );
};

export default SosEvents;
