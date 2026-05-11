import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/i18n/LanguageContext";

type Review = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  display_name: string;
};

const ReviewsSection = () => {
  const { t } = useLanguage();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.rpc("get_public_reviews", { _limit: 24 });
      setReviews((data as any) || []);
      setLoading(false);
    })();
  }, []);

  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  return (
    <section id="reviews-section" className="py-10 scroll-mt-24">
      <div className="text-center mb-6">
        <h2 className="font-display text-2xl font-bold text-foreground mb-2">
          {t("reviewsFeedback")}
        </h2>
        {reviews.length > 0 && (
          <div className="flex items-center justify-center gap-2">
            <div className="flex">
              {[1, 2, 3, 4, 5].map(i => (
                <Star
                  key={i}
                  className="w-5 h-5"
                  fill={i <= Math.round(avg) ? "#FFD700" : "transparent"}
                  stroke="#FFD700"
                />
              ))}
            </div>
            <span className="text-sm text-muted-foreground">
              {avg.toFixed(1)} · {reviews.length}
            </span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground text-sm">…</div>
      ) : reviews.length === 0 ? (
        <p className="text-center text-muted-foreground text-sm">{t("noFeedback")}</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-w-5xl mx-auto">
          {reviews.map(r => (
            <div key={r.id} className="neu-card p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground truncate">{r.display_name}</span>
                <span className="text-xs tracking-wide" style={{ color: "#FFD700" }}>
                  {"★".repeat(r.rating)}{"☆".repeat(Math.max(0, 5 - r.rating))}
                </span>
              </div>
              {r.comment && (
                <p className="text-xs text-muted-foreground whitespace-pre-wrap break-words line-clamp-4">
                  {r.comment}
                </p>
              )}
              <span className="text-[10px] text-muted-foreground">
                {new Date(r.created_at).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default ReviewsSection;
