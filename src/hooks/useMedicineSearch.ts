import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { SearchCategory } from "@/components/CategorySelector";

export type MedicineResult = {
  dosage: string;
  timing: string;
  method: string;
  meal_relation: string;
  recovery_tips: string;
  description?: string;
  warnings?: string;
  medicine_name?: string;
  ocr_confidence?: string;
  error_message?: string;
};

export type FruitResult = {
  best_time_to_eat: string;
  benefits: string;
  nutrients: string;
  usage: string;
  description?: string;
  warnings?: string;
  error_message?: string;
};

export type VegetableResult = {
  consumption_method: string;
  key_benefits: string;
  nutrients: string;
  pro_tip: string;
  description?: string;
  warnings?: string;
  error_message?: string;
};

export function useMedicineSearch() {
  const [result, setResult] = useState<MedicineResult | FruitResult | VegetableResult | null>(null);
  const [medicineName, setMedicineName] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeCategory, setActiveCategory] = useState<SearchCategory>("medicines");

  const search = async (name: string, language = "en", category: SearchCategory = "medicines", userProfile?: { date_of_birth?: string | null; weight?: number | null; height?: number | null; blood_group?: string | null }) => {
    setLoading(true);
    setMedicineName(name);
    setResult(null);
    setActiveCategory(category);

    try {
      const { data, error } = await supabase.functions.invoke("medicine-search", {
        body: { medicineName: name, language, category, userProfile },
      });

      if (error) throw error;
      if (data?.error) { toast.error(data.error); return null; }

      const resultData = data?.data;
      if (resultData?.error_message) { toast.error(resultData.error_message); return null; }

      setResult(resultData);

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("search_history").insert({
          user_id: user.id,
          medicine_name: `${category === "fruits" ? "🍎" : category === "vegetables" ? "🥬" : "💊"} ${name}`,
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

  const analyzeImage = async (file: File, language = "en") => {
    setLoading(true);
    setMedicineName("Analyzing image...");
    setResult(null);
    setActiveCategory("medicines");

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result.split(",")[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const { data, error } = await supabase.functions.invoke("medicine-image-analyze", {
        body: { imageBase64: base64, language },
      });

      if (error) throw error;
      if (data?.error) { toast.error(data.error); return null; }

      const resultData = data?.data;
      if (resultData?.error_message) { toast.error(resultData.error_message); return null; }

      const detectedName = resultData.medicine_name || "Unknown Medicine";
      setMedicineName(detectedName);
      setResult(resultData as MedicineResult);

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("search_history").insert({
          user_id: user.id,
          medicine_name: detectedName,
          ai_result: resultData as any,
        });
      }

      return resultData;
    } catch (e: any) {
      console.error("Image analysis error:", e);
      toast.error("Failed to analyze image. Please try again.");
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { result, medicineName, loading, search, analyzeImage, setResult, setMedicineName, activeCategory };
}
