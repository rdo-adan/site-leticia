"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Droplets,
  FileText,
  Lock,
  Plane,
  Ruler,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  X,
} from "lucide-react";
import {
  PillCta,
  SectionEyebrow,
} from "@/components/ui/EditorialElements";
import { PurchasedMaterial } from "@/components/materials/PurchasedMaterial";
import { RichMaterialsShowcase } from "@/components/sections/RichMaterialsShowcase";
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
} from "@/components/ui/MotionPrimitives";
import { useLanguage, type Locale } from "@/lib/i18n/context";
import { getDictionary } from "@/lib/i18n/translations";

import {
  DEFAULT_MATERIALS,
  type MaterialIconKey,
  type MaterialItem,
} from "@/lib/materials-data";
import {
  loadDemoCustomMaterials,
  PORTAL_SYNC_CHANNEL,
  type AdminCustomMaterial,
} from "@/lib/portal-store";
import {
  fetchStudioSetting,
  STUDIO_SYNC_CHANNEL,
  type CustomMaterialsStudioPayload,
} from "@/lib/studio-store";
import { assetPath, cn } from "@/lib/utils";

type FilterMode = "all" | "free" | "exclusive";

const ICON_MAP: Record<MaterialIconKey, typeof ShoppingCart> = {
  shopping: ShoppingCart,
  clock: CalendarClock,
  droplets: Droplets,
  ruler: Ruler,
  swap: ArrowLeftRight,
  plane: Plane,
};

const UI_COPY: Record<
  Locale,
  {
    libraryEyebrow: string;
    libraryTitle: string;
    filterAll: string;
    filterFree: string;
    filterExclusive: string;
    minRead: (n: number) => string;
    whatsInside: string;
    unlockBtn: string;
    unlockedBtn: string;
    patientLink: string;
    plansHint: string;
    modalEyebrow: string;
    modalLeadIntro: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    whatsappLabel: string;
    whatsappPlaceholder: string;
    lgpdLabel: string;
    submitBtn: string;
    submittingBtn: string;
    errorInvalid: string;
    errorServer: string;
    unlockedBadge: string;
    downloadPdfBtn: string;
    generatingPdfBtn: string;
    closeBtn: string;
    guideFooter: string;
  }
