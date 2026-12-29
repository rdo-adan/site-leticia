import {
  BRAND_RGB,
  drawLeticiaPdfFooter,
  drawLeticiaPdfHeader,
  loadBrandAssets,
} from "@/lib/pdf-brand";
import { SITE_CONFIG } from "@/lib/site-config";
import { formatBRL } from "@/lib/utils";

export interface MealItemRecord {
  id: string;
  food: string;
  /** Descrição livre ou formatada (ex.: "2 unid · 100 g") */
  quantity: string;
  /** Campos estruturados preenchidos no Construtor de Dieta por Caixas */
  qty?: number;
  unit?: string;
  weightGrams?: number;
  kcal?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  /** Alimento da tabela que calcula os macros ("taco:3" ou "own:<id>") */
  foodRef?: string;
  foodBase?: string;
  per100?: { kcal: number; proteinG: number; carbsG: number; fatG: number };
  substitutions: string;
}

export interface MealBlockRecord {
  id: string;
  time: string;
  name: string;
  kcal: number;
  notes?: string;
  items: MealItemRecord[];
  /** Insumos para compra desta refeição (informados pela Dra. Letícia) */
  ingredients?: ShoppingItemRecord[];
}

export interface ShoppingItemRecord {
  id: string;
  category: string;
  item: string;
  quantity: string;
  /** Somado das refeições (refeito a cada atualização) */
  auto?: boolean;
}

export interface MealPlanRecord {
  id: string;
  orderId: string;
  title: string;
  subtitle: string;
  dailyKcalTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  waterTargetLiters: number;
  generalNotes: string;
  meals: MealBlockRecord[];
  shoppingList: ShoppingItemRecord[];
  version: number;
  updatedAt: string;
}

export interface InvoiceRecord {
  id: string;
  orderId: string;
  patientName?: string;
  patientEmail?: string;
  referenceYear: number;
  referenceMonth: number;
  planName: string;
  amountCents: number;
  dueDate: string;
  asaasInvoiceUrl?: string | null;
  gatewayStatus: "pending" | "paid_gateway" | "receipt_submitted" | "overdue";
  receiptFileName?: string | null;
  receiptDataUrl?: string | null;
  receiptUploadedAt?: string | null;
  nutritionistVerified: boolean;
  nutritionistVerifiedAt?: string | null;
  nutritionistNotes?: string | null;
}

/**
 * Lista de compras: com mealId, só os insumos daquela refeição;
 * sem mealId, a lista geral do plano somada aos insumos de todas as refeições
 * (itens iguais na mesma seção são agrupados).
 */
export function buildShoppingList(
  mealPlan: MealPlanRecord,
  mealId?: string | null
): ShoppingItemRecord[] {
  if (mealId) {
    const meal = mealPlan.meals.find((m) => m.id === mealId);
    return (meal?.ingredients ?? []).filter((i) => i.item.trim());
  }
  const merged = new Map<string, ShoppingItemRecord>();
  const all = [
    ...mealPlan.shoppingList,
    ...mealPlan.meals.flatMap((m) => m.ingredients ?? []),
  ];
  for (const row of all) {
    if (!row.item.trim()) continue;
    const key = `${row.category.trim().toLowerCase()}|${row.item.trim().toLowerCase()}`;
    const prev = merged.get(key);
    if (!prev) {
      merged.set(key, { ...row });
    } else if (row.quantity.trim() && row.quantity.trim() !== prev.quantity.trim()) {
      merged.set(key, {
        ...prev,
        quantity: [prev.quantity, row.quantity].filter((q) => q.trim()).join(" + "),
      });
    }
  }
  return Array.from(merged.values());
}

function slugifyFilePart(text: string): string {
  return (
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "refeicao"
  );
}

