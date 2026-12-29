/**
 * Camada unificada de customização da Dra. Letícia Cabeça:
 * - Painel de Notícias & Rollercoaster da Home (`news_feed`)
 * - Estúdio de Materiais Recursivos & Loja Avulsa (`custom_materials_studio`)
 * - Customização Completa da Agenda (`scheduling`)
 * - Identidade, Marca & Preferências da Conta (`profile_brand` + `announcement`)
 *
 * Persiste no Supabase (`public.site_settings`) via `/api/settings` em produção
 * e faz fallback transparente para `localStorage` + `BroadcastChannel` no modo demo.
 */

import { isSupabaseConfigured } from "@/lib/supabase/client";

export type StudioThemeId =
  | "wine"
  | "champagne"
  | "cream"
  | "emerald"
  | "obsidian"
  | "terracotta";

/** Cores livres escolhidas no painel ("#rrggbb"); quando existem, valem no lugar do tema. */
export interface StudioCustomColors {
  background: string;
  text: string;
  button: string;
}

export interface StudioThemeSpec {
  id: StudioThemeId;
  label: string;
  cardClass: string;
  badgeClass: string;
  accentDot: string;
  textMutedClass: string;
  buttonClass: string;
}

export const STUDIO_THEMES: Record<StudioThemeId, StudioThemeSpec> = {
  wine: {
    id: "wine",
    label: "Vinho Imperial",
    cardClass:
      "bg-gradient-to-br from-[#6B1D2C] via-[#531320] to-[#320A13] text-cream-50 border-cream-200/15",
    badgeClass: "bg-cream-50/15 text-cream-100 border-cream-100/20",
    accentDot: "#D8B384",
    textMutedClass: "text-cream-100/80",
    buttonClass: "bg-cream-50 text-wine-900 hover:bg-cream-200",
  },
  champagne: {
    id: "champagne",
    label: "Dourado Champagne",
    cardClass:
      "bg-gradient-to-br from-[#FBF4E6] via-[#F5E6CC] to-[#EBD3AE] text-wine-900 border-amber-700/20",
    badgeClass: "bg-wine-900/10 text-wine-900 border-wine-900/15",
    accentDot: "#9E6B24",
    textMutedClass: "text-ink-700",
    buttonClass: "bg-wine-900 text-cream-50 hover:bg-wine-800",
  },
  cream: {
    id: "cream",
    label: "Creme Editorial",
    cardClass:
      "bg-gradient-to-br from-[#FFFFFF] via-[#FBF8F3] to-[#F3EBE0] text-wine-900 border-cream-300",
    badgeClass: "bg-wine-900/8 text-wine-900 border-wine-900/15",
    accentDot: "#6B1D2C",
    textMutedClass: "text-ink-700",
    buttonClass: "bg-wine-900 text-cream-50 hover:bg-wine-800",
  },
  emerald: {
    id: "emerald",
    label: "Esmeralda Botânico",
    cardClass:
      "bg-gradient-to-br from-[#124236] via-[#0F352C] to-[#08221C] text-emerald-50 border-emerald-200/15",
    badgeClass: "bg-emerald-300/15 text-emerald-100 border-emerald-200/20",
    accentDot: "#6EE7B7",
    textMutedClass: "text-emerald-100/80",
    buttonClass: "bg-emerald-50 text-emerald-950 hover:bg-emerald-100",
  },
  obsidian: {
    id: "obsidian",
    label: "Noite Sofisticada",
    cardClass:
      "bg-gradient-to-br from-[#1F1A1C] via-[#2B2024] to-[#141012] text-cream-50 border-white/10",
    badgeClass: "bg-white/10 text-cream-100 border-white/15",
    accentDot: "#E5C392",
    textMutedClass: "text-cream-100/75",
    buttonClass: "bg-cream-50 text-ink-900 hover:bg-cream-200",
  },
  terracotta: {
    id: "terracotta",
    label: "Terracota Acolhedor",
    cardClass:
      "bg-gradient-to-br from-[#9C4A36] via-[#7F3626] to-[#582217] text-cream-50 border-amber-100/20",
    badgeClass: "bg-white/15 text-cream-50 border-white/20",
    accentDot: "#F6D0B1",
    textMutedClass: "text-cream-100/85",
    buttonClass: "bg-cream-50 text-[#6B2718] hover:bg-cream-200",
  },
};

