import type { jsPDF } from "jspdf";
import { SITE_CONFIG } from "@/lib/site-config";

/** Paleta oficial da Dra. Letícia Cabeça (RGB) */
export const BRAND_RGB = {
  wine: [90, 5, 29] as const, // #5A051D
  wineDark: [58, 2, 17] as const, // #3A0211
  wineSoft: [122, 19, 49] as const, // #7A1331
  cream: [242, 229, 211] as const, // #F2E5D3
  offWhite: [251, 242, 235] as const, // #FBF2EB
  ink: [42, 32, 34] as const,
  muted: [115, 96, 100] as const,
  emerald: [16, 118, 78] as const,
  amber: [186, 117, 14] as const,
  rose: [182, 46, 72] as const,
};

/**
 * Desenha o cabeçalho oficial de todos os documentos PDF da Dra. Letícia Cabeça:
 * faixa vinho #5A051D, brasão circular vetorial "LC" em creme #F2E5D3 e assinatura CRN.
 */
export function drawLeticiaPdfHeader(
  doc: jsPDF,
  docTitle: string,
  docSubtitle: string
): number {
  const [wr, wg, wb] = BRAND_RGB.wine;
  const [cr, cg, cb] = BRAND_RGB.cream;
  const [or, og, ob] = BRAND_RGB.offWhite;

  // Faixa principal vinho
  doc.setFillColor(wr, wg, wb);
  doc.rect(0, 0, 210, 38, "F");

  // Filete dourado/creme inferior
  doc.setFillColor(cr, cg, cb);
  doc.rect(0, 38, 210, 1.4, "F");

  // Emblema circular Monograma "LC" (Logo oficial vetorial)
  const cx = 24;
  const cy = 19;
  doc.setDrawColor(cr, cg, cb);
  doc.setLineWidth(0.7);
  doc.circle(cx, cy, 11.2, "S");
  doc.setLineWidth(0.3);
  doc.circle(cx, cy, 9.6, "S");

  doc.setTextColor(or, og, ob);
  doc.setFont("times", "bold");
  doc.setFontSize(14.5);
  doc.text("LC", cx, cy + 1.8, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(5);
  doc.text("NUTRIÇÃO", cx, cy + 5.8, { align: "center" });

  // Textos institucionais ao lado da logo
  const textX = 41;
  doc.setTextColor(or, og, ob);
  doc.setFont("times", "bold");
  doc.setFontSize(15);
  doc.text(SITE_CONFIG.brandName, textX, 13.5);

  doc.setTextColor(cr, cg, cb);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.text(
    `${SITE_CONFIG.crn}  ·  Mestre e Doutora em Bioquímica (UEM)  ·  ${SITE_CONFIG.instagramHandle}`,
    textX,
    19
  );

  doc.setTextColor(or, og, ob);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text(docTitle.toUpperCase(), textX, 27.5);

  doc.setTextColor(cr, cg, cb);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(docSubtitle, textX, 33);

  return 46;
}

export function drawLeticiaPdfFooter(doc: jsPDF, note?: string): void {
  const pageCount = doc.getNumberOfPages();
  const [cr, cg, cb] = BRAND_RGB.cream;
  const [mr, mg, mb] = BRAND_RGB.muted;
  const footerText =
    note ||
    `Documento confidencial (LGPD) · ${SITE_CONFIG.brandName} (${SITE_CONFIG.crn}) · WhatsApp ${SITE_CONFIG.whatsappDisplay}`;

  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(cr, cg, cb);
    doc.setLineWidth(0.4);
    doc.line(16, 283, 194, 283);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.4);
    doc.setTextColor(mr, mg, mb);
    doc.text(footerText, 16, 288);
    doc.text(`Página ${i} de ${pageCount}`, 194, 288, { align: "right" });
  }
}