const MONTH_NAMES_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function triggerDownload(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: "application/pdf",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Gera PDF oficial estilizado da Dieta / Plano Alimentar com Logo LC */
export async function downloadMealPlanPdf(params: {
  patientName: string;
  planName: string;
  mealPlan: MealPlanRecord;
  /** Exporta só o cardápio desta refeição */
  mealId?: string | null;
}): Promise<void> {
  const { jsPDF } = await import("jspdf");
  await loadBrandAssets();
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const { patientName, planName, mealPlan, mealId } = params;
  const marginX = 16;
  const maxWidth = 178;
  const onlyMeal = mealId
    ? mealPlan.meals.find((m) => m.id === mealId) ?? null
    : null;
  const mealsToPrint = onlyMeal ? [onlyMeal] : mealPlan.meals;

  let y = drawLeticiaPdfHeader(
    doc,
    onlyMeal
      ? `Cardápio · ${onlyMeal.name}`
      : mealPlan.title || "Plano Alimentar Individualizado",
    `${patientName} · Plano ${planName} · Versão ${mealPlan.version}`
  );

  const ensureSpace = (needed: number) => {
    if (y + needed > 274) {
      doc.addPage();
      y = 18;
    }
  };

  // Faixa de Metas Diárias
  const goals = [
    { label: "META CALÓRICA", val: `${mealPlan.dailyKcalTarget} kcal` },
    { label: "PROTEÍNAS", val: `${mealPlan.proteinTargetG} g/dia` },
    { label: "CARBOIDRATOS", val: `${mealPlan.carbsTargetG} g/dia` },
    { label: "GORDURAS", val: `${mealPlan.fatTargetG} g/dia` },
    { label: "HIDRATAÇÃO", val: `${mealPlan.waterTargetLiters} L/dia` },
  ];
  const gw = (maxWidth - 12) / 5;
  goals.forEach((g, idx) => {
    const gx = marginX + idx * (gw + 3);
    doc.setFillColor(...BRAND_RGB.cream);
    doc.roundedRect(gx, y, gw, 15, 2.2, 2.2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(...BRAND_RGB.wine);
    doc.text(g.label, gx + gw / 2, y + 5, { align: "center" });
    doc.setFontSize(9.8);
    doc.text(g.val, gx + gw / 2, y + 11.4, { align: "center" });
  });
  y += 21;

  // Blocos de Refeição
  for (const meal of mealsToPrint) {
    ensureSpace(28);
    doc.setFillColor(...BRAND_RGB.wine);
    doc.roundedRect(marginX, y, maxWidth, 8, 2, 2, "F");
    doc.setTextColor(...BRAND_RGB.offWhite);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.4);
    doc.text(`${meal.time}  ·  ${meal.name}`, marginX + 4, y + 5.3);
    doc.setFontSize(8.2);
    doc.text(`~${meal.kcal} kcal`, marginX + maxWidth - 4, y + 5.3, {
      align: "right",
    });
    y += 11;

    for (const item of meal.items) {
      const macroParts: string[] = [];
      if (item.weightGrams && item.weightGrams > 0) macroParts.push(`${item.weightGrams} g`);
      if (item.kcal && item.kcal > 0) macroParts.push(`${item.kcal} kcal`);
      if (item.proteinG || item.carbsG || item.fatG) {
        macroParts.push(
          `P ${item.proteinG ?? 0}g · C ${item.carbsG ?? 0}g · G ${item.fatG ?? 0}g`
        );
      }
      const macroLine = macroParts.length > 0 ? macroParts.join("  |  ") : "";
      const subLines = item.substitutions
        ? doc.splitTextToSize(`Substituições: ${item.substitutions}`, maxWidth - 10)
        : [];
      const extraMacroH = macroLine ? 3.8 : 0;
      const blockH = 6.5 + extraMacroH + subLines.length * 3.8 + 2.5;
      ensureSpace(blockH);

      doc.setFillColor(...BRAND_RGB.offWhite);
      doc.roundedRect(marginX, y - 3.6, maxWidth, blockH, 1.8, 1.8, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.8);
      doc.setTextColor(...BRAND_RGB.wineDark);
      doc.text(`• ${item.food}`, marginX + 3.5, y + 0.5);

      const qtyDisplay =
        item.quantity?.trim() ||
        [item.qty, item.unit].filter(Boolean).join(" ") ||
        (item.weightGrams ? `${item.weightGrams} g` : "");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.4);
      doc.setTextColor(...BRAND_RGB.wine);
      doc.text(qtyDisplay, marginX + maxWidth - 3.5, y + 0.5, {
        align: "right",
      });

      let innerY = y + 4.6;
      if (macroLine) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.4);
        doc.setTextColor(...BRAND_RGB.ink);
        doc.text(macroLine, marginX + 6.5, innerY);
        innerY += 3.8;
      }

      if (subLines.length > 0) {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(7.6);
        doc.setTextColor(...BRAND_RGB.muted);
        doc.text(subLines, marginX + 6.5, innerY);
      }

      y += blockH + 1.8;
    }

    const mealIngredients = (meal.ingredients ?? []).filter((i) => i.item.trim());
    if (mealIngredients.length > 0) {
      ensureSpace(10);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.6);
      doc.setTextColor(...BRAND_RGB.wine);
      doc.text("INSUMOS PARA COMPRA", marginX + 3.5, y + 1);
      y += 5;
      for (const ing of mealIngredients) {
        ensureSpace(5);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(...BRAND_RGB.ink);
        doc.text(`– ${ing.item}`, marginX + 5, y);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...BRAND_RGB.wine);
        doc.text(ing.quantity, marginX + maxWidth - 3.5, y, { align: "right" });
        y += 4.4;
      }
    }
    y += 3;
  }

  // Orientações Gerais da Dra. Letícia
  if (!onlyMeal && mealPlan.generalNotes.trim()) {
    const noteLines = doc.splitTextToSize(mealPlan.generalNotes, maxWidth - 8);
    ensureSpace(14 + noteLines.length * 4.2);
    doc.setFillColor(...BRAND_RGB.cream);
    doc.roundedRect(
      marginX,
      y,
      maxWidth,
      10 + noteLines.length * 4.2,
      2.5,
      2.5,
      "F"
    );
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.6);
    doc.setTextColor(...BRAND_RGB.wine);
    doc.text("ORIENTAÇÕES DA DRA. LETÍCIA CABEÇA", marginX + 4, y + 5.5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    doc.setTextColor(...BRAND_RGB.ink);
    doc.text(noteLines, marginX + 4, y + 10.2);
  }

  drawLeticiaPdfFooter(doc);
  triggerDownload(
    new Uint8Array(doc.output("arraybuffer")),
    onlyMeal
      ? `cardapio-${slugifyFilePart(onlyMeal.name)}-v${mealPlan.version}.pdf`
      : `dieta-dra-leticia-v${mealPlan.version}.pdf`
  );
}

