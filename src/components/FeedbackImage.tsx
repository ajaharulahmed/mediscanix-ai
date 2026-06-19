import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Renders a feedback attachment. The feedback-images bucket is private:
 * for storage paths we generate a short-lived signed URL.
 * Legacy rows may still contain a fully-qualified http(s) URL.
 */
const FeedbackImage = ({ value }: { value: string }) => {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!value) return;
    if (/^https?:\/\//i.test(value)) {
      setUrl(value);
      return;
    }
    (async () => {
      const { data } = await supabase.storage
        .from("feedback-images")
        .createSignedUrl(value, 60 * 10);
      if (active) setUrl(data?.signedUrl ?? null);
    })();
    return () => { active = false; };
  }, [value]);

  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="inline-block mt-2">
      <img src={url} alt="Feedback attachment" className="max-h-40 rounded-xl border border-border hover:opacity-90 transition" />
    </a>
  );
};

export default FeedbackImage;