> = {
  "pt-BR": {
    libraryEyebrow: "Biblioteca disponível",
    libraryTitle: "Guias gratuitos em PDF e conteúdos exclusivos",
    filterAll: "Todos",
    filterFree: "Gratuitos (PDF)",
    filterExclusive: "Exclusivos para pacientes",
    minRead: (n) => `${n} min`,
    whatsInside: "O que você encontra neste material:",
    unlockBtn: "Baixar PDF gratuito",
    unlockedBtn: "Abrir / Baixar PDF",
    patientLink: "Disponível na Área do Paciente",
    plansHint: "Incluso nos planos:",
    modalEyebrow: "Download gratuito em PDF",
    modalLeadIntro:
      "Informe seu nome e e-mail para liberar a visualização completa e o download imediato do arquivo .PDF.",
    nameLabel: "Nome completo *",
    namePlaceholder: "Seu nome",
    emailLabel: "E-mail *",
    emailPlaceholder: "voce@email.com",
    whatsappLabel: "WhatsApp (opcional)",
    whatsappPlaceholder: "(91) 99999-9999",
    lgpdLabel:
      "Autorizo o envio deste material e contato informativo conforme a LGPD.",
    submitBtn: "Liberar PDF agora",
    submittingBtn: "Liberando...",
    errorInvalid:
      "Preencha nome, e-mail válido e aceite o termo de privacidade (LGPD).",
    errorServer: "Não conseguimos liberar agora. Confira a conexão e tente de novo.",
    unlockedBadge: "PDF liberado com sucesso",
    downloadPdfBtn: "Baixar arquivo PDF completo (.pdf)",
    generatingPdfBtn: "Gerando PDF...",
    closeBtn: "Fechar",
    guideFooter:
      "Material educativo da Dra. Letícia Cabeça · CRN-7 20308 · Não substitui consulta individualizada.",
  },
  "en-US": {
    libraryEyebrow: "Resource catalog",
    libraryTitle: "Free PDF guides & patient-only resources",
    filterAll: "All",
    filterFree: "Free (PDF)",
    filterExclusive: "Patients only",
    minRead: (n) => `${n} min`,
    whatsInside: "What’s inside this guide:",
    unlockBtn: "Download free PDF",
    unlockedBtn: "Open / Download PDF",
    patientLink: "Available in Patient Portal",
    plansHint: "Included in:",
    modalEyebrow: "Instant free PDF download",
    modalLeadIntro:
      "Enter your name and email to unlock the full guide and download the formatted .PDF file right away.",
    nameLabel: "Full name *",
    namePlaceholder: "Your name",
    emailLabel: "Email *",
    emailPlaceholder: "you@email.com",
    whatsappLabel: "WhatsApp (optional)",
    whatsappPlaceholder: "+1 / +55 ...",
    lgpdLabel:
      "I consent to receiving this guide and informative updates under LGPD privacy rules.",
    submitBtn: "Unlock PDF now",
    submittingBtn: "Unlocking...",
    errorInvalid:
      "Please enter your name, a valid email, and accept the privacy consent.",
    errorServer: "We couldn't unlock it right now. Check your connection and try again.",
    unlockedBadge: "PDF unlocked",
    downloadPdfBtn: "Download full PDF file (.pdf)",
    generatingPdfBtn: "Generating PDF...",
    closeBtn: "Close",
    guideFooter:
      "Educational guide by Dr. Letícia Cabeça · CRN-7 20308 · Not a substitute for individualized care.",
  },
  "es-ES": {
    libraryEyebrow: "Catálogo de recursos",
    libraryTitle: "Guías gratuitas en PDF y materiales exclusivos",
    filterAll: "Todos",
    filterFree: "Gratuitos (PDF)",
    filterExclusive: "Exclusivo pacientes",
    minRead: (n) => `${n} min`,
    whatsInside: "Qué incluye este material:",
    unlockBtn: "Descargar PDF gratuito",
    unlockedBtn: "Abrir / Descargar PDF",
    patientLink: "Disponible en el Área de Paciente",
    plansHint: "Incluido en:",
    modalEyebrow: "Descarga gratuita en PDF",
    modalLeadIntro:
      "Introduce tu nombre y correo para desbloquear la lectura completa y descargar el archivo .PDF al instante.",
    nameLabel: "Nombre completo *",
    namePlaceholder: "Tu nombre",
    emailLabel: "Correo electrónico *",
    emailPlaceholder: "tu@correo.com",
    whatsappLabel: "WhatsApp (opcional)",
    whatsappPlaceholder: "+34 / +55 ...",
    lgpdLabel:
      "Autorizo el envío de este material e información nutricional conforme a la LGPD.",
    submitBtn: "Desbloquear PDF ahora",
    submittingBtn: "Desbloqueando...",
    errorInvalid:
      "Introduce tu nombre, un correo válido y acepta el consentimiento de privacidad.",
    errorServer: "No pudimos desbloquearlo ahora. Revisa tu conexión e inténtalo de nuevo.",
    unlockedBadge: "PDF desbloqueado",
    downloadPdfBtn: "Descargar archivo PDF completo (.pdf)",
    generatingPdfBtn: "Generando PDF...",
    closeBtn: "Cerrar",
    guideFooter:
      "Material educativo de la Dra. Letícia Cabeça · CRN-7 20308 · No sustituye consulta individual.",
  },
};

const PLAN_LABELS: Record<"start-nutri" | "lc30" | "lc60", string> = {
  "start-nutri": "Start Nutri",
  lc30: "LC30",
  lc60: "LC60",
};

const UNLOCKED_KEY = "dra-leticia-unlocked-materials";

function mapCustomMaterial(c: AdminCustomMaterial): MaterialItem {
  const guideBlock = {
    subtitle: c.description,
    sections: [
      {
        heading: "Orientações Práticas da Dra. Letícia Cabeça",
        intro: c.description,
        bullets: c.highlights,
      },
    ],
    table: {
      title: "Resumo Rápido para Consulta",
      headers: ["Item", "Orientação"],
      rows: c.highlights.map((h, i) => [`Passo ${i + 1}`, h]),
    },
    calloutTitle: "Nota Clínica · CRN-7 20308",
    calloutBody:
      "Este material complementar foi publicado diretamente pela Dra. Letícia Cabeça no Consultório Digital.",
  };

  return {
    id: c.id,
    slug: c.slug,
    icon: "shopping",
    isFree: c.isFree,
    allowedPlans: c.allowedPlans,
    readTimeMinutes: 5,
    pagesLabel: {
      "pt-BR": "PDF · Guia da Dra. Letícia",
      "en-US": "PDF · Dr. Letícia Guide",
      "es-ES": "PDF · Guía Dra. Letícia",
    },
    formatBadge: {
      "pt-BR": "Novo · PDF",
      "en-US": "New · PDF",
      "es-ES": "Nuevo · PDF",
    },
    category: {
      "pt-BR": c.category,
      "en-US": c.category,
      "es-ES": c.category,
    },
    title: {
      "pt-BR": c.title,
      "en-US": c.title,
      "es-ES": c.title,
    },
    description: {
      "pt-BR": c.description,
      "en-US": c.description,
      "es-ES": c.description,
    },
    includedTopics: {
      "pt-BR": c.highlights,
      "en-US": c.highlights,
      "es-ES": c.highlights,
    },
    richGuide: {
      "pt-BR": guideBlock,
      "en-US": guideBlock,
      "es-ES": guideBlock,
    },
  };
}