/** Gera PDF oficial imprimível da Lista de Compras da Dieta com Logo LC */
export async function downloadShoppingListPdf(params: {
  patientName: string;
  mealPlan: MealPlanRecord;
  /** Só os insumos desta refeição (ex.: café da manhã) */
  mealId?: string | null;
}): Promise<void> {
  const { jsPDF } = await import("jspdf");
  await loadBrandAssets();
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const { patientName, mealPlan, mealId } = params;
  const marginX = 16;
  const maxWidth = 178;
  const onlyMeal = mealId
    ? mealPlan.meals.find((m) => m.id === mealId) ?? null
    : null;
  const rows = buildShoppingList(mealPlan, onlyMeal?.id ?? null);

  let y = drawLeticiaPdfHeader(
    doc,
    onlyMeal ? `Lista de Compras · ${onlyMeal.name}` : "Lista de Compras da Dieta",
    `Organizada por seção de mercado · Paciente: ${patientName} · Versão ${mealPlan.version}`
  );

  const ensureSpace = (needed: number) => {
    if (y + needed > 274) {
      doc.addPage();
      y = 18;
    }
  };

  // Agrupa por categoria
  const grouped = new Map<string, ShoppingItemRecord[]>();
  for (const row of rows) {
    const list = grouped.get(row.category) ?? [];
    list.push(row);
    grouped.set(row.category, list);
  }

  for (const [category, items] of grouped.entries()) {
    ensureSpace(16);
    doc.setFillColor(...BRAND_RGB.cream);
    doc.roundedRect(marginX, y, maxWidth, 7.5, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...BRAND_RGB.wine);
    doc.text(category.toUpperCase(), marginX + 4, y + 5);
    y += 11;

    for (const item of items) {
      ensureSpace(7);
      // Quadradinho imprimível de checklist
      doc.setDrawColor(...BRAND_RGB.wine);
      doc.setLineWidth(0.35);
      doc.rect(marginX + 3, y - 3.2, 3.6, 3.6, "S");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...BRAND_RGB.ink);
      doc.text(item.item, marginX + 10, y - 0.2);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(...BRAND_RGB.wine);
      doc.text(item.quantity, marginX + maxWidth - 3, y - 0.2, {
        align: "right",
      });

      doc.setDrawColor(238, 228, 218);
      doc.line(marginX + 3, y + 1.8, marginX + maxWidth - 3, y + 1.8);
      y += 6.8;
    }
    y += 4;
  }

  drawLeticiaPdfFooter(doc);
  triggerDownload(
    new Uint8Array(doc.output("arraybuffer")),
    onlyMeal
      ? `lista-de-compras-${slugifyFilePart(onlyMeal.name)}-v${mealPlan.version}.pdf`
      : `lista-de-compras-dra-leticia-v${mealPlan.version}.pdf`
  );
}

