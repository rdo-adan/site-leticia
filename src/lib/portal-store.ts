import {
  type InvoiceRecord,
  type MealPlanRecord,
} from "@/lib/diet-pdf";
import { type ClinicalNutritionReport } from "@/lib/nutrition-calculations";

export interface MealPlanCommentRecord {
  id: string;
  mealId: string | null;
  authorRole: "patient" | "admin";
  authorName: string;
  tag: "liked" | "swap_request" | "question" | "nutritionist_reply";
  message: string;
  resolved: boolean;
  createdAt: string;
}

export interface AdminAgendaItem {
  id: string;
  patientName: string;
  patientEmail: string;
  planName: string;
  consultationNumber: number;
  scheduledAt: string;
  meetingUrl: string;
  status: "scheduled" | "completed";
}

/** Consulta da agenda do painel (`/api/admin/appointments`). */
export interface AdminAppointment {
  id: string;
  orderId: string;
  /** Quem marcou: Cal.com, o painel, ou a seção de consultas avulsas. */
  source: "calcom" | "panel" | "extra";
  patientName: string;
  patientEmail: string;
  patientWhatsapp: string;
  planName: string;
  consultationNumber: number | null;
  scheduledAt: string;
  meetingUrl: string | null;
  status: "scheduled" | "completed" | "rescheduled" | "cancelled";
  notes?: string;
}

export interface AdminPatientRecord {
  id: string;
  orderId: string;
  fullName: string;
  email: string;
  whatsapp: string;
  planSlug: "start-nutri" | "lc30" | "lc60";
  planName: string;
  amountCents: number;
  clinicalStatus:
    | "awaiting_payment"
    | "awaiting_anamnesis"
    | "awaiting_schedule"
    | "in_preparation"
    | "delivered_dietsystem"
    | "completed";
  createdAt: string;
  /** Data limite de entrega do plano, quando há entrega pendente. */
  deliveryDueAt?: string | null;
  notes?: string;
}

export interface AdminCustomMaterial {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  isFree: boolean;
  allowedPlans: Array<"start-nutri" | "lc30" | "lc60">;
  isPublished: boolean;
  highlights: string[];
  externalUrl?: string;
  createdAt: string;
}

export interface AdminCouponRecord {
  id: string;
  code: string;
  discountPercent: number;
  appliesTo: "all" | "start-nutri" | "lc30" | "lc60";
  currentUses: number;
  isActive: boolean;
}

export const PORTAL_SYNC_CHANNEL = "dra-leticia-portal-sync-v1";
const MEAL_PLAN_KEY = "dra-leticia-demo-meal-plan-v1";
const MEAL_COMMENTS_KEY = "dra-leticia-demo-meal-comments-v1";
const INVOICES_KEY = "dra-leticia-demo-invoices-v1";
const PATIENTS_KEY = "dra-leticia-demo-patients-v1";
const CUSTOM_MATERIALS_KEY = "dra-leticia-demo-custom-materials-v1";
const COUPONS_KEY = "dra-leticia-demo-coupons-v1";

export function broadcastPortalUpdate(
  topic:
    | "meal_plan"
    | "comments"
    | "invoices"
    | "appointments"
    | "patients"
    | "materials"
    | "coupons"
) {
  if (typeof window === "undefined") return;
  try {
    const ch = new BroadcastChannel(PORTAL_SYNC_CHANNEL);
    ch.postMessage({ topic, at: Date.now() });
    ch.close();
  } catch {
    // Fallback automático via evento storage do navegador
  }
}

