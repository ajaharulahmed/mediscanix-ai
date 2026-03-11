import { Activity, Target, Zap, TrendingUp } from "lucide-react";
import { useCountUp } from "@/hooks/useCountUp";
import { useLanguage } from "@/i18n/LanguageContext";

const metrics = [
  { key: "metricScans" as const, value: 50000, suffix: "+", icon: Activity, label: "metricScansLabel" as const },
  { key: "metricAccuracy" as const, value: 94, suffix: "%", icon: Target, label: "metricAccuracyLabel" as const },
  { key: "metricSpeed" as const, value: 30, suffix: "s", prefix: "<", icon: Zap, label: "metricSpeedLabel" as const },
  { key: "metricDetection" as const, value: 40, suffix: "%", icon: TrendingUp, label: "metricDetectionLabel" as const },
];

const MetricsSection = () => {
  const { t } = useLanguage();

  return (
    <section className="py-16">
      <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground text-center mb-3">
        {t("realImpact")}
      </h2>
      <p className="text-muted-foreground text-center mb-10 max-w-lg mx-auto">
        {t("realImpactDesc")}
      </p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
        {metrics.map((m) => (
          <MetricCard key={m.key} icon={m.icon} value={m.value} suffix={m.suffix} prefix={m.prefix} label={t(m.label)} />
        ))}
      </div>
    </section>
  );
};

function MetricCard({ icon: Icon, value, suffix, prefix, label }: {
  icon: React.ElementType; value: number; suffix: string; prefix?: string; label: string;
}) {
  const { count, ref } = useCountUp(value);

  return (
    <div ref={ref} className="neu-card text-center group hover:scale-[1.03] transition-transform duration-300">
      <div className="w-12 h-12 rounded-2xl bg-accent flex items-center justify-center mx-auto mb-3 group-hover:animate-pulse-glow">
        <Icon className="w-6 h-6 text-accent-foreground" />
      </div>
      <p className="font-display text-2xl md:text-3xl font-bold text-primary">
        {prefix}{count.toLocaleString()}{suffix}
      </p>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
    </div>
  );
}

export default MetricsSection;
