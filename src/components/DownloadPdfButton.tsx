import { Download, Printer } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { generateReportPdf } from "@/lib/pdf";
import { toast } from "sonner";

interface DownloadPdfButtonProps {
  title: string;
  rows: { label: string; value: string }[];
  warnings?: string;
}

const DownloadPdfButton = ({ title, rows, warnings }: DownloadPdfButtonProps) => {
  const { t } = useLanguage();

  const handleDownload = async () => {
    try {
      await generateReportPdf({
        title,
        subtitle: `Date: ${new Date().toLocaleDateString()}`,
        rows,
        warnings,
      });
    } catch (e) {
      toast.error("Failed to generate PDF");
    }
  };

  const handlePrint = () => {
    const html = `
      <html><head><title>${title}</title>
      <style>
        body{font-family:system-ui,sans-serif;padding:32px;color:#111;position:relative}
        h1{font-size:18px;margin:0 0 8px}
        .sub{color:#666;font-size:12px;margin-bottom:16px}
        table{width:100%;border-collapse:collapse;font-size:13px}
        td{padding:8px;border-bottom:1px solid #eee;vertical-align:top}
        td.l{font-weight:600;width:180px;color:#0f766e}
        .warn{margin-top:16px;padding:10px;background:#fee;border-radius:6px;color:#900}
        .foot{margin-top:24px;color:#666;font-size:11px}
        .wm{position:fixed;top:40%;left:0;right:0;text-align:center;font-size:80px;color:#0f766e;opacity:.07;transform:rotate(-25deg);pointer-events:none;font-weight:800}
      </style></head><body>
      <div class="wm">MediScanix AI</div>
      <h1>MediScanix AI — ${title}</h1>
      <div class="sub">Generated ${new Date().toLocaleString()}</div>
      <table>${rows.map(r => `<tr><td class="l">${r.label}</td><td>${r.value || "—"}</td></tr>`).join("")}</table>
      ${warnings ? `<div class="warn">⚠️ ${warnings}</div>` : ""}
      <div class="foot">AI-generated guidance. Always consult your doctor for medical advice.</div>
      <script>window.onload=()=>{window.print();setTimeout(()=>window.close(),300)}</script>
      </body></html>`;
    const win = window.open("", "_blank", "width=900,height=700");
    if (win) { win.document.write(html); win.document.close(); }
  };

  return (
    <>
      <button onClick={handlePrint} className="capsule-btn p-3 group" aria-label={t("print") || "Print"} title={t("print") || "Print"}>
        <Printer className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />
      </button>
      <button onClick={handleDownload} className="capsule-btn p-3 group" aria-label={t("downloadReport")} title={t("downloadReport")}>
        <Download className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />
      </button>
    </>
  );
};

export default DownloadPdfButton;
