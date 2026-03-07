import { useState, useEffect } from "react";
import { X, Users, Search, Ban, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AdminPanelProps {
  open: boolean;
  onClose: () => void;
}

type UserProfile = {
  user_id: string;
  full_name: string | null;
  country: string | null;
  created_at: string;
};

type SearchLog = {
  id: string;
  user_id: string | null;
  search_type: string;
  query: string;
  created_at: string;
};

const AdminPanel = ({ open, onClose }: AdminPanelProps) => {
  const [tab, setTab] = useState<"activity" | "users">("activity");
  const [logs, setLogs] = useState<SearchLog[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const [verified, setVerified] = useState(false);

  useEffect(() => {
    if (!open) {
      setVerified(false);
      return;
    }
    // Server-side admin verification before loading any data
    const verify = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { onClose(); return; }
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .single();
      if (!data) {
        toast.error("Access denied.");
        onClose();
        return;
      }
      setVerified(true);
    };
    verify();
  }, [open]);

  useEffect(() => {
    if (!open || !verified) return;
    fetchData();
  }, [open, verified, tab]);

  const fetchData = async () => {
    setLoading(true);
    if (tab === "activity") {
      const { data } = await supabase
        .from("search_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      setLogs((data as any) || []);
    } else {
      const { data } = await supabase
        .from("profiles")
        .select("user_id, full_name, country, created_at")
        .order("created_at", { ascending: false });
      setUsers((data as any) || []);
    }
    setLoading(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center">
      <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
      <div className="relative neu-card w-full max-w-2xl mx-4 max-h-[85vh] overflow-hidden animate-fade-in flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-foreground">Admin Dashboard</h2>
          <button onClick={onClose} className="capsule-btn p-2">
            <X className="w-4 h-4 text-foreground" />
          </button>
        </div>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setTab("activity")}
            className={`capsule-btn px-5 py-2 text-sm font-semibold ${tab === "activity" ? "capsule-btn-primary" : "text-muted-foreground"}`}
          >
            <Search className="w-3.5 h-3.5 inline mr-1.5" /> Activity
          </button>
          <button
            onClick={() => setTab("users")}
            className={`capsule-btn px-5 py-2 text-sm font-semibold ${tab === "users" ? "capsule-btn-primary" : "text-muted-foreground"}`}
          >
            <Users className="w-3.5 h-3.5 inline mr-1.5" /> Users
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-6 h-6 text-primary animate-spin" />
            </div>
          ) : tab === "activity" ? (
            logs.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No activity logs yet</p>
            ) : (
              <div className="space-y-2">
                {logs.map(log => (
                  <div key={log.id} className="flex items-center justify-between p-3 rounded-2xl bg-background">
                    <div>
                      <span className="text-sm font-medium text-foreground">{log.query}</span>
                      <span className="text-xs text-muted-foreground ml-2 capsule-btn px-2 py-0.5">{log.search_type}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )
          ) : (
            users.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No users registered</p>
            ) : (
              <div className="space-y-2">
                {users.map(u => (
                  <div key={u.user_id} className="flex items-center justify-between p-3 rounded-2xl bg-background">
                    <div>
                      <span className="text-sm font-medium text-foreground">{u.full_name || "Unnamed"}</span>
                      <span className="text-xs text-muted-foreground ml-2">{u.country || ""}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(u.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