export function MateriaisContent() {
  const { locale } = useLanguage();
  const t = getDictionary(locale).materials;
  const ui = UI_COPY[locale];

  const [filter, setFilter] = useState<FilterMode>("all");
  const [customItems, setCustomItems] = useState<MaterialItem[]>([]);
  const [suppressedDefaultSlugs, setSuppressedDefaultSlugs] = useState<string[]>([]);
  const [activeMaterial, setActiveMaterial] = useState<MaterialItem | null>(
    null
  );
  const [unlockedSlugs, setUnlockedSlugs] = useState<string[]>([]);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  // LGPD: o consentimento precisa ser marcado pela pessoa (caixa pré-marcada não vale).
  const [lgpdConsent, setLgpdConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const loadCustom = () => {
      const published = loadDemoCustomMaterials()
        .filter((m) => m.isPublished)
        .map(mapCustomMaterial);
      setCustomItems(published);

      fetchStudioSetting<CustomMaterialsStudioPayload>(
        "custom_materials_studio",
        { items: [], hiddenDefaultSlugs: [] }
      ).then((studio) => {
        const overriddenSlugs = (studio?.items ?? [])
          .map((m) => m.sourceDefaultSlug || m.slug)
          .filter(Boolean);
        const hidden = studio?.hiddenDefaultSlugs ?? [];
        setSuppressedDefaultSlugs([...new Set([...overriddenSlugs, ...hidden])]);
      });
    };
    loadCustom();

    try {
      const saved = window.localStorage.getItem(UNLOCKED_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setUnlockedSlugs(parsed);
      }
    } catch {
      // noop
    }

    let channel: BroadcastChannel | null = null;
    let studioCh: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(PORTAL_SYNC_CHANNEL);
      channel.onmessage = (ev) => {
        if (ev.data?.topic === "materials") loadCustom();
      };
      studioCh = new BroadcastChannel(STUDIO_SYNC_CHANNEL);
      studioCh.onmessage = (ev) => {
        if (ev.data?.key === "custom_materials_studio") loadCustom();
      };
    } catch {
      // noop
    }
    window.addEventListener("storage", loadCustom);
    return () => {
      channel?.close();
      studioCh?.close();
      window.removeEventListener("storage", loadCustom);
    };
  }, []);

  // Fecha o modal com a tecla Esc e trava a rolagem da página por trás dele.
  useEffect(() => {
    if (!activeMaterial) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveMaterial(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [activeMaterial]);

  const visibleDefaults = DEFAULT_MATERIALS.filter(
    (m) => !suppressedDefaultSlugs.includes(m.slug)
  );
  const allMaterials = [...customItems, ...visibleDefaults];
  const filteredMaterials = allMaterials.filter((item) => {
    if (filter === "free") return item.isFree;
    if (filter === "exclusive") return !item.isFree;
    return true;
  });

  const isUnlocked = (slug: string) => unlockedSlugs.includes(slug);

  const openModal = (item: MaterialItem) => {
    setErrorMsg(null);
    setActiveMaterial(item);
  };

  const handleDownloadPdf = async (item: MaterialItem) => {
    setGeneratingPdf(true);
    try {
      const { downloadMaterialPdf } = await import("@/lib/material-pdf");
      await downloadMaterialPdf(item, locale);
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMaterial) return;
    if (!lgpdConsent) {
      setErrorMsg(ui.errorInvalid);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    // Supabase + zod só são baixados quando a pessoa envia o formulário.
    const { submitLead } = await import("@/lib/leads-service");
    const res = await submitLead({
      fullName,
      email,
      whatsapp,
      source: "material",
      materialSlug: activeMaterial.slug,
      lgpdConsent: true,
    });

    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error === "server_error" ? ui.errorServer : ui.errorInvalid);
      return;
    }

    const nextUnlocked = Array.from(
      new Set([...unlockedSlugs, activeMaterial.slug])
    );
    setUnlockedSlugs(nextUnlocked);
    try {
      window.localStorage.setItem(UNLOCKED_KEY, JSON.stringify(nextUnlocked));
    } catch {
      // noop
    }
  };

  const activeGuide = activeMaterial?.richGuide?.[locale];

  return (
    <>
      <section className="bg-cream-editorial py-12 sm:py-18">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold tracking-[0.12em] text-wine-900 uppercase hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.backHome}
          </Link>

          <FadeIn
            immediate
            className="mt-8 grid items-center gap-10 lg:grid-cols-12 lg:gap-12"
          >
            <div className="lg:col-span-6">
              <SectionEyebrow label={t.eyebrow} />
              <h1 className="mt-5 font-display text-4xl font-medium leading-[1.08] text-wine-900 sm:text-5xl">
                {t.title}
              </h1>
              <p className="mt-5 text-sm leading-relaxed text-ink-700 sm:text-[15px]">
                {t.body}
              </p>
              <div className="mt-8">
                <PillCta href="/#planos" variant="wine">
                  {t.ctaPlans}
                </PillCta>
              </div>
            </div>

            <div className="mx-auto w-full max-w-md lg:col-span-6 lg:ml-auto lg:mr-0">
              <div className="relative overflow-hidden rounded-[28px] border-4 border-cream-50 shadow-[var(--shadow-portrait)]">
                <div className="relative aspect-[4/4.8] w-full overflow-hidden">
                  <Image
                    src={assetPath("/images/studio/materiais-tablet.webp")}
                    alt="Dra. Letícia Cabeça"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 460px"
                    className="object-cover object-[center_12%] transition-transform duration-700 hover:scale-[1.03]"
                  />
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Lançamentos, E-books & Loja Avulsa da Dra. Letícia */}
      <div className="bg-cream-50/60 pt-14">
        <PurchasedMaterial />
        <RichMaterialsShowcase />
      </div>

      {/* Catálogo com identidade própria por material */}
      <section className="bg-pearl py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div>
              <SectionEyebrow label={ui.libraryEyebrow} />
              <h2 className="mt-4 font-display text-4xl font-medium text-wine-900 sm:text-5xl">
                {ui.libraryTitle}
              </h2>
            </div>

            <div
              role="tablist"
              aria-label={ui.libraryEyebrow}
              className="inline-flex flex-wrap gap-1.5 rounded-full bg-cream-100 p-1.5"
            >
              {(
                [
                  { id: "all", label: ui.filterAll },
                  { id: "free", label: ui.filterFree },
                  { id: "exclusive", label: ui.filterExclusive },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    "rounded-full px-4 py-2 font-sans text-[11px] font-semibold tracking-[0.1em] uppercase transition",
                    filter === tab.id
                      ? "bg-wine-900 text-cream-50 shadow-xs"
                      : "text-ink-700 hover:text-wine-900"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <StaggerContainer className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredMaterials.map((item) => {
              const unlocked = isUnlocked(item.slug);
              const Icon = ICON_MAP[item.icon];
              return (
                <StaggerItem key={item.slug}>
                  <article
                    className={cn(
                      "flex h-full flex-col justify-between rounded-[26px] p-7 transition duration-300 hover:-translate-y-1",
                      item.isFree
                        ? "border border-cream-300/80 bg-cream-50/90 text-ink-900 shadow-soft"
                        : "card-wine-sheen text-cream-50 shadow-card"
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <span
                          className={cn(
                            "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
                            item.isFree
                              ? "bg-wine-900 text-cream-50"
                              : "bg-cream-200 text-wine-900"
                          )}
                        >
                          <Icon className="h-5 w-5" strokeWidth={1.7} />
                        </span>

                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-sans text-[10px] font-semibold tracking-[0.12em] uppercase",
                              item.isFree
                                ? "bg-white text-wine-900"
                                : "border border-cream-200/25 bg-white/10 text-cream-100"
                            )}
                          >
                            {item.isFree ? (
                              <FileText className="h-3 w-3" />
                            ) : (
                              <Lock className="h-3 w-3" />
                            )}
                            {item.formatBadge[locale]}
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 font-sans text-[10.5px]",
                              item.isFree
                                ? "text-ink-500"
                                : "text-cream-200/75"
                            )}
                          >
                            <Clock className="h-3 w-3" />
                            {ui.minRead(item.readTimeMinutes)} ·{" "}
                            {item.pagesLabel[locale]}
                          </span>
                        </div>
                      </div>

                      <p
                        className={cn(
                          "mt-5 font-sans text-[10px] font-semibold tracking-[0.16em] uppercase",
                          item.isFree ? "text-wine-700" : "text-cream-300"
                        )}
                      >
                        {item.category[locale]}
                      </p>

                      <h3
                        className={cn(
                          "mt-1.5 font-display text-2xl font-medium leading-snug",
                          item.isFree ? "text-wine-900" : "text-cream-50"
                        )}
                      >
                        {item.title[locale]}
                      </h3>

                      <p
                        className={cn(
                          "mt-2.5 text-xs leading-relaxed sm:text-[13px]",
                          item.isFree ? "text-ink-700" : "text-cream-200/85"
                        )}
                      >
                        {item.description[locale]}
                      </p>

                      {/* Prévia do que contém este material específico */}
                      <div
                        className={cn(
                          "mt-4 border-t pt-4",
                          item.isFree
                            ? "border-wine-900/10"
                            : "border-cream-200/15"
                        )}
                      >
                        <p
                          className={cn(
                            "font-sans text-[10px] font-semibold tracking-[0.12em] uppercase",
                            item.isFree ? "text-ink-500" : "text-cream-300/90"
                          )}
                        >
                          {ui.whatsInside}
                        </p>
                        <ul className="mt-2.5 space-y-1.5">
                          {item.includedTopics[locale].map((topic) => (
                            <li
                              key={topic}
                              className={cn(
                                "flex items-start gap-2 text-xs leading-snug",
                                item.isFree
                                  ? "text-ink-700"
                                  : "text-cream-100/90"
                              )}
                            >
                              <Check
                                className={cn(
                                  "mt-0.5 h-3.5 w-3.5 shrink-0",
                                  item.isFree
                                    ? "text-wine-900"
                                    : "text-cream-200"
                                )}
                              />
                              <span>{topic}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="mt-7">
                      {item.isFree ? (
                        <button
                          type="button"
                          onClick={() => openModal(item)}
                          className="group inline-flex w-full items-center justify-between gap-3 rounded-full bg-wine-900 py-2.5 pl-5 pr-2.5 font-sans text-[11px] font-semibold tracking-[0.12em] text-cream-50 uppercase shadow-soft transition hover:bg-wine-800"
                        >
                          <span>
                            {unlocked ? ui.unlockedBtn : ui.unlockBtn}
                          </span>
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cream-50 text-wine-900">
                            {unlocked ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                          </span>
                        </button>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-sans text-[10px] text-cream-200/75">
                              {ui.plansHint}
                            </span>
                            {item.allowedPlans.map((slug) => (
                              <span
                                key={slug}
                                className="rounded-full border border-cream-200/20 bg-white/10 px-2.5 py-0.5 font-sans text-[10px] font-semibold text-cream-100"
                              >
                                {PLAN_LABELS[slug]}
                              </span>
                            ))}
                          </div>
                          <Link
                            href="/paciente#materiais"
                            className="inline-flex w-full items-center justify-between rounded-full bg-cream-200 py-2.5 pl-5 pr-2.5 font-sans text-[11px] font-semibold tracking-[0.1em] text-wine-900 uppercase transition-colors hover:bg-cream-50"
                          >
                            <span>{ui.patientLink}</span>
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-wine-900 text-cream-50">
                              <ArrowRight className="h-3.5 w-3.5" />
                            </span>
                          </Link>
                        </div>
                      )}
                    </div>
                  </article>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* Modal de Captura & Download Real em PDF */}
      {activeMaterial && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeMaterial.title[locale]}
          className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-wine-950/65 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveMaterial(null);
          }}
        >
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-[28px] bg-white p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => setActiveMaterial(null)}
              aria-label={ui.closeBtn}
              className="absolute right-5 top-5 rounded-full p-2 text-ink-500 transition-colors hover:bg-cream-100 hover:text-wine-900"
            >
              <X className="h-5 w-5" />
            </button>

            {isUnlocked(activeMaterial.slug) && activeGuide ? (
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1 font-sans text-[10px] font-semibold tracking-[0.14em] text-emerald-800 uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  {ui.unlockedBadge}
                </div>
                <h3 className="mt-4 pr-8 font-display text-3xl font-medium text-wine-900">
                  {activeMaterial.title[locale]}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-700">
                  {activeGuide.subtitle}
                </p>

                {/* Botão principal de download real em PDF */}
                <div className="mt-5">
                  <button
                    type="button"
                    disabled={generatingPdf}
                    onClick={() => handleDownloadPdf(activeMaterial)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-wine-900 px-6 py-3.5 font-sans text-xs font-semibold tracking-[0.12em] text-cream-50 uppercase shadow-soft transition hover:bg-wine-800 disabled:opacity-60"
                  >
                    <Download className="h-4 w-4" />
                    {generatingPdf ? ui.generatingPdfBtn : ui.downloadPdfBtn}
                  </button>
                </div>

                {/* Leitura completa na tela também */}
                <div className="mt-6 space-y-5">
                  {activeGuide.sections.map((sec) => (
                    <div
                      key={sec.heading}
                      className="rounded-[22px] bg-cream-50/90 p-5"
                    >
                      <h4 className="font-display text-xl font-semibold text-wine-900">
                        {sec.heading}
                      </h4>
                      {sec.intro && (
                        <p className="mt-1.5 text-xs italic leading-relaxed text-ink-500">
                          {sec.intro}
                        </p>
                      )}
                      <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-700 sm:text-[13px]">
                        {sec.bullets.map((b) => (
                          <li key={b} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-wine-900" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}

                  {/* Prévia da tabela estruturada */}
                  <div className="overflow-hidden rounded-[22px] border border-cream-300">
                    <div className="bg-wine-900 px-4 py-2.5 font-display text-lg font-medium text-cream-50">
                      {activeGuide.table.title}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-cream-200/80 text-wine-900">
                          <tr>
                            {activeGuide.table.headers.map((h) => (
                              <th
                                key={h}
                                className="px-3.5 py-2.5 font-sans font-semibold"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-cream-200 bg-white text-ink-700">
                          {activeGuide.table.rows.map((row, idx) => (
                            <tr key={idx}>
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={cn(
                                    "px-3.5 py-2.5 align-top",
                                    cIdx === 0 && "font-semibold text-wine-900"
                                  )}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Quadro final */}
                  <div className="rounded-[20px] border-l-4 border-wine-900 bg-cream-200/75 p-4">
                    <p className="font-display text-lg font-semibold text-wine-900">
                      {activeGuide.calloutTitle}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-700">
                      {activeGuide.calloutBody}
                    </p>
                  </div>
                </div>

                <p className="mt-5 text-[11px] leading-relaxed text-ink-500">
                  {ui.guideFooter}
                </p>
              </div>
            ) : (
              <div>
                <p className="font-sans text-[10px] font-semibold tracking-[0.18em] text-wine-700 uppercase">
                  {ui.modalEyebrow}
                </p>
                <h3 className="mt-2 pr-8 font-display text-3xl font-medium text-wine-900">
                  {activeMaterial.title[locale]}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-700">
                  {ui.modalLeadIntro}
                </p>

                <form onSubmit={handleSubmitLead} className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="material-name" className="block font-sans text-xs font-semibold text-wine-900">
                      {ui.nameLabel}
                    </label>
                    <input
                      id="material-name"
                      name="name" autoComplete="name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={ui.namePlaceholder}
                      className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="material-email" className="block font-sans text-xs font-semibold text-wine-900">
                      {ui.emailLabel}
                    </label>
                    <input
                      id="material-email"
                      name="email" autoComplete="email" spellCheck={false}
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={ui.emailPlaceholder}
                      className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="material-whatsapp" className="block font-sans text-xs font-semibold text-wine-900">
                      {ui.whatsappLabel}
                    </label>
                    <input
                      id="material-whatsapp"
                      name="tel" autoComplete="tel" inputMode="tel"
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder={ui.whatsappPlaceholder}
                      className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <label className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-700">
                    <input
                      type="checkbox"
                      checked={lgpdConsent}
                      onChange={(e) => setLgpdConsent(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-cream-400 accent-wine-900"
                    />
                    <span>{ui.lgpdLabel}</span>
                  </label>

                  {errorMsg && (
                    <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-wine-900 px-6 py-3.5 font-sans text-xs font-semibold tracking-[0.14em] text-cream-50 uppercase shadow-soft transition hover:bg-wine-800 disabled:opacity-60"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {submitting ? ui.submittingBtn : ui.submitBtn}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