/** Gera Comprovante Oficial de Pagamento / Fatura (.PDF) com Logo LC */
export async function downloadPaymentReceiptPdf(params: {
  patientName: string;
  patientEmail: string;
  invoice: InvoiceRecord;
}): Promise<void> {
  const { jsPDF } = await import("jspdf");
  await loadBrandAssets();
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const { patientName, patientEmail, invoice } = params;
  const marginX = 16;
  const maxWidth = 178;

  const monthLabel = `${MONTH_NAMES_PT[invoice.referenceMonth - 1] ?? invoice.referenceMonth}/${invoice.referenceYear}`;

  let y = drawLeticiaPdfHeader(
    doc,
    "Comprovante de Pagamento",
    `Referência ${monthLabel} · Fatura #${invoice.id.slice(0, 10).toUpperCase()}`
  );

  // Selo de Status (Verificação em 2 Etapas)
  const isOk = invoice.nutritionistVerified;
  doc.setFillColor(isOk ? 232 : 254, isOk ? 248 : 243, isOk ? 239 : 225);
  doc.roundedRect(marginX, y, maxWidth, 16, 3, 3, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(isOk ? 16 : 160, isOk ? 118 : 95, isOk ? 78 : 10);
  doc.text(
    isOk
      ? "✓ PAGAMENTO CONFIRMADO EM 2 ETAPAS (OK — VERIFICADO PELA DRA. LETÍCIA)"
      : "⏳ ETAPA 1/2 CONCLUÍDA — AGUARDANDO CONFERÊNCIA FINAL DA DRA. LETÍCIA",
    marginX + 5,
    y + 7
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.text(
    isOk && invoice.nutritionistVerifiedAt
      ? `Conferido e aprovado em ${new Date(invoice.nutritionistVerifiedAt).toLocaleString("pt-BR")}`
      : "Comprovante armazenado com segurança na Área do Paciente e enviado à Área da Nutricionista.",
    marginX + 5,
    y + 12.5
  );

  y += 24;

  const rows: Array<[string, string]> = [
    ["Profissional", `${SITE_CONFIG.brandName} — ${SITE_CONFIG.crn}`],
    ["Paciente", `${patientName} (${patientEmail})`],
    ["Plano / Serviço", invoice.planName],
    ["Competência (Mês/Ano)", monthLabel],
    ["Valor", formatBRL(invoice.amountCents)],
    ["Vencimento", new Date(`${invoice.dueDate}T12:00:00`).toLocaleDateString("pt-BR")],
    [
      "Etapa 1 (Asaas / Comprovante)",
      invoice.gatewayStatus === "paid_gateway"
        ? "Confirmado via Asaas"
        : invoice.gatewayStatus === "receipt_submitted"
          ? `Comprovante anexado (${invoice.receiptFileName || "arquivo"})`
          : "Pendente",
    ],
    [
      "Etapa 2 (OK Dra. Letícia)",
      invoice.nutritionistVerified
        ? `OK Confirmado em ${invoice.nutritionistVerifiedAt ? new Date(invoice.nutritionistVerifiedAt).toLocaleString("pt-BR") : "—"}`
        : "Pendente de conferência",
    ],
  ];

  rows.forEach(([k, v], i) => {
    if (i % 2 === 0) {
      doc.setFillColor(251, 247, 243);
      doc.rect(marginX, y - 4, maxWidth, 8, "F");
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.8);
    doc.setTextColor(...BRAND_RGB.wine);
    doc.text(k, marginX + 4, y + 1);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...BRAND_RGB.ink);
    doc.text(v, marginX + 62, y + 1);
    y += 8;
  });

  drawLeticiaPdfFooter(doc);
  triggerDownload(
    new Uint8Array(doc.output("arraybuffer")),
    `comprovante-${invoice.referenceYear}-${String(invoice.referenceMonth).padStart(2, "0")}.pdf`
  );
}
