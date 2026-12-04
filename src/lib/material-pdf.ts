import type { Locale } from "@/lib/i18n/context";
import type { MaterialItem } from "@/lib/materials-data";
import { SITE_CONFIG } from "@/lib/site-config";

const PDF_FOOTER_COPY: Record<Locale, { page: string; of: string; disclaimer: string }> = {
  "pt-BR": {
    page: "Página",
    of: "de",
    disclaimer:
      "Material educativo da Dra. Letícia Cabeça (CRN-7 20308) · Não substitui atendimento nutricional individualizado.",
  },
  "en-US": {
    page: "Page",
    of: "of",
    disclaimer:
      "Educational guide by Dr. Letícia Cabeça (CRN-7 20308) · Not a substitute for individualized nutrition care.",
  },
  "es-ES": {
    page: "Página",
    of: "de",
    disclaimer:
      "Material educativo de la Dra. Letícia Cabeça (CRN-7 20308) · No sustituye la consulta nutricional individual.",
  },
};

/**
 * Gera e baixa um arquivo `.pdf` real e multipáginas no navegador usando jsPDF
 * (importado sob demanda para manter o bundle inicial leve), com a identidade
 * visual oficial da Dra. Letícia Cabeça (#5A051D, #F2E5D3, #FBF2EB).
 */