export const STUDIO_COVER_PRESETS: Array<{ label: string; url: string }> = [
  { label: "Retrato Editorial — Dra. Letícia", url: "/images/studio/hero-leticia.webp" },
  { label: "Consulta & Ciência", url: "/images/studio/sobre-leticia.webp" },
  { label: "Materiais & Tablet", url: "/images/studio/materiais-tablet.webp" },
  { label: "Atendimento Online", url: "/images/studio/contato-leticia.webp" },
  { label: "Editorial — Quem Sou Eu", url: "/images/studio/quem-sou-eu-editorial.webp" },
  { label: "Plano LC30", url: "/images/studio/lc30-plano.webp" },
  { label: "Acompanhamento LC60", url: "/images/studio/lc60-acompanhamento.webp" },
  { label: "Start Nutri", url: "/images/studio/start-nutri.webp" },
  { label: "Sem imagem (Foco Tipográfico)", url: "" },
];

// ============================================================================
// 1. NOTÍCIAS & PAINEL ROLLERCOASTER DA HOMEPAGE
// ============================================================================
export type NewsCategory =
  | "novidade"
  | "material"
  | "agenda"
  | "ciencia"
  | "promocao"
  | "evento";

export type NewsEffectStyle =
  | "aurora"
  | "pulse"
  | "glass3d"
  | "ribbon"
  | "minimal";

export interface NewsPostLocaleOverride {
  title?: string;
  subtitle?: string;
  body?: string;
  bullets?: string[];
  badgeText?: string;
  ctaLabel?: string;
}

export interface NewsPostItem {
  id: string;
  title: string;
  subtitle: string;
  body: string;
  bullets: string[];
  category: NewsCategory;
  badgeText: string;
  theme: StudioThemeId;
  customColors?: StudioCustomColors;
  effect: NewsEffectStyle;
  coverImageUrl?: string;
  ctaLabel: string;
  ctaHref: string;
  pinned: boolean;
  isPublished: boolean;
  publishedAt: string;
  /** Traduções opcionais para EN-US / ES-ES */
  translations?: Partial<Record<"en-US" | "es-ES", NewsPostLocaleOverride>>;
  /** Preenchido automaticamente quando sincronizado de um material novo */
  linkedMaterialId?: string;
}

export interface NewsShowcaseConfig {
  enabled: boolean;
  eyebrow: string;
  heading: string;
  subheading: string;
  animationStyle: "rollercoaster3d" | "editorial_carousel" | "magazine_grid";
  speed: "slow" | "medium" | "dynamic" | "manual";
  showTickerMarquee: boolean;
  autoIncludeMaterials: boolean;
  translations?: Partial<
    Record<"en-US" | "es-ES", { eyebrow?: string; heading?: string; subheading?: string }>
  >;
}

export interface NewsFeedState {
  config: NewsShowcaseConfig;
  items: NewsPostItem[];
}