export function createDefaultDemoMealPlan(orderId: string): MealPlanRecord {
  return {
    id: "demo-mp-01",
    orderId,
    title: "Plano Alimentar Individualizado",
    subtitle: "Estratégia equilibrada sem terrorismo nutricional · Flexível para rotina real",
    dailyKcalTarget: 1780,
    proteinTargetG: 128,
    carbsTargetG: 185,
    fatTargetG: 58,
    waterTargetLiters: 2.4,
    generalNotes:
      "Priorize mastigar com calma, mantenha a garrafinha de água visível durante o trabalho e use as substituições livremente quando comer fora. Qualquer ingrediente que você não encontrar ou quiser trocar, deixe um comentário aqui na plataforma!",
    version: 1,
    updatedAt: new Date().toISOString(),
    meals: [
      {
        id: "meal-breakfast",
        time: "07:30",
        name: "Café da Manhã",
        kcal: 390,
        items: [
          {
            id: "i-1",
            food: "Pão francês sem miolo ou pão integral artesanal",
            quantity: "1 unidade (50 g)",
            substitutions: "2 fatias de pão de forma integral ou 50 g de tapioca com 1 col. chá de chia",
          },
          {
            id: "i-2",
            food: "Ovos mexidos com tomate e orégano",
            quantity: "2 unidades",
            substitutions: "60 g de queijo minas frescal ou 80 g de frango desfiado",
          },
          {
            id: "i-3",
            food: "Mamão papaia ou banana prata",
            quantity: "1 porção (120 g)",
            substitutions: "1 maçã, 1 pera ou 150 g de melão",
          },
        ],
      },
      {
        id: "meal-lunch",
        time: "12:30",
        name: "Almoço",
        kcal: 560,
        items: [
          {
            id: "i-4",
            food: "Filé de frango grelhado (ou peixe assado)",
            quantity: "140 g (pesado pronto)",
            substitutions: "130 g de patinho moído, tilápia ou 150 g de tofu firme",
          },
          {
            id: "i-5",
            food: "Arroz branco ou integral cozido",
            quantity: "4 col. sopa cheias (120 g)",
            substitutions: "140 g de batata inglesa/doce assada ou 120 g de macarrão cozido",
          },
          {
            id: "i-6",
            food: "Feijão carioca ou preto cozido (grãos + caldo)",
            quantity: "1 concha média (90 g)",
            substitutions: "90 g de lentilha ou grão-de-bico cozido",
          },
          {
            id: "i-7",
            food: "Salada crua colorida + 1 fio de azeite extravirgem",
            quantity: "À vontade + 1 col. chá azeite",
            substitutions: "Legumes refogados (abobrinha, brócolis, cenoura)",
          },
        ],
      },
      {
        id: "meal-snack",
        time: "16:30",
        name: "Lanche da Tarde",
        kcal: 320,
        items: [
          {
            id: "i-8",
            food: "Iogurte natural integral ou desnatado",
            quantity: "1 pote (170 g)",
            substitutions: "200 mL de leite semidesnatado ou bebida vegetal proteica",
          },
          {
            id: "i-9",
            food: "Whey protein (sabor de preferência) + aveia em flocos",
            quantity: "1 scoop (30 g) + 2 col. sopa aveia",
            substitutions: "30 g de queijo cottage + 1 fruta + 15 g de castanhas",
          },
        ],
      },
      {
        id: "meal-dinner",
        time: "20:00",
        name: "Jantar",
        kcal: 510,
        items: [
          {
            id: "i-10",
            food: "Carne magra (patinho/alcatra) ou omelete recheada",
            quantity: "130 g pronto",
            substitutions: "140 g de peito de frango ou filé de peixe grelhado",
          },
          {
            id: "i-11",
            food: "Purê de batata ou mandioca cozida",
            quantity: "130 g",
            substitutions: "110 g de arroz ou 2 unidades de wrap integral",
          },
          {
            id: "i-12",
            food: "Legumes assados no forno / airfryer + azeite",
            quantity: "150 g + 1 col. chá azeite",
            substitutions: "Salada completa com folhas verdes e tomate cereja",
          },
        ],
      },
    ],
    shoppingList: [
      { id: "s-1", category: "Proteínas", item: "Peito de frango (filé)", quantity: "1,2 kg" },
      { id: "s-2", category: "Proteínas", item: "Patinho moído ou em iscas", quantity: "800 g" },
      { id: "s-3", category: "Proteínas", item: "Ovos brancos ou caipiras", quantity: "2 dúzias" },
      { id: "s-4", category: "Proteínas", item: "Whey protein concentrado/isolado", quantity: "1 pote" },
      { id: "s-5", category: "Frutas e Verduras", item: "Mamão, banana prata e maçã", quantity: "Mix para 7 dias" },
      { id: "s-6", category: "Frutas e Verduras", item: "Folhas verdes (alface, rúcula) e tomate", quantity: "3 maços + 500 g" },
      { id: "s-7", category: "Frutas e Verduras", item: "Abobrinha, brócolis e cenoura", quantity: "1 kg variado" },
      { id: "s-8", category: "Carboidratos e Grãos", item: "Arroz branco ou integral", quantity: "1 pacote (1 kg)" },
      { id: "s-9", category: "Carboidratos e Grãos", item: "Feijão carioca ou preto", quantity: "1 pacote (1 kg)" },
      { id: "s-10", category: "Carboidratos e Grãos", item: "Batata inglesa / doce e pão integral", quantity: "1 kg + 1 pacote" },
      { id: "s-11", category: "Carboidratos e Grãos", item: "Aveia em flocos finos", quantity: "250 g" },
      { id: "s-12", category: "Laticínios e Gorduras Boas", item: "Iogurte natural sem açúcar", quantity: "7 potes" },
      { id: "s-13", category: "Laticínios e Gorduras Boas", item: "Azeite de oliva extravirgem", quantity: "1 garrafa (250 mL)" },
    ],
  };
}

