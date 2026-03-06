import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export function useOnboarding(userId: string | undefined) {
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!userId) { setNeedsOnboarding(false); setChecked(true); return; }

    supabase
      .from("profiles")
      .select("onboarding_complete")
      .eq("user_id", userId)
      .single()
      .then(({ data }) => {
        setNeedsOnboarding(data ? !data.onboarding_complete : false);
        setChecked(true);
      });
  }, [userId]);

  const markComplete = () => setNeedsOnboarding(false);

  return { needsOnboarding, checked, markComplete };
}