export const DEFAULT_NEWS_FEED: NewsFeedState = {
  config: {
    enabled: true,
    eyebrow: "Radar da Clínica · Novidades ao Vivo",
    heading: "Novidades, materiais frescos e avisos da Dra. Letícia",
    subheading:
      "Acompanhe lançamentos de guias exclusivos, abertura de agenda, bastidores científicos e atualizações preparadas especialmente para sua jornada nutricional.",
    animationStyle: "editorial_carousel",
    speed: "medium",
    showTickerMarquee: false,
    autoIncludeMaterials: true,
  },
  items: [
    {
      id: "news-agenda-aberta",
      title: "Agenda aberta para acompanhamentos LC30 e LC60",
      subtitle:
        "Novos horários disponíveis para consulta clínica por videochamada com avaliação metabólica completa.",
      body: "Abrimos a nova janela de atendimento online com acompanhamento individualizado via Google Meet, liberação do plano em até 48h no aplicativo DietSystem e suporte direto pelo WhatsApp.",
      bullets: [
        "Consulta aprofundada de 50 a 60 minutos ao vivo",
        "Avaliação corporal com protocolos oficiais US Navy + Deurenberg",
        "Suporte próximo no WhatsApp por 30 ou 60 dias",
      ],
      category: "agenda",
      badgeText: "Agenda Aberta",
      theme: "wine",
      effect: "aurora",
      coverImageUrl: "/images/studio/hero-leticia.webp",
      ctaLabel: "Garantir minha vaga",
      ctaHref: "/inscricao?plano=lc30",
      pinned: true,
      isPublished: true,
      publishedAt: new Date().toISOString().slice(0, 10),
      translations: {
        "en-US": {
          badgeText: "Open Schedule",
          title: "New spots open for LC30 & LC60 nutrition programs",
          subtitle:
            "Fresh live video consultation slots with complete metabolic and clinical assessment.",
          body: "We have opened new online consultation windows via Google Meet, with individualized nutrition plans delivered within 48h in the DietSystem app and direct WhatsApp support.",
          bullets: [
            "50–60 min live clinical consultation via video call",
            "Body composition tracking using US Navy & Deurenberg protocols",
            "Direct WhatsApp guidance for 30 or 60 days",
          ],
          ctaLabel: "Reserve my spot",
        },
        "es-ES": {
          badgeText: "Agenda Abierta",
          title: "Agenda abierta para seguimientos LC30 y LC60",
          subtitle:
            "Nuevos horarios disponibles para consulta clínica por videollamada con evaluación metabólica completa.",
          body: "Abrimos nueva ventana de atención online por Google Meet, entrega del plan en hasta 48h en la app DietSystem y soporte directo por WhatsApp.",
          bullets: [
            "Consulta clínica en vivo de 50 a 60 minutos",
            "Evaluación corporal con protocolos oficiales US Navy y Deurenberg",
            "Soporte cercano por WhatsApp durante 30 o 60 días",
          ],
          ctaLabel: "Reservar mi plaza",
        },
      },
    },
    {
      id: "news-avaliacao-atualizada",
      title: "Novo relatório clínico com cálculo US Navy & Deurenberg",
      subtitle:
        "Avaliação física online ainda mais precisa na Área do Paciente, com guia oficial de fita métrica.",
      body: "Atualizamos o questionário clínico do portal com duas fórmulas validadas pela literatura científica (US Navy por circunferências e Deurenberg por IMC/idade/sexo), além de PDF ilustrado com gráficos e pasta completa em .ZIP.",
      bullets: [
        "Guia passo a passo de medição por sexo biológico",
        "Estimativa de TMB, GET/TDEE, metas de macros e hidratação",
        "Exportação automática em PDF editorial com logo LC",
      ],
      category: "ciencia",
      badgeText: "Ciência & Bioquímica",
      theme: "champagne",
      effect: "glass3d",
      coverImageUrl: "/images/studio/sobre-leticia.webp",
      ctaLabel: "Conhecer a Área do Paciente",
      ctaHref: "/paciente",
      pinned: false,
      isPublished: true,
      publishedAt: new Date().toISOString().slice(0, 10),
      translations: {
        "en-US": {
          badgeText: "Science & Biochemistry",
          title: "Updated clinical report with US Navy & Deurenberg formulas",
          subtitle:
            "More accurate online body assessment inside your private portal, with a tape-measurement guide.",
          body: "Our clinical intake questionnaire now computes both US Navy circumference body fat and Deurenberg estimates side-by-side, plus an illustrated PDF report and complete .ZIP dossier.",
          bullets: [
            "Step-by-step measuring guide tailored by biological sex",
            "BMR, TDEE, daily macro and hydration targets",
            "Automatic branded PDF export with charts",
          ],
          ctaLabel: "Explore Login Portal",
        },
        "es-ES": {
          badgeText: "Ciencia y Bioquímica",
          title: "Nuevo informe clínico con fórmulas US Navy y Deurenberg",
          subtitle:
            "Evaluación física online más precisa con guía oficial de cinta métrica.",
          body: "Actualizamos el cuestionario clínico con ambas fórmulas validadas en la literatura científica (US Navy por circunferencias y Deurenberg por IMC/edad/sexo), además de PDF ilustrado y carpeta .ZIP.",
          bullets: [
            "Guía paso a paso de medición según sexo biológico",
            "Cálculo de TMB, GET/TDEE, macros e hidratación",
            "Exportación automática en PDF editorial con gráficos",
          ],
          ctaLabel: "Acceder al Portal",
        },
      },
    },
    {
      id: "news-materiais-loja",
      title: "Biblioteca de Materiais & Guias Exclusivos atualizada",
      subtitle:
        "Baixe guias gratuitos em PDF ou adquira e-books e protocolos práticos criados pela Dra. Letícia.",
      body: "Nossa biblioteca reúne checklists de compras inteligentes, organização semanal sem depender de marmitas congeladas e novos materiais exclusivos disponíveis diretamente na plataforma.",
      bullets: [
        "Guias gratuitos com download imediato em PDF",
        "Novos e-books e protocolos práticos com compra via Pix ou Cartão",
        "Conteúdos escritos com base em bioquímica e rotina real",
      ],
      category: "material",
      badgeText: "Material Novo",
      theme: "emerald",
      // Azul pedido pela Dra. Letícia; texto vinho para manter a leitura confortável.
      customColors: { background: "#96a9d1", text: "#5a051d", button: "#5a051d" },
      effect: "ribbon",
      coverImageUrl: "/images/studio/materiais-tablet.webp",
      ctaLabel: "Explorar biblioteca",
      ctaHref: "/materiais",
      pinned: false,
      isPublished: true,
      publishedAt: new Date().toISOString().slice(0, 10),
      translations: {
        "en-US": {
          badgeText: "New Resource",
          title: "Updated Library of Guides & Exclusive E-books",
          subtitle:
            "Download free PDF checklists or unlock practical protocols authored by Dr. Letícia.",
          body: "Explore smart grocery checklists, practical weekly meal prep guides without relying solely on meal boxes, and exclusive resources right inside the platform.",
          bullets: [
            "Instant free PDF downloads",
            "Exclusive practical e-books & clinical protocols",
            "Evidence-based strategies for real-life routines",
          ],
          ctaLabel: "Browse resources",
        },
        "es-ES": {
          badgeText: "Material Nuevo",
          title: "Biblioteca de Guías y E-books Exclusivos actualizada",
          subtitle:
            "Descarga guías gratuitas en PDF o adquiere protocolos prácticos creados por la Dra. Letícia.",
          body: "Nuestra biblioteca reúne listas de compra inteligente, organización semanal práctica y nuevos materiales exclusivos disponibles directamente en la plataforma.",
          bullets: [
            "Guías gratuitas con descarga inmediata en PDF",
            "Nuevos e-books y protocolos prácticos",
            "Contenidos basados en bioquímica y rutina real",
          ],
          ctaLabel: "Explorar biblioteca",
        },
      },
    },
    {
      id: "news-cupons-parceria",
      title: "Benefício especial para parceiros: 10% OFF nos planos",
      subtitle:
        "Use seu cupom de parceria no momento da inscrição e comece seu plano alimentar hoje mesmo.",
      body: "Pacientes vindos de parceiros credenciados têm 10% de desconto imediato no Start Nutri, LC30 ou LC60 diretamente no checkout seguro via Pix ou cartão.",
      bullets: [
        "Desconto aplicado na hora no resumo da inscrição",
        "Válido para pagamento via Pix ou Cartão de Crédito",
        "Acesso imediato ao questionário após confirmação",
      ],
      category: "promocao",
      badgeText: "Condição Especial",
      theme: "obsidian",
      effect: "pulse",
      coverImageUrl: "",
      ctaLabel: "Ver planos e valores",
      ctaHref: "/inscricao",
      pinned: false,
      isPublished: true,
      publishedAt: new Date().toISOString().slice(0, 10),
      translations: {
        "en-US": {
          badgeText: "Partner Benefit",
          title: "Special partner benefit: 10% OFF nutrition plans",
          subtitle:
            "Apply your partner promo code at checkout and start your individualized plan today.",
          body: "Patients referred by accredited partners receive an instant 10% discount on Start Nutri, LC30, or LC60 during secure checkout.",
          bullets: [
            "Instant discount applied in your order summary",
            "Valid for Pix or Credit Card checkout",
            "Immediate access to your clinical intake after confirmation",
          ],
          ctaLabel: "View plans & pricing",
        },
        "es-ES": {
          badgeText: "Condición Especial",
          title: "Beneficio especial para socios: 10% DTO en planes",
          subtitle:
            "Aplica tu cupón de convenio al inscribirte y comienza hoy mismo tu plan nutricional.",
          body: "Los pacientes de socios acreditados disfrutan de un 10% de descuento inmediato en Start Nutri, LC30 o LC60 en el pago seguro.",
          bullets: [
            "Descuento aplicado al instante en el resumen",
            "Válido para pago con Pix o Tarjeta",
            "Acceso inmediato al cuestionario tras la confirmación",
          ],
          ctaLabel: "Ver planes y tarifas",
        },
      },
    },
  ],
};

