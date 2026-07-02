import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Navigate } from "react-router-dom";
import { FolderHeart, Upload, Download, Trash2, Share2, Lock } from "lucide-react";
import { toast } from "sonner";
import V6Header from "@/components/V6Header";
import Footer from "@/components/Footer";
import FloatingSOS from "@/components/FloatingSOS";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type Doc = {
  id: string;
  title: string;
  category: string;
  storage_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  shared_with_family: boolean;
  created_at: string;
  group_id: string | null;
};

const Vault = () => {
  const { user, loading } = useAuth();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [uploading, setUploading] = useState(false);
  const [category, setCategory] = useState("general");
  const [groupId, setGroupId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: docsData } = await supabase
        .from("vault_documents")
        .select("*")
        .order("created_at", { ascending: false });
      setDocs((docsData as Doc[]) ?? []);
      const { data: g } = await supabase
        .from("family_groups")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();
      setGroupId((g as { id: string } | null)?.id ?? null);
    })();
  }, [user]);

  if (!loading && !user) return <Navigate to="/" replace />;

  const handleUpload = async (file: File) => {
    if (!user) return;
    setUploading(true);
    try {
      const path = `${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error: upErr } = await supabase.storage.from("health-vault").upload(path, file);
      if (upErr) throw upErr;
      const { data: inserted, error: insErr } = await supabase
        .from("vault_documents")
        .insert({
          user_id: user.id,
          group_id: groupId,
          title: file.name,
          category,
          storage_path: path,
          mime_type: file.type,
          size_bytes: file.size,
        })
        .select()
        .single();
      if (insErr) throw insErr;
      setDocs((prev) => [inserted as Doc, ...prev]);
      toast.success("Document uploaded securely");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (doc: Doc) => {
    const { data, error } = await supabase.storage
      .from("health-vault")
      .createSignedUrl(doc.storage_path, 300);
    if (error || !data?.signedUrl) return toast.error("Could not create signed URL");
    window.open(data.signedUrl, "_blank", "noopener");
  };

  const handleShareToggle = async (doc: Doc) => {
    if (!groupId && !doc.shared_with_family) {
      return toast.error("Create or join a family group first");
    }
    const next = !doc.shared_with_family;
    const { error } = await supabase
      .from("vault_documents")
      .update({ shared_with_family: next, group_id: groupId })
      .eq("id", doc.id);
    if (error) return toast.error(error.message);
    setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, shared_with_family: next, group_id: groupId } : d)));
    toast.success(next ? "Shared with family" : "Sharing revoked");
  };

  const handleDelete = async (doc: Doc) => {
    await supabase.storage.from("health-vault").remove([doc.storage_path]);
    await supabase.from("vault_documents").delete().eq("id", doc.id);
    setDocs((prev) => prev.filter((d) => d.id !== doc.id));
    toast.success("Deleted");
  };

  return (
    <div className="min-h-screen v6-bg">
      <Helmet>
        <title>Health Vault | MediScanix AI</title>
        <meta name="description" content="Securely store your medical documents with encrypted storage and signed sharing links." />
      </Helmet>
      <V6Header onMenuToggle={() => {}} user={user} onAuthClick={() => {}} />

      <main className="container mx-auto px-4 py-8 pb-32">
        <div className="mb-6 flex items-center gap-3">
          <FolderHeart className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold v6-gradient-text">Health Vault</h1>
            <p className="text-sm text-muted-foreground flex items-center gap-1"><Lock className="w-3 h-3" /> Private, encrypted, family-shareable via signed URLs.</p>
          </div>
        </div>

        <div className="glass-card p-5 mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="neumorphic-pill bg-transparent text-sm px-4 py-2"
            >
              <option value="general">General</option>
              <option value="prescription">Prescription</option>
              <option value="report">Lab Report</option>
              <option value="scan">Scan (MRI/CT/X-Ray)</option>
              <option value="insurance">Insurance</option>
            </select>
            <label className={`neumorphic-pill inline-flex items-center gap-2 cursor-pointer ${uploading ? "opacity-50" : ""}`}>
              <Upload className="w-4 h-4" /> {uploading ? "Uploading..." : "Upload Document"}
              <input
                type="file"
                className="hidden"
                disabled={uploading}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUpload(f);
                  e.target.value = "";
                }}
              />
            </label>
            <span className="text-xs text-muted-foreground">Max ~25MB per file recommended.</span>
          </div>
        </div>

        <div className="grid gap-3">
          {docs.length === 0 && (
            <div className="glass-card p-8 text-center text-muted-foreground">
              No documents yet. Upload prescriptions, lab reports, and scans — they'll be encrypted at rest.
            </div>
          )}
          {docs.map((d) => (
            <div key={d.id} className="glass-card p-4 flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[200px]">
                <p className="font-semibold text-foreground">{d.title}</p>
                <p className="text-xs text-muted-foreground">
                  {d.category} • {d.mime_type || "file"} • {d.size_bytes ? `${Math.round(d.size_bytes / 1024)} KB` : ""} • {new Date(d.created_at).toLocaleDateString()}
                </p>
              </div>
              <button onClick={() => handleDownload(d)} className="neumorphic-pill text-sm inline-flex items-center gap-1">
                <Download className="w-4 h-4" /> Signed URL
              </button>
              <button onClick={() => handleShareToggle(d)} className="neumorphic-pill text-sm inline-flex items-center gap-1">
                <Share2 className="w-4 h-4" /> {d.shared_with_family ? "Shared" : "Share family"}
              </button>
              <button onClick={() => handleDelete(d)} className="neumorphic-pill text-sm inline-flex items-center gap-1 text-red-500">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <p className="text-xs text-muted-foreground italic mt-6 text-center">
          This is AI-generated guidance. Always consult your doctor for medical advice.
        </p>
      </main>

      <Footer />
      <FloatingSOS />
    </div>
  );
};

export default Vault;
