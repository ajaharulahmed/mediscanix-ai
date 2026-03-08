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
  medicine_name?: string;
  ocr_confidence?: string;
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

      const resultData = data?.data;
      
      // Check for medicine validation error
      if (resultData?.error_message) {
        toast.error(resultData.error_message);
        return null;
      }

      setResult(resultData as MedicineResult);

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

  const analyzeImage = async (file: File, language = "en") => {
    setLoading(true);
    setMedicineName("Analyzing image...");
    setResult(null);

    try {
      // Convert file to base64
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          // Remove data URL prefix
          const base64Data = result.split(",")[1];
          resolve(base64Data);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const { data, error } = await supabase.functions.invoke("medicine-image-analyze", {
        body: { imageBase64: base64, language },
      });

      if (error) throw error;

      if (data?.error) {
        toast.error(data.error);
        return null;
      }

      const resultData = data?.data;

      // Check for medicine validation error
      if (resultData?.error_message) {
        toast.error(resultData.error_message);
        return null;
      }

      const detectedName = resultData.medicine_name || "Unknown Medicine";
      setMedicineName(detectedName);
      setResult(resultData as MedicineResult);

      // Save to history if user is logged in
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

  return { result, medicineName, loading, search, analyzeImage, setResult, setMedicineName };
}
