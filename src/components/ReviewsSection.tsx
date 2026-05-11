import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/i18n/LanguageContext";

type Review = { id: string; rating: number; created_at: string };

const ReviewsSection = () => {
  const { t } = useLanguage();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.rpc("get_public_reviews", { _limit: 100 });
      setReviews((data as any) || []);
      setLoading(false);
    })();
  }, []);

  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const goToFeedback = () => {
    document.getElementById("feedback-widget")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section id="reviews-section" className="py-10 scroll-mt-24">
      <div className="text-center max-w-md mx-auto neu-card">
        <h2 className="font-display text-2xl font-bold text-foreground mb-2">
          {t("reviewsFeedback")}
        </h2>
        {loading ? (
          <p className="text-sm text-muted-foreground">…</p>
        ) : reviews.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noFeedback")}</p>
        ) : (
          <>
            <div className="flex items-center justify-center gap-1 mb-2">
              {[1, 2, 3, 4, 5].map(i => (
                <Star key={i} className="w-7 h-7"
                  fill={i <= Math.round(avg) ? "#FFD700" : "transparent"} stroke="#FFD700" />
              ))}
            </div>
            <p className="text-3xl font-bold text-foreground">{avg.toFixed(1)}<span className="text-base text-muted-foreground"> / 5</span></p>
            <p className="text-xs text-muted-foreground mt-1">
              {t("basedOnReviews").replace("{n}", String(reviews.length))}
            </p>
          </>
        )}
        <button onClick={goToFeedback}
          className="capsule-btn capsule-btn-primary px-6 py-2 mt-4 text-sm font-semibold">
          {t("rateUsTitle")}
        </button>
      </div>
    </section>
  );
};

export default ReviewsSection;
