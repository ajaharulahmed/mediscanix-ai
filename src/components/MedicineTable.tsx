import { Volume2, Star, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import type { MedicineResult } from "@/hooks/useMedicineSearch";

interface MedicineTableProps {
  medicineName: string;
  result: MedicineResult;
  loading?: boolean;
}

const MedicineTable = ({ medicineName, result, loading }: MedicineTableProps) => {
  const rows = [
    { label: "Dosage (मात्रा)", value: result.dosage },
    { label: "Timing (समय)", value: result.timing },
    { label: "Method (तरीका)", value: result.method },
    { label: "Meal Relation", value: result.meal_relation },
    { label: "Recovery Tips", value: result.recovery_tips },
  ];

  const isEmptyResult = !loading && rows.every(r => !r.value || r.value === "N/A");

  const handleSpeak = () => {
    // Cancel any ongoing speech first
    speechSynthesis.cancel();
    const text = rows.map(r => `${r.label}: ${r.value}`).join(". ");
    const utterance = new SpeechSynthesisUtterance(text);
    speechSynthesis.speak(utterance);
    toast.success("Reading aloud...");
  };

  const handleFavorite = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast.error("Please sign in to save favorites");
      return;
    }
    const { error } = await supabase.from("favorites").upsert({
      user_id: user.id,
      medicine_name: medicineName,
      ai_result: result as any,
    }, { onConflict: "user_id,medicine_name" });

    if (error) toast.error("Failed to save");
    else toast.success("Saved to favorites!");
  };

  if (loading) {
    return (
      <section className="max-w-2xl mx-auto mb-12 animate-fade-in">
        <div className="neu-card">
          <div className="flex items-center gap-3 mb-6">
            <Loader2 className="w-5 h-5 text-primary animate-spin" />
            <span className="text-sm font-semibold text-primary">Searching Databases...</span>
          </div>
          <Skeleton className="h-6 w-48 mb-4" />
          <Skeleton className="h-4 w-64 mb-6" />
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-start gap-4 p-4 rounded-2xl bg-background">
                <Skeleton className="h-4 w-[140px]" />
                <Skeleton className="h-4 flex-1" />
              </div>
            ))}
          </div>
          <Skeleton className="h-3 w-72 mx-auto mt-6" />
        </div>
      </section>
    );
  }

  if (isEmptyResult) {
    return (
      <section className="max-w-2xl mx-auto mb-12 animate-fade-in">
        <div className="neu-card flex flex-col items-center gap-4 py-10">
          <p className="text-destructive font-semibold text-center">
            Medicine not recognized. Please ensure the image is clear or check the spelling.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-2xl mx-auto mb-12 animate-fade-in">
      <div className="neu-card">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-display text-xl font-bold text-foreground">
              AI Analysis for {medicineName}
            </h3>
            {result.description && (
              <p className="text-sm text-muted-foreground mt-1">{result.description}</p>
            )}
          </div>
          <div className="flex gap-2">
            <button onClick={handleFavorite} className="capsule-btn p-3 group" aria-label="Save">
              <Star className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />
            </button>
            <button onClick={handleSpeak} className="capsule-btn p-3 group" aria-label="Read aloud">
              <Volume2 className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {rows.map((row, i) => (
            <div
              key={row.label}
              className="flex items-start gap-4 p-4 rounded-2xl bg-background animate-fade-in"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <span className="text-sm font-semibold text-primary whitespace-nowrap min-w-[140px]">
                {row.label}
              </span>
              <span className="text-sm text-foreground">{row.value}</span>
            </div>
          ))}
        </div>

        {result.warnings && (
          <div className="mt-4 p-3 rounded-2xl bg-destructive/10 text-sm text-destructive">
            ⚠️ {result.warnings}
          </div>
        )}

        <p className="text-xs text-muted-foreground mt-6 text-center">
          Source: Real-time AI Aggregation from Verified Medical Databases. Always consult your doctor.
        </p>
      </div>
    </section>
  );
};

export default MedicineTable;
