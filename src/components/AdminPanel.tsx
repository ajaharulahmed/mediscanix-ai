import { useState, useEffect, useMemo } from "react";
import { X, Users, Search, Loader2, Trash2, BarChart3, MessageSquare, Download, ShieldCheck, FileText, Droplet, Phone, Sparkles, Lock } from "lucide-react";
import AdminCopilot from "@/components/AdminCopilot";
import AdminSecurityPanel, { useAdminMfa } from "@/components/AdminSecurityPanel";
import FeedbackImage from "@/components/FeedbackImage";

import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";
import { generateTablePdf } from "@/lib/pdf";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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
  gender: string | null;
  medical_conditions: string | null;
};

type SearchLog = { id: string; user_id: string | null; search_type: string; query: string; created_at: string };
type FeedbackEntry = { id: string; user_id: string | null; rating: number; comment: string | null; image_url: string | null; created_at: string };
type AuditEntry = { id: string; admin_user_id: string; target_user_id: string | null; action: string; details: any; created_at: string };
type BloodDonor = { id: string; name: string; blood_group: string; gender: string; age: number; phone: string; pin_code: string; city: string | null; created_at: string };
type BloodReceiver = { id: string; name: string; gender: string; required_blood_group: string; phone: string; pin_code: string; created_at: string };

const SENSITIVE_TABS = ["users", "activity", "audit", "blood"] as string[];

