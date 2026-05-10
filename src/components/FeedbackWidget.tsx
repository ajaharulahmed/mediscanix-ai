import { useState } from "react";
import { Star, Send, Loader2 } from "lucide-react";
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

  const submit = async () => {
    if (rating < 1) {
      toast.error(t("rateBeforeSubmit"));
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from("feedback").insert({
      rating,
      comment: comment.trim() || null,
      user_id: user?.id ?? null,
    });
    setSubmitting(false);
    if (error) {
      toast.error(t("feedbackFailed"));
    } else {
      toast.success(t("feedbackThanks"));
      setSubmitted(true);
      setRating(0);
      setComment("");
      setHover(0);
      setTimeout(() => setSubmitted(false), 4000);
    }
  };

  return (
    <section className="container mx-auto px-4 mt-8 mb-4">
      <div className="neu-card max-w-2xl mx-auto text-center">
        <h3 className="font-display text-xl font-bold text-foreground mb-1">
          {t("rateUsTitle")}
        </h3>
        <p className="text-sm text-muted-foreground mb-4">{t("rateUsDesc")}</p>

        {submitted ? (
          <p className="text-sm font-semibold text-primary py-3">
            ⭐ {t("feedbackThanks")}
          </p>
        ) : (
          <>
            <div className="flex justify-center gap-2 mb-4" role="radiogroup" aria-label={t("rateUsTitle")}>
              {[1, 2, 3, 4, 5].map((n) => {
                const filled = (hover || rating) >= n;
                return (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    onMouseEnter={() => setHover(n)}
                    onMouseLeave={() => setHover(0)}
                    onClick={() => setRating(n)}
                    className="capsule-btn p-2 transition-transform hover:scale-110"
                  >
                    <Star
                      className="w-7 h-7 transition-colors"
                      style={{
                        color: filled ? "#FFD700" : "hsl(var(--muted-foreground))",
                        fill: filled ? "#FFD700" : "none",
                      }}
                    />
                  </button>
                );
              })}
            </div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t("feedbackPlaceholder")}
              maxLength={500}
              rows={2}
              className="neu-input w-full text-sm text-foreground placeholder:text-muted-foreground mb-3 resize-none"
            />
            <button
              onClick={submit}
              disabled={submitting}
              className="capsule-btn capsule-btn-primary px-6 py-2 text-sm font-semibold inline-flex items-center gap-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {t("submitFeedback")}
            </button>
          </>
        )}
      </div>
    </section>
  );
};

export default FeedbackWidget;
