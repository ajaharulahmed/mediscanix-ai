import jsPDF from "jspdf";
import logoUrl from "@/assets/logo.png";

let _logoData: string | null = null;
async function getLogoDataUrl(): Promise<string | null> {
  if (_logoData) return _logoData;
  try {
    const res = await fetch(logoUrl);
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const r = new FileReader();
      r.onloadend = () => { _logoData = r.result as string; resolve(_logoData); };
      r.onerror = () => resolve(null);
      r.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function applyWatermark(doc: jsPDF, logo: string | null) {
  const pageCount = doc.getNumberOfPages();
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    // Diagonal text watermark
    doc.saveGraphicsState();
    // @ts-expect-error - GState supported by jspdf
    doc.setGState(new (doc as any).GState({ opacity: 0.08 }));
    doc.setTextColor(0, 100, 120);
    doc.setFontSize(64);
    doc.text("MediScanix AI", w / 2, h / 2, { align: "center", angle: 30 });
    if (logo) {
      try { doc.addImage(logo, "PNG", w / 2 - 40, h / 2 - 60, 80, 80, undefined, "FAST"); } catch {}
    }
    doc.restoreGraphicsState();
    // Footer
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(
      `MediScanix AI — Generated ${new Date().toLocaleString()} — Page ${i}/${pageCount}`,
      w / 2, h - 8, { align: "center" }
    );
  }
}

export interface PdfReportRow { label: string; value: string }

export async function generateReportPdf(opts: {
  title: string;
  subtitle?: string;
  rows: PdfReportRow[];
  warnings?: string;
  filename?: string;
}) {
  const logo = await getLogoDataUrl();
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const w = doc.internal.pageSize.getWidth();
  let y = 56;

  if (logo) { try { doc.addImage(logo, "PNG", 40, 28, 36, 36, undefined, "FAST"); } catch {} }
  doc.setFontSize(16); doc.setTextColor(20);
  doc.text("MediScanix AI", 86, 46);
  doc.setFontSize(9); doc.setTextColor(110);
  doc.text("Smart Health Guidance", 86, 60);

  y = 96;
  doc.setFontSize(14); doc.setTextColor(20);
  doc.text(opts.title, 40, y);
  y += 18;
  if (opts.subtitle) {
    doc.setFontSize(10); doc.setTextColor(100);
    doc.text(opts.subtitle, 40, y);
    y += 16;
  }
  doc.setDrawColor(220); doc.line(40, y, w - 40, y); y += 14;

  doc.setFontSize(11); doc.setTextColor(30);
  for (const row of opts.rows) {
    const label = `${row.label}:`;
    doc.setFont("helvetica", "bold");
    doc.text(label, 40, y);
    doc.setFont("helvetica", "normal");
    const value = doc.splitTextToSize(row.value || "—", w - 200);
    doc.text(value, 180, y);
    const used = Array.isArray(value) ? value.length : 1;
    y += 14 * used + 6;
    if (y > 740) { doc.addPage(); y = 60; }
  }

  if (opts.warnings) {
    y += 8;
    doc.setTextColor(180, 30, 30);
    doc.setFont("helvetica", "bold");
    doc.text("Warnings:", 40, y); y += 14;
    doc.setFont("helvetica", "normal");
    const warn = doc.splitTextToSize(opts.warnings, w - 80);
    doc.text(warn, 40, y);
    y += warn.length * 12 + 8;
  }

  doc.setTextColor(120); doc.setFontSize(9);
  doc.text(
    "AI-generated guidance. Always consult your doctor for medical advice.",
    40, Math.min(y + 12, 770)
  );

  applyWatermark(doc, logo);
  doc.save(opts.filename || `MediScanix_${opts.title.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`);
}

export async function generateTablePdf(opts: {
  title: string;
  headers: string[];
  rows: (string | number | null | undefined)[][];
  filename?: string;
}) {
  const logo = await getLogoDataUrl();
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
  const w = doc.internal.pageSize.getWidth();

  if (logo) { try { doc.addImage(logo, "PNG", 40, 24, 32, 32, undefined, "FAST"); } catch {} }
  doc.setFontSize(14); doc.setTextColor(20);
  doc.text("MediScanix AI — " + opts.title, 84, 44);
  doc.setFontSize(9); doc.setTextColor(110);
  doc.text(`Generated ${new Date().toLocaleString()}`, 84, 58);

  const startX = 40;
  let y = 90;
  const usable = w - 80;
  const colW = usable / opts.headers.length;

  doc.setFillColor(230, 240, 245);
  doc.rect(startX, y - 12, usable, 18, "F");
  doc.setFontSize(9); doc.setTextColor(20); doc.setFont("helvetica", "bold");
  opts.headers.forEach((h, i) => doc.text(String(h), startX + i * colW + 4, y));
  y += 12;
  doc.setFont("helvetica", "normal");

  for (const row of opts.rows) {
    let rowH = 14;
    const cells = row.map((c) => {
      const txt = c === null || c === undefined ? "—" : String(c);
      const lines = doc.splitTextToSize(txt, colW - 8);
      rowH = Math.max(rowH, lines.length * 10 + 6);
      return lines;
    });
    if (y + rowH > 540) { doc.addPage(); y = 60; }
    cells.forEach((lines, i) => doc.text(lines, startX + i * colW + 4, y));
    y += rowH;
    doc.setDrawColor(235); doc.line(startX, y - 4, startX + usable, y - 4);
  }

  applyWatermark(doc, logo);
  doc.save(opts.filename || `MediScanix_${opts.title.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`);
}
