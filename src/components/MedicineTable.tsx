import { Volume2 } from "lucide-react";

interface MedicineTableProps {
  medicineName: string;
}

const MOCK_DATA: Record<string, { dosage: string; timing: string; method: string; meal: string; tips: string }> = {
  default: {
    dosage: "500mg — 1 tablet",
    timing: "Morning & Evening",
    method: "With lukewarm water",
    meal: "After food",
    tips: "Stay hydrated & get adequate rest",
  },
};

const MedicineTable = ({ medicineName }: MedicineTableProps) => {
  const data = MOCK_DATA.default;

  const rows = [
    { label: "Dosage (मात्रा)", value: data.dosage },
    { label: "Timing (समय)", value: data.timing },
    { label: "Method (तरीका)", value: data.method },
    { label: "Meal Relation", value: data.meal },
    { label: "Recovery Tips", value: data.tips },
  ];

  return (
    <section className="max-w-2xl mx-auto mb-12 animate-fade-in">
      <div className="neu-card">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-display text-xl font-bold text-foreground">{medicineName}</h3>
            <p className="text-sm text-muted-foreground">AI-generated guidance</p>
          </div>
          <button
            className="capsule-btn p-3 group"
            aria-label="Read aloud"
          >
            <Volume2 className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />
          </button>
        </div>

        <div className="space-y-3">
          {rows.map((row, i) => (
            <div
              key={row.label}
              className="flex items-start gap-4 p-4 rounded-2xl bg-background"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <span className="text-sm font-semibold text-primary whitespace-nowrap min-w-[140px]">
                {row.label}
              </span>
              <span className="text-sm text-foreground">{row.value}</span>
            </div>
          ))}
        </div>

        <p className="text-xs text-muted-foreground mt-6 text-center">
          ⚠️ This is AI-generated guidance. Always consult your doctor for medical advice.
        </p>
      </div>
    </section>
  );
};

export default MedicineTable;
