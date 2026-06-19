import { Download, Printer, Loader2, Sparkles, Image as ImageIcon } from "lucide-react";
import { useEffect, useState, type RefObject } from "react";
import { useLanguage } from "@/i18n/LanguageContext";
import { generateReportPdf } from "@/lib/pdf";
import { toast } from "sonner";

interface DownloadPdfButtonProps {
  title: string;
  rows: { label: string; value: string }[];
  warnings?: string;
  /** Optional DOM ref to capture as a high-fidelity image (preserves icons & emojis). */
  captureRef?: RefObject<HTMLElement>;
}

type Quality = "standard" | "high";
const QUALITY_KEY = "mediscanix:pdf-quality";

const DownloadPdfButton = ({ title, rows, warnings, captureRef }: DownloadPdfButtonProps) => {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [quality, setQuality] = useState<Quality>("standard");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(QUALITY_KEY);
      if (saved === "standard" || saved === "high") setQuality(saved);
    } catch { /* ignore */ }
  }, []);

  const updateQuality = (q: Quality) => {
    setQuality(q);
    try { localStorage.setItem(QUALITY_KEY, q); } catch { /* ignore */ }
  };

  const scale = quality === "high" ? 3 : 1.5;
  const imgFormat: "PNG" | "JPEG" = quality === "high" ? "PNG" : "JPEG";
  const imgQuality = quality === "high" ? 1.0 : 0.85;

  const handleDownload = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (captureRef?.current) {
        // High-fidelity capture: render the DOM node as a canvas and embed in PDF
        const [{ default: html2canvas }, jsPDFModule] = await Promise.all([
          import("html2canvas"),
          import("jspdf"),
        ]);
        const jsPDF = jsPDFModule.default;
        const node = captureRef.current;
        const canvas = await html2canvas(node, {
          scale,
          useCORS: true,
          backgroundColor: getComputedStyle(document.body).backgroundColor || "#ffffff",
          logging: false,
        });
        const imgData = canvas.toDataURL(imgFormat === "PNG" ? "image/png" : "image/jpeg", imgQuality);
        const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait" });
        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();
        const margin = 24;
        const imgW = pageW - margin * 2;
        const imgH = (canvas.height * imgW) / canvas.width;
        // Header
        pdf.setFontSize(13); pdf.setTextColor(20);
        pdf.text("MediScanix AI", margin, 28);
        pdf.setFontSize(9); pdf.setTextColor(110);
        pdf.text(new Date().toLocaleString(), pageW - margin, 28, { align: "right" });
        // Embed canvas, paginating vertically if needed
        if (imgH <= pageH - 60) {
          pdf.addImage(imgData, imgFormat, margin, 40, imgW, imgH, undefined, "FAST");
        } else {
          // Slice the canvas into page-sized strips
          const pxPerPt = canvas.width / imgW;
          const stripHpt = pageH - 60;
          const stripHpx = stripHpt * pxPerPt;
          let yPx = 0;
          let pageIdx = 0;
          while (yPx < canvas.height) {
            const slice = document.createElement("canvas");
            slice.width = canvas.width;
            slice.height = Math.min(stripHpx, canvas.height - yPx);
            const ctx = slice.getContext("2d")!;
            ctx.drawImage(canvas, 0, yPx, canvas.width, slice.height, 0, 0, canvas.width, slice.height);
            const sliceData = slice.toDataURL(imgFormat === "PNG" ? "image/png" : "image/jpeg", imgQuality);
            if (pageIdx > 0) pdf.addPage();
            const sliceHpt = (slice.height * imgW) / canvas.width;
            pdf.addImage(sliceData, imgFormat, margin, 40, imgW, sliceHpt, undefined, "FAST");
            yPx += stripHpx;
            pageIdx++;
          }
        }
        pdf.setFontSize(9); pdf.setTextColor(120);
        pdf.text(
          "AI-generated guidance. Always consult your doctor for medical advice.",
          pageW / 2, pageH - 14, { align: "center" }
        );
        pdf.save(`MediScanix_${title.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`);
      } else {
        await generateReportPdf({
          title,
          subtitle: `Date: ${new Date().toLocaleDateString()}`,
          rows,
          warnings,
        });
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to generate PDF");
    } finally {
      setBusy(false);
    }
  };

  const handlePrint = () => {
    // Escape every interpolated value: title/rows/warnings can originate from
    // AI output and must never be rendered as raw HTML in the print window.
    const esc = (s: string) =>
      String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    const html = `
      <html><head><title>${esc(title)}</title>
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
      <h1>MediScanix AI — ${esc(title)}</h1>
      <div class="sub">Generated ${esc(new Date().toLocaleString())}</div>
      <table>${rows.map(r => `<tr><td class="l">${esc(r.label)}</td><td>${esc(r.value) || "—"}</td></tr>`).join("")}</table>
      ${warnings ? `<div class="warn">⚠️ ${esc(warnings)}</div>` : ""}
      <div class="foot">AI-generated guidance. Always consult your doctor for medical advice.</div>
      <script>window.onload=()=>{window.print();setTimeout(()=>window.close(),300)}</script>
      </body></html>`;
    const win = window.open("", "_blank", "width=900,height=700");
    if (win) { win.document.write(html); win.document.close(); }
  };

  return (
    <>
      <div className="relative group/q">
        <button
          onClick={() => updateQuality(quality === "standard" ? "high" : "standard")}
          className="capsule-btn p-3 group"
          aria-label={`PDF quality: ${quality}`}
          title={`PDF Quality: ${quality === "high" ? "High-Res" : "Standard"} (click to toggle)`}
        >
          {quality === "high"
            ? <Sparkles className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />
            : <ImageIcon className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />}
          <span className="absolute -bottom-1 -right-1 text-[8px] font-bold px-1 rounded-full bg-primary text-primary-foreground">
            {quality === "high" ? "HD" : "SD"}
          </span>
        </button>
      </div>
      <button onClick={handlePrint} className="capsule-btn p-3 group" aria-label="Print" title="Print">
        <Printer className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />
      </button>
      <button onClick={handleDownload} disabled={busy} className="capsule-btn p-3 group disabled:opacity-60" aria-label={t("downloadReport")} title={`${t("downloadReport")} (${quality === "high" ? "High-Res" : "Standard"})`}>
        {busy ? <Loader2 className="w-5 h-5 text-primary animate-spin" /> : <Download className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />}
      </button>
    </>
  );
};

export default DownloadPdfButton;