const AdminPanel = ({ open, onClose }: AdminPanelProps) => {
  const { t } = useLanguage();
  const mfa = useAdminMfa();
  const [tab, setTab] = useState<"analytics" | "activity" | "users" | "feedback" | "audit" | "blood" | "copilot" | "security">("analytics");
  const [logs, setLogs] = useState<SearchLog[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [feedback, setFeedback] = useState<FeedbackEntry[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [donors, setDonors] = useState<BloodDonor[]>([]);
  const [receivers, setReceivers] = useState<BloodReceiver[]>([]);
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{ id: string; name: string } | null>(null);
  const [feedbackFilter, setFeedbackFilter] = useState<"all" | "guest" | "registered" | "with-image" | "1" | "2" | "3" | "4" | "5">("all");
  const [feedbackSearch, setFeedbackSearch] = useState("");

  useEffect(() => {
    if (!open) { setVerified(false); return; }
    const verify = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { onClose(); return; }
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").single();
      if (!data) { toast.error(t("accessDenied")); onClose(); return; }
      setVerified(true);
      // Admin access log entry for every panel session
      await supabase.from("admin_audit_log").insert({
        admin_user_id: user.id,
        action: "admin_panel_opened",
        details: { at: new Date().toISOString() },
      });
    };
    verify();
  }, [open]);

  useEffect(() => {
    if (!open || !verified) return;
    if (tab === "copilot" || tab === "security") { setLoading(false); return; }
    fetchData();
  }, [open, verified, tab]);


  const [profileMap, setProfileMap] = useState<Record<string, string>>({});

  const fetchData = async () => {
    setLoading(true);
    if (tab === "activity") {
      const { data } = await supabase.from("search_logs").select("*").order("created_at", { ascending: false }).limit(500);
      const rows = (data as any) || [];
      setLogs(rows);
      await hydrateProfiles(rows.map((r: any) => r.user_id).filter(Boolean));
    } else if (tab === "feedback") {
      const { data } = await supabase.from("feedback").select("*").order("created_at", { ascending: false }).limit(500);
      const rows = (data as any) || [];
      setFeedback(rows);
      await hydrateProfiles(rows.map((r: any) => r.user_id).filter(Boolean));
    } else if (tab === "audit") {
      const { data } = await supabase.from("admin_audit_log").select("*").order("created_at", { ascending: false }).limit(500);
      setAudit((data as any) || []);
    } else if (tab === "blood") {
      const [d, r] = await Promise.all([
        supabase.from("blood_donors").select("*").order("created_at", { ascending: false }).limit(500),
        supabase.from("blood_receivers").select("*").order("created_at", { ascending: false }).limit(500),
      ]);
      setDonors((d.data as any) || []);
      setReceivers((r.data as any) || []);
    } else {
      const { data } = await supabase
        .from("profiles")
        .select("user_id, full_name, country, created_at, phone, blood_group, date_of_birth, weight, height, gender, medical_conditions")
        .order("created_at", { ascending: false });
      setUsers((data as any) || []);
    }
    setLoading(false);
  };

  const hydrateProfiles = async (ids: string[]) => {
    const unique = Array.from(new Set(ids)).filter(id => !(id in profileMap));
    if (unique.length === 0) return;
    const { data } = await supabase.from("profiles").select("user_id, full_name").in("user_id", unique);
    const map: Record<string, string> = { ...profileMap };
    (data || []).forEach((p: any) => { map[p.user_id] = p.full_name || ""; });
    setProfileMap(map);
  };

  const userLabel = (id: string | null) =>
    !id ? "Guest" : (profileMap[id] || `User ${id.slice(0, 8)}`);

  const filteredFeedback = useMemo(() => {
    return feedback.filter(f => {
      if (feedbackFilter === "guest" && f.user_id) return false;
      if (feedbackFilter === "registered" && !f.user_id) return false;
      if (feedbackFilter === "with-image" && !f.image_url) return false;
      if (["1","2","3","4","5"].includes(feedbackFilter) && f.rating !== Number(feedbackFilter)) return false;
      const q = feedbackSearch.trim().toLowerCase();
      if (!q) return true;
      return (f.comment || "").toLowerCase().includes(q)
        || (f.user_id || "guest").toLowerCase().includes(q)
        || userLabel(f.user_id).toLowerCase().includes(q);
    });
  }, [feedback, feedbackFilter, feedbackSearch, profileMap]);

  const currentRows = (): { rows: any[]; filename: string; headers: string[] } => {
    if (tab === "users") return { rows: users, filename: "users", headers: ["full_name","gender","date_of_birth","blood_group","weight","height","country","phone","medical_conditions","created_at"] };
    if (tab === "activity") return {
      rows: logs.map(l => ({ ...l, user_name: userLabel(l.user_id) })),
      filename: "activity",
      headers: ["created_at","user_name","search_type","query","user_id"],
    };
    if (tab === "feedback") return {
      rows: filteredFeedback.map(f => ({ ...f, user_name: userLabel(f.user_id) })),
      filename: "feedback",
      headers: ["created_at","user_name","rating","comment","user_id"],
    };
    if (tab === "audit") return { rows: audit.map(a => ({ ...a, details: JSON.stringify(a.details ?? {}) })), filename: "audit-log", headers: ["created_at","action","admin_user_id","target_user_id","details"] };
    if (tab === "blood") return {
      rows: donors,
      filename: "blood-donors",
      headers: ["created_at","name","blood_group","gender","age","phone","pin_code","city"],
    };
    return { rows: [], filename: "export", headers: [] };
  };

  const deleteDonor = async (id: string) => {
    const { data, error } = await supabase.functions.invoke("admin-delete-blood-donor", { body: { donorId: id } });
    if (error || data?.error) { toast.error(data?.error || error?.message || t("failedDeleteUser")); return; }
    setDonors(prev => prev.filter(d => d.id !== id));
    toast.success(t("delete") + " ✓");
  };

  const bloodStats = useMemo(() => {
    const byGroup: Record<string, number> = {};
    const byGender: Record<string, number> = {};
    donors.forEach(d => {
      byGroup[d.blood_group] = (byGroup[d.blood_group] || 0) + 1;
      byGender[d.gender] = (byGender[d.gender] || 0) + 1;
    });
    return { byGroup, byGender };
  }, [donors]);

  const exportCsv = () => {
    const { rows, filename, headers } = currentRows();
    if (rows.length === 0) { toast.error(t("noActivityLogs")); return; }
    const escape = (v: any) => {
      const s = v === null || v === undefined ? "" : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [headers.join(","), ...rows.map(r => headers.map(h => escape(r[h])).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${filename}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = async () => {
    const { rows, filename, headers } = currentRows();
    if (rows.length === 0) { toast.error(t("noActivityLogs")); return; }
    await generateTablePdf({
      title: filename.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase()),
      headers,
      rows: rows.map(r => headers.map(h => r[h])),
      filename: `${filename}.pdf`,
    });
  };


  const performDelete = async () => {
    if (!confirmTarget) return;
    const targetUserId = confirmTarget.id;
    setDeleting(targetUserId);
    setConfirmTarget(null);
    try {
      const { data, error } = await supabase.functions.invoke("admin-delete-user", { body: { targetUserId } });
      if (error || data?.error) {
        toast.error(data?.error || t("failedDeleteUser"));
      } else {
        toast.success(t("userDeleted"));
        setUsers(prev => prev.filter(u => u.user_id !== targetUserId));
      }
    } catch {
      toast.error(t("failedDeleteUser"));
    }
    setDeleting(null);
  };

  const analytics = useMemo(() => {
    const total = users.length;
    const byGender: Record<string, number> = {};
    const byCountry: Record<string, number> = {};
    const byBlood: Record<string, number> = {};
    const byDisease: Record<string, number> = {};
    let weightSum = 0, weightCount = 0, heightSum = 0, heightCount = 0;

    users.forEach(u => {
      const g = u.gender || "Unspecified";
      byGender[g] = (byGender[g] || 0) + 1;
      const c = u.country || "Unknown";
      byCountry[c] = (byCountry[c] || 0) + 1;
      if (u.blood_group) byBlood[u.blood_group] = (byBlood[u.blood_group] || 0) + 1;
      if (u.medical_conditions) {
        u.medical_conditions.split(/[,;\n]/).map(s => s.trim()).filter(Boolean).forEach(d => {
          const key = d.toLowerCase();
          byDisease[key] = (byDisease[key] || 0) + 1;
        });
      }
      if (u.weight) { weightSum += Number(u.weight); weightCount++; }
      if (u.height) { heightSum += Number(u.height); heightCount++; }
    });

    return {
      total,
      byGender,
      byCountry,
      byBlood,
      byDisease,
      avgWeight: weightCount ? (weightSum / weightCount).toFixed(1) : "—",
      avgHeight: heightCount ? (heightSum / heightCount).toFixed(1) : "—",
    };
  }, [users]);

  if (!open) return null;

  const StatCard = ({ label, value }: { label: string; value: string | number }) => (
    <div className="p-3 rounded-2xl bg-background border border-border">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-xl font-bold text-foreground">{value}</div>
    </div>
  );

  const BreakdownList = ({ title, data }: { title: string; data: Record<string, number> }) => {
    const entries = Object.entries(data).sort((a, b) => b[1] - a[1]).slice(0, 12);
    const max = Math.max(1, ...entries.map(([, v]) => v));
    return (
      <div className="p-3 rounded-2xl bg-background border border-border">
        <h4 className="text-sm font-semibold text-foreground mb-2">{title}</h4>
        {entries.length === 0 ? (
          <p className="text-xs text-muted-foreground">No data</p>
        ) : (
          <div className="space-y-1.5">
            {entries.map(([k, v]) => (
              <div key={k}>
                <div className="flex justify-between text-xs mb-0.5">
                  <span className="text-foreground capitalize truncate mr-2">{k}</span>
                  <span className="text-muted-foreground font-medium">{v}</span>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-primary" style={{ width: `${(v / max) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center">
      <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
      <div className="relative neu-card w-full h-full sm:h-auto sm:max-w-5xl sm:mx-4 sm:max-h-[90vh] overflow-hidden animate-fade-in flex flex-col rounded-none sm:rounded-3xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-foreground">{t("adminDashboard")}</h2>
          <button onClick={onClose} className="capsule-btn p-2"><X className="w-4 h-4 text-foreground" /></button>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-4 pb-1">
          <button onClick={() => setTab("analytics")} className={`capsule-btn px-3 py-2 text-xs font-semibold whitespace-nowrap ${tab === "analytics" ? "capsule-btn-primary" : "text-muted-foreground"}`}>
            <BarChart3 className="w-3.5 h-3.5 inline mr-1.5" /> Analytics
          </button>
          <button onClick={() => setTab("users")} className={`capsule-btn px-3 py-2 text-xs font-semibold whitespace-nowrap ${tab === "users" ? "capsule-btn-primary" : "text-muted-foreground"}`}>
            <Users className="w-3.5 h-3.5 inline mr-1.5" /> {t("users")}
          </button>
          <button onClick={() => setTab("activity")} className={`capsule-btn px-3 py-2 text-xs font-semibold whitespace-nowrap ${tab === "activity" ? "capsule-btn-primary" : "text-muted-foreground"}`}>
            <Search className="w-3.5 h-3.5 inline mr-1.5" /> {t("activity")}
          </button>
          <button onClick={() => setTab("feedback")} className={`capsule-btn px-3 py-2 text-xs font-semibold whitespace-nowrap ${tab === "feedback" ? "capsule-btn-primary" : "text-muted-foreground"}`}>
            <MessageSquare className="w-3.5 h-3.5 inline mr-1.5" /> {t("feedback")}
          </button>
          <button onClick={() => setTab("audit")} className={`capsule-btn px-3 py-2 text-xs font-semibold whitespace-nowrap ${tab === "audit" ? "capsule-btn-primary" : "text-muted-foreground"}`}>
            <ShieldCheck className="w-3.5 h-3.5 inline mr-1.5" /> Audit
          </button>
          <button onClick={() => setTab("blood")} className={`capsule-btn px-3 py-2 text-xs font-semibold whitespace-nowrap ${tab === "blood" ? "capsule-btn-primary" : "text-muted-foreground"}`}>
            <Droplet className="w-3.5 h-3.5 inline mr-1.5" /> {t("bloodBank")}
          </button>
          <button onClick={() => setTab("copilot")} className={`capsule-btn px-3 py-2 text-xs font-semibold whitespace-nowrap ${tab === "copilot" ? "capsule-btn-primary" : "text-muted-foreground"}`}>
            <Sparkles className="w-3.5 h-3.5 inline mr-1.5" /> Copilot
          </button>
          <button onClick={() => setTab("security")} className={`capsule-btn px-3 py-2 text-xs font-semibold whitespace-nowrap ${tab === "security" ? "capsule-btn-primary" : "text-muted-foreground"}`}>
            <Lock className="w-3.5 h-3.5 inline mr-1.5" /> Security &amp; Roles
          </button>
          {tab !== "analytics" && tab !== "copilot" && tab !== "security" && (


            <div className="flex gap-1 ml-auto">
              <button onClick={exportCsv} className="capsule-btn px-3 py-2 text-xs font-semibold whitespace-nowrap">
                <Download className="w-3.5 h-3.5 inline mr-1.5" /> CSV
              </button>
              <button onClick={exportPdf} className="capsule-btn capsule-btn-primary px-3 py-2 text-xs font-semibold whitespace-nowrap">
                <FileText className="w-3.5 h-3.5 inline mr-1.5" /> PDF
              </button>
            </div>
          )}
        </div>

        {tab === "feedback" && (
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={feedbackSearch} onChange={e => setFeedbackSearch(e.target.value)}
                placeholder="Search comments or user id..."
                className="neu-input w-full pl-8 py-2 text-xs text-foreground placeholder:text-muted-foreground"
              />
            </div>
            <select
              value={feedbackFilter} onChange={e => setFeedbackFilter(e.target.value as any)}
              className="neu-input py-2 text-xs text-foreground"
            >
              <option value="all">All feedback</option>
              <option value="guest">Guest only</option>
              <option value="registered">Registered only</option>
              <option value="with-image">With photo</option>
              <option value="5">★★★★★ (5)</option>
              <option value="4">★★★★ (4)</option>
              <option value="3">★★★ (3)</option>
              <option value="2">★★ (2)</option>
              <option value="1">★ (1)</option>
            </select>
            <span className="text-xs text-muted-foreground">{filteredFeedback.length} / {feedback.length}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {tab === "security" ? (
            <AdminSecurityPanel onMfaChange={mfa.refresh} />
          ) : tab === "copilot" ? (
            <AdminCopilot />
          ) : SENSITIVE_TABS.includes(tab) && !mfa.loading && !mfa.enrolled ? (
            <div className="text-center py-12 px-6">
              <Lock className="w-8 h-8 text-amber-500 mx-auto mb-3" />
              <p className="font-semibold text-foreground mb-1">Two-factor authentication required</p>
              <p className="text-sm text-muted-foreground mb-4">
                This section contains sensitive user data. Enable 2FA on your admin account to unlock it.
              </p>
              <button onClick={() => setTab("security")} className="capsule-btn capsule-btn-primary px-4 py-2 text-xs font-semibold">
                Go to Security &amp; Roles
              </button>
            </div>
          ) : loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 text-primary animate-spin" /></div>

          ) : tab === "analytics" ? (

            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard label="Total Users" value={analytics.total} />
                <StatCard label="Male" value={analytics.byGender["Male"] || 0} />
                <StatCard label="Female" value={analytics.byGender["Female"] || 0} />
                <StatCard label="Other / N.A." value={(analytics.byGender["Other"] || 0) + (analytics.byGender["Unspecified"] || 0) + (analytics.byGender["Prefer not to say"] || 0)} />
                <StatCard label="Avg Weight (kg)" value={analytics.avgWeight} />
                <StatCard label="Avg Height (cm)" value={analytics.avgHeight} />
                <StatCard label="Countries" value={Object.keys(analytics.byCountry).filter(c => c !== "Unknown").length} />
                <StatCard label="Diseases Tracked" value={Object.keys(analytics.byDisease).length} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <BreakdownList title="By Gender" data={analytics.byGender} />
                <BreakdownList title="By Country" data={analytics.byCountry} />
                <BreakdownList title="By Blood Group" data={analytics.byBlood} />
                <BreakdownList title="Diseases / Conditions" data={analytics.byDisease} />
              </div>
            </div>
          ) : tab === "activity" ? (
            logs.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">{t("noActivityLogs")}</p>
            ) : (
              <div className="space-y-2">
                {logs.map(log => {
                  const isImg = /image|photo|camera|gallery|ocr|scan/i.test(log.search_type);
                  return (
                    <div key={log.id} className="flex items-start justify-between p-3 rounded-2xl bg-background gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-foreground">{userLabel(log.user_id)}</span>
                          <span className="text-xs text-muted-foreground capsule-btn px-2 py-0.5">{log.search_type}</span>
                          {isImg && <span className="text-[10px] text-primary capsule-btn px-2 py-0.5">📷 image</span>}
                        </div>
                        <span className="text-sm text-foreground truncate block mt-1">{log.query}</span>
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</span>
                    </div>
                  );
                })}
              </div>
            )
          ) : tab === "feedback" ? (
            filteredFeedback.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">{t("noFeedback")}</p>
            ) : (
              <div className="space-y-2">
                {filteredFeedback.map(f => (
                  <div key={f.id} className="p-3 rounded-2xl bg-background border border-border">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-semibold tracking-wide" style={{ color: "#FFD700" }}>
                        {"★".repeat(f.rating)}{"☆".repeat(Math.max(0, 5 - f.rating))}
                      </span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{new Date(f.created_at).toLocaleString()}</span>
                    </div>
                    {f.comment && <p className="text-sm text-foreground whitespace-pre-wrap break-words">{f.comment}</p>}
                    {f.image_url && <FeedbackImage value={f.image_url} />}
                    <p className="text-[11px] text-muted-foreground mt-1">{userLabel(f.user_id)}</p>
                  </div>
                ))}
              </div>
            )
          ) : tab === "audit" ? (
            audit.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">{t("noActivityLogs")}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50">
                    <tr className="text-left text-muted-foreground">
                      <th className="p-2">When</th>
                      <th className="p-2">Action</th>
                      <th className="p-2">Admin ID</th>
                      <th className="p-2">Target User ID</th>
                      <th className="p-2">Snapshot</th>
                    </tr>
                  </thead>
                  <tbody>
                    {audit.map(a => (
                      <tr key={a.id} className="border-t border-border hover:bg-muted/30">
                        <td className="p-2 text-muted-foreground whitespace-nowrap">{new Date(a.created_at).toLocaleString()}</td>
                        <td className="p-2 text-foreground">{a.action}</td>
                        <td className="p-2 text-foreground font-mono text-[10px] break-all">{a.admin_user_id}</td>
                        <td className="p-2 text-foreground font-mono text-[10px] break-all">{a.target_user_id || "—"}</td>
                        <td className="p-2 text-foreground max-w-[260px] truncate" title={JSON.stringify(a.details)}>{JSON.stringify(a.details)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : tab === "blood" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard label={t("totalDonors")} value={donors.length} />
                <StatCard label={t("totalReceivers")} value={receivers.length} />
                <StatCard label="Male donors" value={bloodStats.byGender["Male"] || 0} />
                <StatCard label="Female donors" value={bloodStats.byGender["Female"] || 0} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <BreakdownList title={t("donorsByGroup")} data={bloodStats.byGroup} />
                <BreakdownList title={t("donorsByGender")} data={bloodStats.byGender} />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-foreground mb-2 inline-flex items-center gap-1.5">
                  <Droplet className="w-4 h-4 text-destructive" fill="currentColor" /> {t("livedonorList")}
                </h4>
                {donors.length === 0 ? (
                  <p className="text-center text-muted-foreground py-6 text-xs">No donors registered yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-muted/50">
                        <tr className="text-left text-muted-foreground">
                          <th className="p-2">When</th>
                          <th className="p-2">Name</th>
                          <th className="p-2">Group</th>
                          <th className="p-2">Gender</th>
                          <th className="p-2">Age</th>
                          <th className="p-2">Phone</th>
                          <th className="p-2">PIN</th>
                          <th className="p-2">City</th>
                          <th className="p-2"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {donors.map(d => (
                          <tr key={d.id} className="border-t border-border hover:bg-muted/30">
                            <td className="p-2 text-muted-foreground whitespace-nowrap">{new Date(d.created_at).toLocaleDateString()}</td>
                            <td className="p-2 text-foreground font-medium">{d.name}</td>
                            <td className="p-2 text-destructive font-bold">{d.blood_group}</td>
                            <td className="p-2 text-foreground">{d.gender}</td>
                            <td className="p-2 text-foreground">{d.age}</td>
                            <td className="p-2">
                              <a href={`tel:${d.phone}`} className="text-primary inline-flex items-center gap-1">
                                <Phone className="w-3 h-3" /> {d.phone}
                              </a>
                            </td>
                            <td className="p-2 text-foreground">{d.pin_code}</td>
                            <td className="p-2 text-foreground">{d.city || "—"}</td>
                            <td className="p-2">
                              <button onClick={() => deleteDonor(d.id)}
                                className="capsule-btn p-1.5 text-destructive hover:bg-destructive/10"
                                title={t("delete")}>
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : (
            users.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">{t("noUsersRegistered")}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50">
                    <tr className="text-left text-muted-foreground">
                      <th className="p-2">Name</th>
                      <th className="p-2">Gender</th>
                      <th className="p-2">DOB</th>
                      <th className="p-2">Blood</th>
                      <th className="p-2">Weight</th>
                      <th className="p-2">Height</th>
                      <th className="p-2">Country</th>
                      <th className="p-2">Phone</th>
                      <th className="p-2">Conditions</th>
                      <th className="p-2">Joined</th>
                      <th className="p-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.user_id} className="border-t border-border hover:bg-muted/30">
                        <td className="p-2 font-medium text-foreground">{u.full_name || "—"}</td>
                        <td className="p-2 text-foreground">{u.gender || "—"}</td>
                        <td className="p-2 text-foreground">{u.date_of_birth || "—"}</td>
                        <td className="p-2 text-foreground">{u.blood_group || "—"}</td>
                        <td className="p-2 text-foreground">{u.weight ? `${u.weight} kg` : "—"}</td>
                        <td className="p-2 text-foreground">{u.height ? `${u.height} cm` : "—"}</td>
                        <td className="p-2 text-foreground">{u.country || "—"}</td>
                        <td className="p-2 text-foreground">{u.phone || "—"}</td>
                        <td className="p-2 text-foreground max-w-[180px] truncate" title={u.medical_conditions || ""}>{u.medical_conditions || "—"}</td>
                        <td className="p-2 text-muted-foreground whitespace-nowrap">{new Date(u.created_at).toLocaleDateString()}</td>
                        <td className="p-2">
                          <button
                            onClick={() => setConfirmTarget({ id: u.user_id, name: u.full_name || "" })}
                            disabled={deleting === u.user_id}
                            className="capsule-btn p-1.5 text-destructive hover:bg-destructive/10 transition-colors"
                            title={t("delete")}
                          >
                            {deleting === u.user_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      </div>

      <AlertDialog open={!!confirmTarget} onOpenChange={(o) => !o && setConfirmTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("confirmDeleteUserTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmTarget?.name ? `"${confirmTarget.name}" — ` : ""}{t("confirmDeleteUserDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={performDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminPanel;