export function createDefaultDemoComments(): MealPlanCommentRecord[] {
  return [
    {
      id: "c-demo-1",
      mealId: "meal-snack",
      authorRole: "nutritionist_reply" === "nutritionist_reply" ? "admin" : "admin",
      authorName: "Dra. Letícia Cabeça",
      tag: "nutritionist_reply",
      message:
        "Seu plano inicial já está liberado! Teste essa semana e me conte aqui se quiser trocar qualquer ingrediente, horário ou receita.",
      resolved: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    },
  ];
}

export function createDefaultDemoInvoices(
  orderId: string,
  planName: string,
  amountCents: number
): InvoiceRecord[] {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  const prevMonthDate = new Date(year, month - 2, 10);
  const currMonthDate = new Date(year, month - 1, 10);
  const nextMonthDate = new Date(year, month, 10);

  return [
    {
      id: `INV-${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, "0")}`,
      orderId,
      referenceYear: prevMonthDate.getFullYear(),
      referenceMonth: prevMonthDate.getMonth() + 1,
      planName,
      amountCents,
      dueDate: prevMonthDate.toISOString().slice(0, 10),
      asaasInvoiceUrl: "https://www.asaas.com/000/c/xng9q48da1zw9ox4",
      gatewayStatus: "paid_gateway",
      receiptFileName: "comprovante-pix-anterior.pdf",
      receiptUploadedAt: prevMonthDate.toISOString(),
      nutritionistVerified: true,
      nutritionistVerifiedAt: prevMonthDate.toISOString(),
      nutritionistNotes: "Valor conferido no extrato Asaas.",
    },
    {
      id: `INV-${currMonthDate.getFullYear()}-${String(currMonthDate.getMonth() + 1).padStart(2, "0")}`,
      orderId,
      referenceYear: currMonthDate.getFullYear(),
      referenceMonth: currMonthDate.getMonth() + 1,
      planName,
      amountCents,
      dueDate: currMonthDate.toISOString().slice(0, 10),
      asaasInvoiceUrl: "https://www.asaas.com/000/c/xng9q48da1zw9ox4",
      gatewayStatus: "receipt_submitted",
      receiptFileName: "comprovante-pix-atual.jpg",
      receiptUploadedAt: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
      nutritionistVerified: false,
      nutritionistVerifiedAt: null,
      nutritionistNotes: null,
    },
    {
      id: `INV-${nextMonthDate.getFullYear()}-${String(nextMonthDate.getMonth() + 1).padStart(2, "0")}`,
      orderId,
      referenceYear: nextMonthDate.getFullYear(),
      referenceMonth: nextMonthDate.getMonth() + 1,
      planName,
      amountCents,
      dueDate: nextMonthDate.toISOString().slice(0, 10),
      asaasInvoiceUrl: "https://www.asaas.com/000/c/xng9q48da1zw9ox4",
      gatewayStatus: "pending",
      receiptFileName: null,
      receiptUploadedAt: null,
      nutritionistVerified: false,
      nutritionistVerifiedAt: null,
      nutritionistNotes: null,
    },
  ];
}

export function loadDemoMealPlan(orderId: string): MealPlanRecord {
  if (typeof window === "undefined") return createDefaultDemoMealPlan(orderId);
  const scopedKey = `${MEAL_PLAN_KEY}:${orderId}`;
  try {
    const raw =
      window.localStorage.getItem(scopedKey) ??
      window.localStorage.getItem(MEAL_PLAN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MealPlanRecord;
      return { ...parsed, orderId };
    }
  } catch {
    // noop
  }
  const fresh = createDefaultDemoMealPlan(orderId);
  saveDemoMealPlan(fresh);
  return fresh;
}

/** Alergias e aversões fictícias, só para a demonstração do editor de dieta. */
export function loadDemoRestrictions(
  orderId: string
): { allergies: string; dislikes: string } | null {
  return orderId === "DEMO-LC60-01"
    ? { allergies: "Alergia a amendoim e intolerância à lactose", dislikes: "Beterraba" }
    : null;
}

