import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type MedicineResult = {
  dosage: string;
  timing: string;
  method: string;
  meal_relation: string;
  recovery_tips: string;
  description?: string;
  warnings?: string;
};

export function useMedicineSearch() {
  const [result, setResult] = useState<MedicineResult | null>(null);
  const [medicineName, setMedicineName] = useState("");
  const [loading, setLoading] = useState(false);

  const search = async (name: string, language = "en") => {
    setLoading(true);
    setMedicineName(name);
    setResult(null);

    try {
      const { data, error } = await supabase.functions.invoke("medicine-search", {
        body: { medicineName: name, language },
      });

      if (error) throw error;

      if (data?.error) {
        toast.error(data.error);
        return null;
      }

      const resultData = data?.data as MedicineResult;
      setResult(resultData);

      // Save to history if user is logged in
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("search_history").insert({
          user_id: user.id,
          medicine_name: name,
          ai_result: resultData as any,
        });
      }

      return resultData;
    } catch (e: any) {
      console.error("Search error:", e);
      toast.error("Failed to search. Please try again.");
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { result, medicineName, loading, search, setResult, setMedicineName };
}
