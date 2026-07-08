import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, XCircle, Ban, ShieldCheck, Clock, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import V6Header from "@/components/V6Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type Row = {
  id: string;
  admin_id: string;
  member_id: string;
  status: string;
  created_at: string;
};
type Profile = {
  user_id: string;
  full_name: string | null;
  family_id: string | null;
  avatar_url: string | null;
  email?: string | null;
  relationship?: string | null;
};

const FamilyRequestDetails = () => {
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [row, setRow] = useState<Row | null>(null);
  const [sender, setSender] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id || !user) return;
    (async () => {
      const { data } = await supabase.from("family_connections").select("*").eq("id", id).maybeSingle();
      setRow(data as Row | null);
      if (data) {
        const { data: p } = await supabase
          .from("profiles")
          .select("user_id, full_name, family_id, avatar_url")
          .eq("user_id", (data as Row).admin_id)
          .maybeSingle();
        setSender(p as Profile | null);
      }
    })();
  }, [id, user]);

  if (!loading && !user) return <Navigate to="/" replace />;
  if (!row) {
    return (
      <div className="min-h-screen v6-bg">
        <V6Header onMenuToggle={() => {}} user={user} onAuthClick={() => {}} />
        <main className="container mx-auto px-4 py-16 text-center">
          <p className="text-sm text-muted-foreground">Request not found or no longer available.</p>
        </main>
      </div>
    );
  }

  const isRecipient = row.member_id === user?.id;
  const verified = !!(sender?.family_id && sender.full_name);

  const call = async (fn: "accept_family_request" | "decline_family_request" | "block_family_request") => {
    if (!isRecipient) return;
    setBusy(true);
    const { error } = await (supabase.rpc as unknown as (n: string, a: Record<string, unknown>) => Promise<{ error: { message: string } | null }>)(fn, { _connection_id: row.id });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(fn === "accept_family_request" ? "Connection accepted" : fn === "decline_family_request" ? "Request declined" : "Sender blocked");
    navigate("/family-connection");
  };

  return (
    <div className="min-h-screen v6-bg">
      <Helmet>
        <title>Family Connection Request | MediScanix AI</title>
        <meta name="description" content="Review and respond to a family connection request." />
      </Helmet>
      <V6Header onMenuToggle={() => {}} user={user} onAuthClick={() => {}} />

      <main className="container mx-auto px-4 py-8 pb-32 max-w-2xl">
        <button onClick={() => navigate(-1)} className="neumorphic-pill inline-flex items-center gap-2 text-sm mb-4">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="glass-card p-6">
          <h1 className="text-2xl font-bold v6-gradient-text mb-1">Family Connection Request</h1>
          <p className="text-xs text-muted-foreground mb-6 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Received {new Date(row.created_at).toLocaleString()}
          </p>

          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-primary/10 overflow-hidden flex items-center justify-center text-2xl font-bold text-primary">
              {sender?.avatar_url ? (
                <img src={sender.avatar_url} alt={sender.full_name || "Sender"} className="w-full h-full object-cover" />
              ) : (
                (sender?.full_name || "?").slice(0, 1).toUpperCase()
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground truncate">{sender?.full_name || "Unknown user"}</p>
              <p className="text-xs text-primary font-mono">{sender?.family_id || "—"}</p>
              <p className="text-xs text-muted-foreground">{sender?.relationship || "Relationship not specified"}</p>
            </div>
            <span className={`text-xs font-semibold px-2 py-1 rounded-full inline-flex items-center gap-1 ${verified ? "bg-green-500/10 text-green-500" : "bg-amber-500/10 text-amber-500"}`}>
              <ShieldCheck className="w-3 h-3" /> {verified ? "Verified" : "Unverified"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs mb-6">
            <div className="neumorphic-pill !cursor-default"><span className="text-muted-foreground">Status:</span> <span className="font-semibold ml-1">{row.status}</span></div>
            <div className="neumorphic-pill !cursor-default"><span className="text-muted-foreground">Role:</span> <span className="font-semibold ml-1">{isRecipient ? "Recipient" : "Sender"}</span></div>
          </div>

          {isRecipient && row.status === "pending" ? (
            <div className="grid grid-cols-3 gap-2">
              <button disabled={busy} onClick={() => call("accept_family_request")} className="neumorphic-pill bg-green-500/10 text-green-600 dark:text-green-400 font-semibold text-sm inline-flex items-center justify-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Accept
              </button>
              <button disabled={busy} onClick={() => call("decline_family_request")} className="neumorphic-pill bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold text-sm inline-flex items-center justify-center gap-1">
                <XCircle className="w-4 h-4" /> Decline
              </button>
              <button disabled={busy} onClick={() => call("block_family_request")} className="neumorphic-pill bg-red-500/10 text-red-600 dark:text-red-400 font-semibold text-sm inline-flex items-center justify-center gap-1">
                <Ban className="w-4 h-4" /> Block
              </button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-3">
              {row.status === "accepted" ? "This connection is active." : row.status === "declined" ? "You declined this request." : row.status === "blocked" ? "Sender is blocked." : "Waiting for response."}
            </p>
          )}

          <p className="text-[11px] text-muted-foreground italic text-center mt-6">
            Accepting shares medicine reminders and SOS alerts only. Your profile, Family ID, and account settings remain private.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default FamilyRequestDetails;