export function saveDemoMealPlan(plan: MealPlanRecord): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${MEAL_PLAN_KEY}:${plan.orderId}`,
      JSON.stringify(plan)
    );
    window.localStorage.setItem(MEAL_PLAN_KEY, JSON.stringify(plan));
    broadcastPortalUpdate("meal_plan");
  } catch {
    // noop
  }
}

export function loadDemoComments(orderId?: string): MealPlanCommentRecord[] {
  if (typeof window === "undefined") return createDefaultDemoComments();
  const scopedKey = orderId ? `${MEAL_COMMENTS_KEY}:${orderId}` : MEAL_COMMENTS_KEY;
  try {
    const raw =
      window.localStorage.getItem(scopedKey) ??
      (!orderId ? window.localStorage.getItem(MEAL_COMMENTS_KEY) : null);
    if (raw) return JSON.parse(raw) as MealPlanCommentRecord[];
  } catch {
    // noop
  }
  if (orderId && orderId !== "DEMO-LC60-01") {
    return [];
  }
  const fresh = createDefaultDemoComments();
  saveDemoComments(fresh, orderId);
  return fresh;
}

export function saveDemoComments(
  comments: MealPlanCommentRecord[],
  orderId?: string
): void {
  if (typeof window === "undefined") return;
  try {
    if (orderId) {
      window.localStorage.setItem(
        `${MEAL_COMMENTS_KEY}:${orderId}`,
        JSON.stringify(comments)
      );
    }
    window.localStorage.setItem(MEAL_COMMENTS_KEY, JSON.stringify(comments));
    broadcastPortalUpdate("comments");
  } catch {
    // noop
  }
}

export function loadDemoInvoices(
  orderId: string,
  planName: string,
  amountCents: number
): InvoiceRecord[] {
  if (typeof window === "undefined") {
    return createDefaultDemoInvoices(orderId, planName, amountCents);
  }
  try {
    const raw = window.localStorage.getItem(INVOICES_KEY);
    if (raw) return JSON.parse(raw) as InvoiceRecord[];
  } catch {
    // noop
  }
  const fresh = createDefaultDemoInvoices(orderId, planName, amountCents);
  saveDemoInvoices(fresh);
  return fresh;
}

export function saveDemoInvoices(invoices: InvoiceRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(INVOICES_KEY, JSON.stringify(invoices));
    broadcastPortalUpdate("invoices");
  } catch {
    // noop
  }
}

export function createDefaultDemoPatients(): AdminPatientRecord[] {
  return [
    {
      id: "pat-demo-1",
      orderId: "DEMO-LC60-01",
      fullName: "Paciente Demonstração",
      email: "paciente@exemplo.com",
      whatsapp: "5591981124178",
      planSlug: "lc60",
      planName: "LC60",
      amountCents: 32400,
      clinicalStatus: "in_preparation",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
      notes: "Foco em emagrecimento sustentável e constância semanal.",
    },
    {
      id: "pat-demo-2",
      orderId: "DEMO-LC30-02",
      fullName: "Mariana Silva",
      email: "mariana.silva@exemplo.com",
      whatsapp: "5591988881111",
      planSlug: "lc30",
      planName: "LC30",
      amountCents: 20000,
      clinicalStatus: "delivered_dietsystem",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 25).toISOString(),
      notes: "Saúde da mulher / SOP — retornando exames no próximo mês.",
    },
    {
      id: "pat-demo-3",
      orderId: "DEMO-SN-03",
      fullName: "Rafael Costa",
      email: "rafael.costa@exemplo.com",
      whatsapp: "5511977772222",
      planSlug: "start-nutri",
      planName: "Start Nutri",
      amountCents: 9000,
      clinicalStatus: "awaiting_anamnesis",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
      notes: "Treino de hipertrofia 4x/sem.",
    },
  ];
}

export function loadDemoPatients(): AdminPatientRecord[] {
  if (typeof window === "undefined") return createDefaultDemoPatients();
  try {
    const raw = window.localStorage.getItem(PATIENTS_KEY);
    if (raw) return JSON.parse(raw) as AdminPatientRecord[];
  } catch {
    // noop
  }
  const fresh = createDefaultDemoPatients();
  saveDemoPatients(fresh);
  return fresh;
}

export function saveDemoPatients(patients: AdminPatientRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PATIENTS_KEY, JSON.stringify(patients));
    broadcastPortalUpdate("patients");
  } catch {
    // noop
  }
}

export function loadDemoCustomMaterials(): AdminCustomMaterial[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_MATERIALS_KEY);
    if (raw) return JSON.parse(raw) as AdminCustomMaterial[];
  } catch {
    // noop
  }
  return [];
}

export function saveDemoCustomMaterials(materials: AdminCustomMaterial[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOM_MATERIALS_KEY, JSON.stringify(materials));
    broadcastPortalUpdate("materials");
  } catch {
    // noop
  }
}

export function createDefaultDemoCoupons(): AdminCouponRecord[] {
  return [
    {
      id: "coup-demo-1",
      code: "TESTE10",
      discountPercent: 10,
      appliesTo: "all",
      currentUses: 4,
      isActive: true,
    },
    {
      id: "coup-demo-2",
      code: "TESTESTART",
      discountPercent: 10,
      appliesTo: "start-nutri",
      currentUses: 2,
      isActive: true,
    },
  ];
}

export function loadDemoCoupons(): AdminCouponRecord[] {
  if (typeof window === "undefined") return createDefaultDemoCoupons();
  try {
    const raw = window.localStorage.getItem(COUPONS_KEY);
    if (raw) return JSON.parse(raw) as AdminCouponRecord[];
  } catch {
    // noop
  }
  const fresh = createDefaultDemoCoupons();
  saveDemoCoupons(fresh);
  return fresh;
}

export function saveDemoCoupons(coupons: AdminCouponRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COUPONS_KEY, JSON.stringify(coupons));
    broadcastPortalUpdate("coupons");
  } catch {
    // noop
  }
}

/** Constrói link direto do Google Calendar com detalhes da consulta + Google Meet */
export function buildGoogleCalendarUrl(params: {
  title: string;
  startIso: string;
  durationMinutes?: number;
  details: string;
  location?: string;
}): string {
  const start = new Date(params.startIso);
  const end = new Date(
    start.getTime() + (params.durationMinutes ?? 60) * 60 * 1000
  );
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");

  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.set("action", "TEMPLATE");
  url.searchParams.set("text", params.title);
  url.searchParams.set("dates", `${fmt(start)}/${fmt(end)}`);
  url.searchParams.set("details", params.details);
  if (params.location) url.searchParams.set("location", params.location);
  return url.toString();
}

/** Gera resumo estruturado completo para envio ao WhatsApp Business da Dra. Letícia */
export function buildCompleteWhatsAppDossierMessage(params: {
  patientName: string;
  patientEmail: string;
  planName: string;
  orderId: string;
  paymentStatusText: string;
  report: ClinicalNutritionReport;
  photosCount: number;
  examsCount: number;
  scheduledAt?: string | null;
  meetingUrl?: string | null;
}): string {
  const lines = [
    `Olá, Dra. Letícia! Acabei de preencher meu Questionário Clínico na plataforma:`,
    ``,
    `*Paciente:* ${params.patientName} (${params.patientEmail})`,
    `*Plano:* ${params.planName} · Pedido #${params.orderId}`,
    `*Pagamento:* ${params.paymentStatusText}`,
    ``,
    `*Resumo dos Índices Calculados:*`,
    `• Peso/Altura: ${params.report.weightKg ?? "—"} kg | ${params.report.heightCm ?? "—"} cm`,
    `• IMC: ${params.report.bmi ?? "—"} kg/m² (${params.report.bmiClassification})`,
    `• TMB (Mifflin): ${params.report.bmrMifflinKcal ?? "—"} kcal | GET: ${params.report.tdeeKcal ?? "—"} kcal`,
    `• Meta sugerida: ${params.report.suggestedTargetKcal ?? "—"} kcal (P ${params.report.proteinGrams ?? "—"}g / C ${params.report.carbsGrams ?? "—"}g / G ${params.report.fatGrams ?? "—"}g)`,
    `• % Gordura est.: ${params.report.bodyFatPercent ?? "—"}% | Idade Metabólica: ${params.report.metabolicAgeYears ?? "—"} anos`,
    `• Hidratação meta: ${params.report.idealWaterLiters ?? "—"} L/dia (atual ${params.report.currentWaterLiters ?? "—"} L)`,
    `• Arquivos na pasta: ${params.photosCount} foto(s) + ${params.examsCount} exame(s)`,
  ];

  if (params.scheduledAt) {
    lines.push(
      ``,
      `*Consulta Agendada:* ${new Date(params.scheduledAt).toLocaleString("pt-BR")}`
    );
    if (params.meetingUrl) {
      lines.push(`*Sala Google Meet:* ${params.meetingUrl}`);
    }
  }

  lines.push(
    ``,
    `O relatório completo estilizado (com fotos, gráficos e lista Chave:Valor) já está salvo na plataforma!`
  );

  return lines.join("\n");
}
