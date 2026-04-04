import { Download } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

interface DownloadPdfButtonProps {
  title: string;
  rows: { label: string; value: string }[];
  warnings?: string;
}

const DownloadPdfButton = ({ title, rows, warnings }: DownloadPdfButtonProps) => {
  const { t } = useLanguage();

  const handleDownload = () => {
    const content = [
      `MediScanix AI — Analysis Report`,
      `${"=".repeat(50)}`,
      `${title}`,
      `Date: ${new Date().toLocaleDateString()}`,
      `${"=".repeat(50)}`,
      "",
      ...rows.map((r) => `${r.label}: ${r.value}`),
      "",
      ...(warnings ? [`⚠️ Warnings: ${warnings}`, ""] : []),
      `${"─".repeat(50)}`,
      `Source: AI-generated analysis by MediScanix AI.`,
      `Disclaimer: Always consult your doctor before making medical decisions.`,
      `Generated: ${new Date().toISOString()}`,
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MediScanix_${title.replace(/[^a-zA-Z0-9]/g, "_")}_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <button
      onClick={handleDownload}
      className="capsule-btn p-3 group"
      aria-label={t("downloadReport")}
      title={t("downloadReport")}
    >
      <Download className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />
    </button>
  );
};

export default DownloadPdfButton;
