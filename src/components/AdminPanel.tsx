import { useState, useEffect } from "react";
import { X, Users, Search, Loader2, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";

interface AdminPanelProps {
  open: boolean;
  onClose: () => void;
}

type UserProfile = {
  user_id: string;
  full_name: string | null;
  country: string | null;
  created_at: string;
  phone: string | null;
  blood_group: string | null;
  date_of_birth: string | null;
  weight: number | null;
  height: number | null;
};

type SearchLog = { id: string; user_id: string | null; search_type: string; query: string; created_at: string };

const AdminPanel = ({ open, onClose }: AdminPanelProps) => {
  const { t } = useLanguage();
  const [tab, setTab] = useState<"activity" | "users">("activity");
  const [logs, setLogs] = useState<SearchLog[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (!open) { setVerified(false); return; }
    const verify = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { onClose(); return; }
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").single();
      if (!data) { toast.error(t("accessDenied")); onClose(); return; }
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
      const { data } = await supabase.from("search_logs").select("*").order("created_at", { ascending: false }).limit(100);
      setLogs((data as any) || []);
    } else {
      const { data } = await supabase.from("profiles").select("user_id, full_name, country, created_at, phone, blood_group, date_of_birth, weight, height").order("created_at", { ascending: false });
      setUsers((data as any) || []);
    }
    setLoading(false);
  };

  const handleDeleteUser = async (targetUserId: string, userName: string) => {
    if (!confirm(`Are you sure you want to delete user "${userName || "Unnamed"}"? This action cannot be undone.`)) return;
    setDeleting(targetUserId);
    try {
      const { data, error } = await supabase.functions.invoke("admin-delete-user", {
        body: { targetUserId },
      });
      if (error || data?.error) {
        toast.error(data?.error || "Failed to delete user");
      } else {
        toast.success("User deleted successfully");
        setUsers(prev => prev.filter(u => u.user_id !== targetUserId));
      }
    } catch {
      toast.error("Failed to delete user");
    }
    setDeleting(null);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center">
      <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
      <div className="relative neu-card w-full max-w-2xl mx-4 max-h-[85vh] overflow-hidden animate-fade-in flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-foreground">{t("adminDashboard")}</h2>
          <button onClick={onClose} className="capsule-btn p-2"><X className="w-4 h-4 text-foreground" /></button>
        </div>

        <div className="flex gap-2 mb-4">
          <button onClick={() => setTab("activity")} className={`capsule-btn px-5 py-2 text-sm font-semibold ${tab === "activity" ? "capsule-btn-primary" : "text-muted-foreground"}`}>
            <Search className="w-3.5 h-3.5 inline mr-1.5" /> {t("activity")}
          </button>
          <button onClick={() => setTab("users")} className={`capsule-btn px-5 py-2 text-sm font-semibold ${tab === "users" ? "capsule-btn-primary" : "text-muted-foreground"}`}>
            <Users className="w-3.5 h-3.5 inline mr-1.5" /> {t("users")}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 text-primary animate-spin" /></div>
          ) : tab === "activity" ? (
            logs.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">{t("noActivityLogs")}</p>
            ) : (
              <div className="space-y-2">
                {logs.map(log => (
                  <div key={log.id} className="flex items-center justify-between p-3 rounded-2xl bg-background">
                    <div>
                      <span className="text-sm font-medium text-foreground">{log.query}</span>
                      <span className="text-xs text-muted-foreground ml-2 capsule-btn px-2 py-0.5">{log.search_type}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">{new Date(log.created_at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )
          ) : (
            users.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">{t("noUsersRegistered")}</p>
            ) : (
              <div className="space-y-3">
                {users.map(u => (
                  <div key={u.user_id} className="p-4 rounded-2xl bg-background space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-foreground">{u.full_name || "Unnamed"}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</span>
                        <button
                          onClick={() => handleDeleteUser(u.user_id, u.full_name || "")}
                          disabled={deleting === u.user_id}
                          className="capsule-btn p-1.5 text-destructive hover:bg-destructive/10 transition-colors"
                          title="Delete user"
                        >
                          {deleting === u.user_id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                      {u.phone && (
                        <div className="bg-muted/50 rounded-xl px-2 py-1">
                          <span className="text-muted-foreground">{t("phoneNumber")}:</span>{" "}
                          <span className="text-foreground font-medium">{u.phone}</span>
                        </div>
                      )}
                      {u.blood_group && (
                        <div className="bg-muted/50 rounded-xl px-2 py-1">
                          <span className="text-muted-foreground">{t("bloodGroup")}:</span>{" "}
                          <span className="text-foreground font-medium">{u.blood_group}</span>
                        </div>
                      )}
                      {u.date_of_birth && (
                        <div className="bg-muted/50 rounded-xl px-2 py-1">
                          <span className="text-muted-foreground">{t("dateOfBirth")}:</span>{" "}
                          <span className="text-foreground font-medium">{u.date_of_birth}</span>
                        </div>
                      )}
                      {u.weight && (
                        <div className="bg-muted/50 rounded-xl px-2 py-1">
                          <span className="text-muted-foreground">{t("weight")}:</span>{" "}
                          <span className="text-foreground font-medium">{u.weight} kg</span>
                        </div>
                      )}
                      {u.height && (
                        <div className="bg-muted/50 rounded-xl px-2 py-1">
                          <span className="text-muted-foreground">{t("height")}:</span>{" "}
                          <span className="text-foreground font-medium">{u.height} cm</span>
                        </div>
                      )}
                      {u.country && (
                        <div className="bg-muted/50 rounded-xl px-2 py-1">
                          <span className="text-muted-foreground">{t("locationCountry")}:</span>{" "}
                          <span className="text-foreground font-medium">{u.country}</span>
                        </div>
                      )}
                    </div>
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