/** Gráfico horizontal de faixa de IMC (OMS) com marcador da posição do paciente */
export function drawBmiGauge(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  bmi: number | null
): number {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...BRAND_RGB.wine);
  doc.text("ESCALA VISUAL DE IMC (OMS)", x, y);

  const barY = y + 3;
  const barH = 5.5;
  const segments: Array<{
    label: string;
    frac: number;
    rgb: [number, number, number];
  }> = [
    { label: "<18,5", frac: 0.18, rgb: [120, 168, 210] },
    { label: "18,5–24,9", frac: 0.34, rgb: [34, 139, 94] },
    { label: "25–29,9", frac: 0.24, rgb: [217, 152, 36] },
    { label: "30+", frac: 0.24, rgb: [176, 48, 72] },
  ];

  let cursor = x;
  for (const seg of segments) {
    const segW = width * seg.frac;
    doc.setFillColor(seg.rgb[0], seg.rgb[1], seg.rgb[2]);
    doc.rect(cursor, barY, segW, barH, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...BRAND_RGB.muted);
    doc.text(seg.label, cursor + segW / 2, barY + barH + 3.5, {
      align: "center",
    });
    cursor += segW;
  }

  if (bmi !== null) {
    const normalized = Math.max(0, Math.min(1, (bmi - 15) / 23));
    const markerX = x + normalized * width;
    doc.setFillColor(...BRAND_RGB.wineDark);
    doc.triangle(
      markerX,
      barY - 0.5,
      markerX - 1.8,
      barY - 3,
      markerX + 1.8,
      barY - 3,
      "F"
    );
  }

  return barY + barH + 7;
}

/** Gráfico horizontal de distribuição de Macronutrientes (P / C / G) */
export function drawMacrosBarChart(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  proteinG: number | null,
  carbsG: number | null,
  fatG: number | null
): number {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...BRAND_RGB.wine);
  doc.text("DISTRIBUIÇÃO CALÓRICA DE MACRONUTRIENTES", x, y);

  if (!proteinG || !carbsG || !fatG) {
    return y + 6;
  }

  const pKcal = proteinG * 4;
  const cKcal = carbsG * 4;
  const fKcal = fatG * 9;
  const total = Math.max(1, pKcal + cKcal + fKcal);

  const pPct = Math.round((pKcal / total) * 100);
  const cPct = Math.round((cKcal / total) * 100);
  const fPct = Math.max(0, 100 - pPct - cPct);

  const barY = y + 3;
  const barH = 5.5;
  const pW = (width * pPct) / 100;
  const cW = (width * cPct) / 100;
  const fW = Math.max(0, width - pW - cW);

  doc.setFillColor(90, 5, 29); // Proteína (vinho)
  doc.rect(x, barY, pW, barH, "F");

  doc.setFillColor(194, 152, 104); // Carbo (dourado/creme escuro)
  doc.rect(x + pW, barY, cW, barH, "F");

  doc.setFillColor(58, 122, 98); // Gordura (verde clínico)
  doc.rect(x + pW + cW, barY, fW, barH, "F");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...BRAND_RGB.ink);
  doc.text(
    `Proteínas: ${proteinG}g (${pPct}%)   ·   Carboidratos: ${carbsG}g (${cPct}%)   ·   Gorduras: ${fatG}g (${fPct}%)`,
    x,
    barY + barH + 3.8
  );

  return barY + barH + 7;
}

/** Barra visual de Composição Corporal (Massa Magra vs Massa Gorda) */
export function drawCompositionBar(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  leanKg: number | null,
  fatKg: number | null,
  bfPct: number | null
): number {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...BRAND_RGB.wine);
  doc.text("COMPOSIÇÃO CORPORAL ESTIMADA", x, y);

  if (!leanKg || !fatKg || bfPct === null) return y + 6;

  const barY = y + 3;
  const barH = 5;
  const leanFrac = Math.max(0.2, Math.min(0.95, (100 - bfPct) / 100));
  const leanW = width * leanFrac;

  doc.setFillColor(34, 139, 94);
  doc.rect(x, barY, leanW, barH, "F");

  doc.setFillColor(186, 117, 14);
  doc.rect(x + leanW, barY, width - leanW, barH, "F");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...BRAND_RGB.ink);
  doc.text(
    `Massa Magra: ${leanKg} kg (${(100 - bfPct).toFixed(1)}%)   ·   Massa Gorda: ${fatKg} kg (${bfPct}%)`,
    x,
    barY + barH + 3.6
  );

  return barY + barH + 7;
}
