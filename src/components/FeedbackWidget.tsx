import { useState, useRef } from "react";
import { Star, Send, Loader2, Image as ImageIcon, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageContext";

const FeedbackWidget = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handlePickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) { toast.error("Please choose an image"); return; }
    if (f.size > 5 * 1024 * 1024) { toast.error("Image must be under 5MB"); return; }
    setImageFile(f);
    setImagePreview(URL.createObjectURL(f));
  };

  const clearImage = () => {
    setImageFile(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const submit = async () => {
    if (rating < 1) { toast.error(t("rateBeforeSubmit")); return; }
    if (!user?.id) { toast.error("Please sign in to submit feedback"); return; }
    setSubmitting(true);

    let image_url: string | null = null;
    if (imageFile) {
      const ext = imageFile.name.split(".").pop() || "png";
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("feedback-images")
        .upload(path, imageFile, { contentType: imageFile.type, upsert: false });
      if (upErr) {
        setSubmitting(false);
        toast.error("Image upload failed");
        return;
      }
      const { data: pub } = supabase.storage.from("feedback-images").getPublicUrl(path);
      image_url = pub.publicUrl;
    }

    const { error } = await supabase.from("feedback").insert({
      rating,
      comment: comment.trim() || null,
      user_id: user.id,
      image_url,
    });
    setSubmitting(false);
    if (error) {
      toast.error(t("feedbackFailed"));
    } else {
      toast.success(t("feedbackThanks"));
      setSubmitted(true);
      setRating(0); setComment(""); setHover(0); clearImage();
      setTimeout(() => setSubmitted(false), 4000);
    }
  };

  return (
    <section id="feedback-widget" className="container mx-auto px-4 mt-8 mb-4 scroll-mt-24">
      <div className="neu-card max-w-2xl mx-auto text-center">
        <h3 className="font-display text-xl font-bold text-foreground mb-1">{t("rateUsTitle")}</h3>
        <p className="text-sm text-muted-foreground mb-4">{t("rateUsDesc")}</p>

        {submitted ? (
          <p className="text-sm font-semibold text-primary py-3">⭐ {t("feedbackThanks")}</p>
        ) : (
          <>
            <div className="flex justify-center gap-2 mb-4" role="radiogroup" aria-label={t("rateUsTitle")}>
              {[1, 2, 3, 4, 5].map((n) => {
                const filled = (hover || rating) >= n;
                return (
                  <button
                    key={n} type="button" role="radio" aria-checked={rating === n}
                    onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)}
                    onClick={() => setRating(n)}
                    className="capsule-btn p-2 transition-transform hover:scale-110"
                  >
                    <Star className="w-7 h-7 transition-colors"
                      style={{ color: filled ? "#FFD700" : "hsl(var(--muted-foreground))", fill: filled ? "#FFD700" : "none" }} />
                  </button>
                );
              })}
            </div>
            <textarea
              value={comment} onChange={(e) => setComment(e.target.value)}
              placeholder={t("feedbackPlaceholder")} maxLength={500} rows={2}
              className="neu-input w-full text-sm text-foreground placeholder:text-muted-foreground mb-3 resize-none"
            />

            {imagePreview && (
              <div className="relative inline-block mb-3">
                <img src={imagePreview} alt="Attached" className="max-h-32 rounded-xl border border-border" />
                <button type="button" onClick={clearImage}
                  className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 shadow"
                  aria-label="Remove image">
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePickImage} />
              <button type="button" onClick={() => fileRef.current?.click()} disabled={submitting}
                className="capsule-btn px-4 py-2 text-sm font-semibold inline-flex items-center gap-2">
                <ImageIcon className="w-4 h-4" /> {imageFile ? "Change photo" : "Attach photo"}
              </button>
              <button onClick={submit} disabled={submitting}
                className="capsule-btn capsule-btn-primary px-6 py-2 text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {submitting ? "Sending..." : t("submitFeedback")}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default FeedbackWidget;
