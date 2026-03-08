import { useState, useEffect } from "react";
import { X, Trash2, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { MedicineResult } from "@/hooks/useMedicineSearch";
import { useLanguage } from "@/i18n/LanguageContext";

interface HistoryPanelProps {
  open: boolean;
  onClose: () => void;
  onRegenerate: (name: string) => void;
}

type HistoryItem = {
  id: string;
  medicine_name: string;
  ai_result: MedicineResult;
  searched_at: string;
};

const HistoryPanel = ({ open, onClose, onRegenerate }: HistoryPanelProps) => {
  const { t } = useLanguage();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open) fetchHistory();
  }, [open]);

  const fetchHistory = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("search_history")
      .select("*")
      .order("searched_at", { ascending: false })
      .limit(50);
    if (!error && data) setItems(data as any);
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    await supabase.from("search_history").delete().eq("id", id);
    setItems(prev => prev.filter(i => i.id !== id));
    toast.success(t("deleted"));
  };

  if (!open) return null;

  const grouped = items.reduce<Record<string, HistoryItem[]>>((acc, item) => {
    const date = new Date(item.searched_at).toLocaleDateString();
    if (!acc[date]) acc[date] = [];
    acc[date].push(item);
    return acc;
  }, {});

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center">
      <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
      <div className="relative neu-card w-full max-w-lg mx-4 max-h-[80vh] overflow-y-auto animate-fade-in">
        <div className="flex items-center justify-between mb-6 sticky top-0 bg-card pb-4">
          <h2 className="font-display text-xl font-bold text-foreground">{t("searchHistory")}</h2>
          <button onClick={onClose} className="capsule-btn p-2">
            <X className="w-4 h-4 text-foreground" />
          </button>
        </div>

        {loading ? (
          <p className="text-center text-muted-foreground py-8">{t("loading")}</p>
        ) : items.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">{t("noHistory")}</p>
        ) : (
          Object.entries(grouped).map(([date, dateItems]) => (
            <div key={date} className="mb-6">
              <p className="text-xs font-semibold text-muted-foreground mb-3">{date}</p>
              <div className="space-y-2">
                {dateItems.map(item => (
                  <div key={item.id} className="flex items-center justify-between p-3 rounded-2xl bg-background">
                    <span className="text-sm font-medium text-foreground">{item.medicine_name}</span>
                    <div className="flex gap-2">
                      <button onClick={() => { onRegenerate(item.medicine_name); onClose(); }} className="capsule-btn p-2">
                        <RefreshCw className="w-3.5 h-3.5 text-primary" />
                      </button>
                      <button onClick={() => handleDelete(item.id)} className="capsule-btn p-2">
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default HistoryPanel;
