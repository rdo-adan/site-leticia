import {
  BRAND_RGB,
  drawLetterheadPage,
  LETTERHEAD_CONTENT_BOTTOM,
  loadBrandAssets,
} from "@/lib/pdf-brand";
import { SITE_CONFIG } from "@/lib/site-config";

/**
 * Documentos emitidos pela Dra. Letícia no papel timbrado oficial:
 * atestado, declaração, receituário, solicitação de exames, orientação e livre.
 * Gerados só no navegador: nada é salvo no servidor.
 */

export type LetterheadDocType =
  | "atestado"
  | "declaracao"
  | "receituario"
  | "exames"
  | "orientacao"
  | "livre";

export interface LetterheadDocInput {
  type: LetterheadDocType;
  title: string;
  patientName: string;
  patientCpf: string;
  body: string;
  city: string;
  issuedAt: string; // AAAA-MM-DD
  signerName: string;
  signerCrn: string;
}

export const DOC_TYPE_OPTIONS: Array<{ value: LetterheadDocType; label: string; title: string }> = [
  { value: "atestado", label: "Atestado", title: "Atestado" },
  { value: "declaracao", label: "Declaração de comparecimento", title: "Declaração de comparecimento" },
  { value: "receituario", label: "Receituário / prescrição", title: "Receituário" },
  { value: "exames", label: "Solicitação de exames", title: "Solicitação de exames" },
  { value: "orientacao", label: "Orientação / notificação", title: "Orientação nutricional" },
  { value: "livre", label: "Documento livre", title: "Documento" },
];

function cpfPart(cpf: string): string {
  return cpf.trim() ? `, CPF ${cpf.trim()},` : "";
}

/** Texto inicial de cada tipo (a Dra. edita à vontade antes de gerar). */
export function buildDocTemplate(
  type: LetterheadDocType,
  patientName: string,
  patientCpf: string
): string {
  const name = patientName.trim() || "[nome do paciente]";
  switch (type) {
    case "atestado":
      return `Atesto, para os devidos fins, que ${name}${cpfPart(patientCpf)} esteve sob meus cuidados em consulta nutricional nesta data, no período das __:__ às __:__, necessitando de afastamento de suas atividades por ___ dia(s).`;
    case "declaracao":
      return `Declaro, para os devidos fins, que ${name}${cpfPart(patientCpf)} compareceu a consulta nutricional nesta data, no período das __:__ às __:__.`;
    case "receituario":
      return `Paciente: ${name}\n\nUso oral:\n\n1. [Suplemento / fórmula] — [dose] — [como tomar] — [por quanto tempo]\n\n2. [Suplemento / fórmula] — [dose] — [como tomar] — [por quanto tempo]`;
    case "exames":
      return `Paciente: ${name}\n\nSolicito os seguintes exames laboratoriais:\n\n- Hemograma completo\n- Glicemia de jejum e hemoglobina glicada\n- Perfil lipídico (colesterol total e frações, triglicerídeos)\n- TSH e T4 livre\n- Vitamina D (25-OH) e vitamina B12\n- Ferritina\n\nJustificativa clínica: acompanhamento nutricional.`;
    case "orientacao":
      return `Paciente: ${name}\n\n[Escreva aqui a orientação ou o aviso para o paciente.]`;
    case "livre":
    default:
      return "";
  }
}

const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export function formatLongDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return "";
  return `${d} de ${MONTHS[m - 1]} de ${y}`;
}

function slug(text: string): string {
  return (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "documento"
  );
}

export async function buildLetterheadDocPdf(input: LetterheadDocInput): Promise<Uint8Array> {
  const { jsPDF } = await import("jspdf");
  await loadBrandAssets();
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const marginX = 22;
  const maxWidth = 210 - marginX * 2;
  const lineH = 6;
  // Reserva espaço para data e assinatura no fim
  const signatureBlockH = 34;

  let y = drawLetterheadPage(doc) + 10;

  doc.setFont("times", "bold");
  doc.setFontSize(17);
  doc.setTextColor(...BRAND_RGB.wine);
  doc.text((input.title || "Documento").toUpperCase(), 105, y, { align: "center" });
  y += 4;
  doc.setDrawColor(...BRAND_RGB.cream);
  doc.setLineWidth(0.5);
  doc.line(80, y, 130, y);
  y += 12;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...BRAND_RGB.ink);

  const paragraphs = input.body.replace(/\r\n/g, "\n").split("\n");
  for (const paragraph of paragraphs) {
    if (!paragraph.trim()) {
      y += lineH * 0.6;
      continue;
    }
    const lines = doc.splitTextToSize(paragraph, maxWidth) as string[];
    lines.forEach((line, idx) => {
      if (y + lineH > LETTERHEAD_CONTENT_BOTTOM) {
        doc.addPage();
        y = drawLetterheadPage(doc) + 6;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(11);
        doc.setTextColor(...BRAND_RGB.ink);
      }
      const isLast = idx === lines.length - 1;
      const looksLikeList = /^\s*([-•]|\d+[.)])\s/.test(paragraph);
      if (!isLast && !looksLikeList && lines.length > 1) {
        doc.text(line, marginX, y, { align: "justify", maxWidth });
      } else {
        doc.text(line, marginX, y);
      }
      y += lineH;
    });
  }

  if (y + signatureBlockH > LETTERHEAD_CONTENT_BOTTOM) {
    doc.addPage();
    y = drawLetterheadPage(doc) + 6;
  }
  y = Math.max(y + 12, LETTERHEAD_CONTENT_BOTTOM - signatureBlockH);

  const place = [input.city.trim(), formatLongDate(input.issuedAt)].filter(Boolean).join(", ");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(...BRAND_RGB.ink);
  if (place) doc.text(`${place}.`, 210 - marginX, y, { align: "right" });

  y += 18;
  doc.setDrawColor(...BRAND_RGB.wine);
  doc.setLineWidth(0.3);
  doc.line(70, y, 140, y);
  y += 5;
  doc.setFont("times", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(...BRAND_RGB.wine);
  doc.text(input.signerName || SITE_CONFIG.brandName, 105, y, { align: "center" });
  y += 4.6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.8);
  doc.setTextColor(...BRAND_RGB.muted);
  doc.text(
    `Nutricionista · ${input.signerCrn || SITE_CONFIG.crn}`,
    105,
    y,
    { align: "center" }
  );

  return new Uint8Array(doc.output("arraybuffer"));
}

export async function downloadLetterheadDocPdf(input: LetterheadDocInput): Promise<void> {
  const bytes = await buildLetterheadDocPdf(input);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug(input.title)}-${slug(input.patientName || "paciente")}-${input.issuedAt}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Abre o PDF em outra aba para conferir antes de baixar/imprimir. */
export async function previewLetterheadDocPdf(input: LetterheadDocInput): Promise<void> {
  const bytes = await buildLetterheadDocPdf(input);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