export async function downloadMaterialPdf(
  item: MaterialItem,
  locale: Locale
): Promise<void> {
  const guide = item.richGuide?.[locale];
  if (!guide) return;

  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 24;

  // Paleta oficial RGB
  const WINE: [number, number, number] = [90, 5, 29]; // #5A051D
  const WINE_SOFT: [number, number, number] = [135, 22, 54]; // #871636
  const CREAM: [number, number, number] = [242, 229, 211]; // #F2E5D3
  const CREAM_LIGHT: [number, number, number] = [251, 242, 235]; // #FBF2EB
  const INK: [number, number, number] = [42, 8, 18]; // #2A0812
  const MUTED: [number, number, number] = [95, 68, 76];

  let y = 0;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomLimit) {
      doc.addPage();
      // Barra fina superior nas páginas seguintes
      doc.setFillColor(...WINE);
      doc.rect(0, 0, pageWidth, 6, "F");
      doc.setFillColor(...CREAM);
      doc.rect(0, 6, pageWidth, 1.5, "F");
      y = 20;
    }
  };

  // =========================================================================
  // CAPA / CABEÇALHO EDITORIAL DA PÁGINA 1
  // =========================================================================
  const titleLines = doc.splitTextToSize(item.title[locale], contentWidth - 4);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  const subLines = doc.splitTextToSize(guide.subtitle, contentWidth - 4);
  const headerHeight = 28 + titleLines.length * 8.5 + subLines.length * 5.2 + 12;

  doc.setFillColor(...WINE);
  doc.rect(0, 0, pageWidth, headerHeight, "F");
  doc.setFillColor(...CREAM);
  doc.rect(0, headerHeight, pageWidth, 2.2, "F");

  // Eyebrow superior
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...CREAM);
  doc.text(
    `${SITE_CONFIG.brandName.toUpperCase()}  ·  ${SITE_CONFIG.crn}  ·  ${item.category[locale].toUpperCase()}`,
    margin,
    16
  );

  // Linha decorativa
  doc.setDrawColor(...CREAM);
  doc.setLineWidth(0.35);
  doc.line(margin, 20, margin + 28, 20);

  // Título em serifada
  doc.setFont("times", "bold");
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text(titleLines, margin, 31);

  const subY = 31 + titleLines.length * 8.5 + 2;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(...CREAM_LIGHT);
  doc.text(subLines, margin, subY);

  y = headerHeight + 14;

  // =========================================================================
  // SEÇÕES TEXTUAIS E TÓPICOS
  // =========================================================================
  for (const section of guide.sections) {
    ensureSpace(26);

    doc.setFont("times", "bold");
    doc.setFontSize(15);
    doc.setTextColor(...WINE);
    const headingLines = doc.splitTextToSize(section.heading, contentWidth);
    doc.text(headingLines, margin, y);
    y += headingLines.length * 6.5;

    doc.setDrawColor(...CREAM);
    doc.setLineWidth(0.6);
    doc.line(margin, y, margin + 35, y);
    y += 6;

    if (section.intro) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(10);
      doc.setTextColor(...MUTED);
      const introLines = doc.splitTextToSize(section.intro, contentWidth);
      ensureSpace(introLines.length * 5 + 4);
      doc.text(introLines, margin, y);
      y += introLines.length * 5 + 4;
    }

    for (const bullet of section.bullets) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const bulletLines = doc.splitTextToSize(bullet, contentWidth - 7);
      const blockHeight = bulletLines.length * 5.2 + 3.5;
      ensureSpace(blockHeight);

      // Marcador circular bordô
      doc.setFillColor(...WINE_SOFT);
      doc.circle(margin + 2, y - 1.3, 1.1, "F");

      doc.setTextColor(...INK);
      doc.text(bulletLines, margin + 6.5, y);
      y += blockHeight;
    }

    y += 5;
  }

  // =========================================================================
  // TABELA ESTRUTURADA (Trocas / Validades / Diário 7 Dias)
  // =========================================================================
  if (guide.table) {
    ensureSpace(38);

    doc.setFont("times", "bold");
    doc.setFontSize(15);
    doc.setTextColor(...WINE);
    const tblTitleLines = doc.splitTextToSize(guide.table.title, contentWidth);
    doc.text(tblTitleLines, margin, y);
    y += tblTitleLines.length * 6.5 + 4;

    const colCount = guide.table.headers.length;
    const colWidths =
      colCount === 3
        ? [contentWidth * 0.3, contentWidth * 0.34, contentWidth * 0.36]
        : colCount === 4
          ? [
              contentWidth * 0.28,
              contentWidth * 0.19,
              contentWidth * 0.19,
              contentWidth * 0.34,
            ]
          : Array.from({ length: colCount }, () => contentWidth / colCount);

    const drawTableHeader = () => {
      const pad = 2.5;
      const headerHeightMm = 9;
      doc.setFillColor(...WINE);
      doc.rect(margin, y, contentWidth, headerHeightMm, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(255, 255, 255);

      let x = margin;
      guide.table.headers.forEach((h, i) => {
        const w = colWidths[i];
        const lines = doc.splitTextToSize(h, w - pad * 2);
        doc.text(lines[0] ?? h, x + pad, y + 6);
        x += w;
      });
      y += headerHeightMm;
    };

    drawTableHeader();

    guide.table.rows.forEach((row, rowIdx) => {
      const pad = 2.5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.8);

      const cellLines = row.map((cell, colIdx) =>
        doc.splitTextToSize(cell, colWidths[colIdx] - pad * 2)
      );
      const maxLines = Math.max(...cellLines.map((l) => l.length), 1);
      const rowHeightMm = maxLines * 4.6 + 4.5;

      if (y + rowHeightMm > bottomLimit) {
        doc.addPage();
        doc.setFillColor(...WINE);
        doc.rect(0, 0, pageWidth, 6, "F");
        doc.setFillColor(...CREAM);
        doc.rect(0, 6, pageWidth, 1.5, "F");
        y = 18;
        drawTableHeader();
      }

      doc.setFillColor(
        ...(rowIdx % 2 === 0 ? CREAM_LIGHT : ([255, 255, 255] as [number, number, number]))
      );
      doc.rect(margin, y, contentWidth, rowHeightMm, "F");
      doc.setDrawColor(...CREAM);
      doc.setLineWidth(0.2);
      doc.rect(margin, y, contentWidth, rowHeightMm, "S");

      let x = margin;
      cellLines.forEach((lines, colIdx) => {
        doc.setFont("helvetica", colIdx === 0 ? "bold" : "normal");
        doc.setTextColor(...(colIdx === 0 ? WINE : INK));
        doc.text(lines, x + pad, y + 5.2);
        x += colWidths[colIdx];
      });
      y += rowHeightMm;
    });

    y += 10;
  }

  // =========================================================================
  // QUADRO FINAL (Nota de Bioquímica / Kit / CTA Clínico)
  // =========================================================================
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.8);
  const calloutLines = doc.splitTextToSize(guide.calloutBody, contentWidth - 14);
  const calloutHeight = 14 + calloutLines.length * 5.1 + 6;
  ensureSpace(calloutHeight + 4);

  doc.setFillColor(...CREAM);
  doc.roundedRect(margin, y, contentWidth, calloutHeight, 3, 3, "F");
  doc.setFillColor(...WINE);
  doc.rect(margin, y, 2.5, calloutHeight, "F");

  doc.setFont("times", "bold");
  doc.setFontSize(12.5);
  doc.setTextColor(...WINE);
  doc.text(guide.calloutTitle, margin + 7, y + 9);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.8);
  doc.setTextColor(...INK);
  doc.text(calloutLines, margin + 7, y + 16);

  // =========================================================================
  // RODAPÉ EM TODAS AS PÁGINAS
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  const footerStrings = PDF_FOOTER_COPY[locale];

  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...CREAM);
    doc.setLineWidth(0.4);
    doc.line(margin, pageHeight - 17, pageWidth - margin, pageHeight - 17);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    doc.setTextColor(...MUTED);
    doc.text(footerStrings.disclaimer, margin, pageHeight - 12);
    doc.text(
      `WhatsApp Business: ${SITE_CONFIG.whatsappDisplay}  ·  Instagram: ${SITE_CONFIG.instagramHandle}  ·  ${SITE_CONFIG.email}`,
      margin,
      pageHeight - 8
    );

    doc.setFont("helvetica", "bold");
    doc.setTextColor(...WINE);
    doc.text(
      `${footerStrings.page} ${p} ${footerStrings.of} ${totalPages}`,
      pageWidth - margin,
      pageHeight - 10,
      { align: "right" }
    );
  }

  doc.save(`${item.slug}-dra-leticia-cabeca.pdf`);
}