// ============================================================================
// 2. MATERIAIS ESTILIZADOS, RECURSIVOS & VENDÁVEIS NA PLATAFORMA
// ============================================================================
export type MaterialBlockKind =
  | "paragraph"
  | "bullets"
  | "checklist"
  | "tip_box"
  | "warning_box"
  | "table_pairs";

export interface MaterialContentBlock {
  id: string;
  kind: MaterialBlockKind;
  heading?: string;
  text?: string;
  items?: string[];
  /** Para blocos recursivos / sub-blocos aninhados */
  children?: MaterialContentBlock[];
}

export interface MaterialSectionBlock {
  id: string;
  title: string;
  subtitle?: string;
  blocks: MaterialContentBlock[];
}

export type MaterialPricingMode = "free" | "exclusive_plans" | "paid_store";

export type RichMaterialIcon =
  | "sparkles"
  | "book"
  | "shopping"
  | "utensils"
  | "flame"
  | "heart"
  | "clipboard"
  | "award"
  | "droplets"
  | "plane";

export interface RichCustomMaterial {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  badgeText: string;
  formatBadge: string;
  pagesLabel: string;
  readTimeMinutes: number;
  theme: StudioThemeId;
  customColors?: StudioCustomColors;
  icon: RichMaterialIcon;
  coverImageUrl?: string;
  pricingMode: MaterialPricingMode;
  priceCents: number;
  promoPriceCents?: number | null;
  allowedPlans: Array<"start-nutri" | "lc30" | "lc60">;
  highlights: string[];
  sections: MaterialSectionBlock[];
  externalUrl?: string;
  /** PDF pronto enviado pela Dra. Letícia (armazenado no Storage privado ou dataUrl em demo) */
  pdfStoragePath?: string;
  pdfFileName?: string;
  pdfDemoDataUrl?: string;
  /** Marca se veio de um dos 6 guias padrão da plataforma (permite editar/ocultar sem duplicar) */
  sourceDefaultSlug?: string;
  ctaLabel?: string;
  featured: boolean;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomMaterialsStudioPayload {
  items: RichCustomMaterial[];
  /** Slugs dos 6 guias padrão que a Dra. Letícia optou por excluir/ocultar */
  hiddenDefaultSlugs?: string[];
}

// ============================================================================
// 3. CUSTOMIZAÇÃO COMPLETA DA AGENDA
// ============================================================================
export interface BlockedDateItem {
  id: string;
  date: string; // YYYY-MM-DD
  reason: string;
}

export interface ManualAgendaEntry {
  id: string;
  patientName: string;
  patientEmail: string;
  patientWhatsapp?: string;
  planName: string;
  consultationNumber: number;
  scheduledAt: string;
  durationMin: number;
  meetingUrl: string;
  notes?: string;
  status: "scheduled" | "completed" | "rescheduled" | "cancelled";
}

export interface AgendaConfigState {
  calLc30Url: string;
  calLc60Url: string;
  meetingFallbackUrl: string;
  workingDays: number[]; // 0=Dom .. 6=Sáb
  startTime: string; // "08:00"
  endTime: string; // "18:00"
  lunchStart: string; // "12:00"
  lunchEnd: string; // "13:30"
  defaultDurationMin: number; // 50 ou 60
  bufferMin: number; // 10 ou 15
  minNoticeHours: number; // 24
  maxReschedules: number; // 2
  preConsultationNote: string;
  blockedDates: BlockedDateItem[];
  appointments: ManualAgendaEntry[];
}

export const DEFAULT_AGENDA_CONFIG: AgendaConfigState = {
  calLc30Url: "",
  calLc60Url: "",
  meetingFallbackUrl: "https://meet.google.com/",
  workingDays: [1, 2, 3, 4, 5],
  startTime: "08:30",
  endTime: "18:30",
  lunchStart: "12:00",
  lunchEnd: "13:30",
  defaultDurationMin: 60,
  bufferMin: 15,
  minNoticeHours: 24,
  maxReschedules: 2,
  preConsultationNote:
    "Preencha o questionário clínico e envie suas fotos/medidas com pelo menos 24h de antecedência para aproveitarmos 100% da nossa videochamada.",
  blockedDates: [],
  appointments: [],
};

// ============================================================================
// 4. CONTA, MARCA, CANAIS & AVISO GLOBAL DA DRA. LETÍCIA
// ============================================================================
export interface BrandProfileConfig {
  displayName: string;
  professionalTitle: string;
  crn: string;
  pdfSignature: string;
  miniBio: string;
  avatarUrl: string;
  whatsappNumber: string;
  instagramHandle: string;
  publicEmail: string;
  linkedinUrl: string;
  orcidUrl: string;
  lattesUrl: string;
  dietsystemUrl: string;
  notifications: {
    onNewPayment: boolean;
    onNewAnamnesis: boolean;
    onNewLead: boolean;
    onNewDietComment: boolean;
  };
}

export interface TopAnnouncementConfig {
  enabled: boolean;
  text: string;
  ctaLabel: string;
  ctaHref: string;
  tone: "wine" | "champagne" | "emerald";
  customColors?: StudioCustomColors;
}

export const DEFAULT_BRAND_PROFILE: BrandProfileConfig = {
  displayName: "Dra. Cynthia Letícia Serra Cabeça",
  professionalTitle: "Nutricionista Clínica · Mestre e Doutora em Bioquímica (UEM)",
  crn: "CRN-7 20308",
  pdfSignature:
    "Dra. Letícia Cabeça · Nutricionista Clínica CRN-7 20308 · Doutora em Bioquímica",
  miniBio:
    "Nutrição clínica baseada em evidências científicas, escuta individualizada e planos adaptados à sua rotina real.",
  avatarUrl: "/images/studio/hero-leticia.webp",
  whatsappNumber: "559181124178",
  instagramHandle: "@leticiacabecaa",
  publicEmail: "draleticiacabeca@gmail.com",
  linkedinUrl: "https://www.linkedin.com/in/leticia-cabeca/",
  orcidUrl: "https://orcid.org/0000-0002-9303-8643",
  lattesUrl: "http://lattes.cnpq.br/6167587016731433",
  dietsystemUrl: "https://dietsystem.com.br",
  notifications: {
    onNewPayment: true,
    onNewAnamnesis: true,
    onNewLead: true,
    onNewDietComment: true,
  },
};

export const DEFAULT_ANNOUNCEMENT: TopAnnouncementConfig = {
  enabled: false,
  text: "Agenda aberta para novos acompanhamentos LC30 e LC60 — vagas limitadas neste mês.",
  ctaLabel: "Garantir vaga",
  ctaHref: "/inscricao",
  tone: "wine",
};

// ============================================================================
// PERSISTÊNCIA HÍBRIDA (Supabase /api/settings + localStorage + BroadcastChannel)
// ============================================================================
export const STUDIO_SYNC_CHANNEL = "dra-leticia-studio-sync-v1";

export type StudioSettingKey =
  | "news_feed"
  | "custom_materials_studio"
  | "scheduling"
  | "profile_brand"
  | "announcement";

const LS_PREFIX = "dra-leticia-studio-";

export function broadcastStudioUpdate(key: StudioSettingKey) {
  if (typeof window === "undefined") return;
  try {
    const ch = new BroadcastChannel(STUDIO_SYNC_CHANNEL);
    ch.postMessage({ key, at: Date.now() });
    ch.close();
  } catch {
    // noop
  }
}

export function loadLocalSetting<T>(key: StudioSettingKey, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(`${LS_PREFIX}${key}`);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveLocalSetting<T>(
  key: StudioSettingKey,
  value: T,
  broadcast = true
) {
  if (typeof window === "undefined") return;
  try {
    // No site real, a agenda (com nome/e-mail/WhatsApp de pacientes) não fica
    // gravada no navegador: só o Supabase guarda esses dados.
    if (key === "scheduling" && isSupabaseConfigured()) {
      window.localStorage.removeItem(`${LS_PREFIX}${key}`);
      if (broadcast) broadcastStudioUpdate(key);
      return;
    }
    window.localStorage.setItem(`${LS_PREFIX}${key}`, JSON.stringify(value));
    if (broadcast) {
      broadcastStudioUpdate(key);
    }
  } catch {
    // noop
  }
}

export async function fetchStudioSetting<T>(
  key: StudioSettingKey,
  fallback: T
): Promise<T> {
  const localVal = loadLocalSetting<T>(key, fallback);
  try {
    const res = await fetch(`/api/settings?key=${encodeURIComponent(key)}`, {
      cache: "no-store",
    });
    if (!res.ok) return localVal;
    const data = (await res.json()) as { ok?: boolean; value?: T | null };
    if (data.ok && data.value != null) {
      // Atualiza cache local silenciosamente sem disparar BroadcastChannel (evita loop)
      saveLocalSetting(key, data.value, false);
      return data.value;
    }
  } catch {
    // fallback local
  }
  return localVal;
}

export async function saveStudioSetting<T>(
  key: StudioSettingKey,
  value: T
): Promise<{ ok: boolean; mode: "live" | "preview" }> {
  saveLocalSetting(key, value);
  try {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value }),
    });
    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean; mode?: "live" | "preview" };
      return { ok: Boolean(data.ok), mode: data.mode ?? "live" };
    }
  } catch {
    // fallback local
  }
  // No site real, falha ao salvar no servidor é erro (não "salvo só no navegador").
  if (isSupabaseConfigured()) return { ok: false, mode: "live" };
  return { ok: true, mode: "preview" };
}
