"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Check, Download, MessageCircle } from "lucide-react";
import { MaterialViewer } from "@/components/materials/MaterialViewer";
import { useLanguage, type Locale } from "@/lib/i18n/context";
import { DEFAULT_MATERIALS } from "@/lib/materials-data";
import { hasMaterialContent, type RichCustomMaterial } from "@/lib/studio-store";
import { buildWhatsAppUrl } from "@/lib/utils";

const COPY: Record<
  Locale,
  {
    intro: (plan: string) => string;
    loading: string;
    error: string;
    retry: string;
    unpaid: string;
    empty: string;
    open: string;
    download: string;
    pending: string;
    ask: string;
    freeTitle: string;
    freeBody: string;
    freeCta: string;
  }
> = {
  "pt-BR": {
    intro: (plan) => `Materiais exclusivos do seu plano ${plan}.`,
    loading: "Carregando seus materiais...",
    error: "Não foi possível carregar seus materiais.",
    retry: "Tentar de novo",
    unpaid: "Os materiais do plano são liberados aqui assim que o pagamento for confirmado.",
    empty: "Nenhum material exclusivo publicado para o seu plano por enquanto.",
    open: "Abrir material",
    download: "Baixar PDF",
    pending: "A Dra. Letícia ainda não publicou este material aqui. Peça a ela pelo WhatsApp.",
    ask: "Pedir pelo WhatsApp",
    freeTitle: "Guias gratuitos em PDF",
    freeBody: "Compras no mercado, organização da semana, fome e hidratação.",
    freeCta: "Ver guias gratuitos",
  },
  "en-US": {
    intro: (plan) => `Exclusive materials included in your ${plan} plan.`,
    loading: "Loading your materials...",
    error: "We couldn't load your materials.",
    retry: "Try again",
    unpaid: "Your plan's materials unlock here as soon as your payment is confirmed.",
    empty: "No exclusive materials published for your plan yet.",
    open: "Open material",
    download: "Download PDF",
    pending: "Dr. Letícia hasn't published this material here yet. Ask her on WhatsApp.",
    ask: "Ask on WhatsApp",
    freeTitle: "Free PDF guides",
    freeBody: "Grocery shopping, weekly planning, hunger and hydration.",
    freeCta: "See free guides",
  },
  "es-ES": {
    intro: (plan) => `Materiales exclusivos de tu plan ${plan}.`,
    loading: "Cargando tus materiales...",
    error: "No pudimos cargar tus materiales.",
    retry: "Intentar de nuevo",
    unpaid: "Los materiales del plan se liberan aquí en cuanto se confirme el pago.",
    empty: "Todavía no hay materiales exclusivos publicados para tu plan.",
    open: "Abrir material",
    download: "Descargar PDF",
    pending: "La Dra. Letícia todavía no publicó este material aquí. Pídeselo por WhatsApp.",
    ask: "Pedir por WhatsApp",
    freeTitle: "Guías gratuitas en PDF",
    freeBody: "Compras en el supermercado, organización semanal, hambre e hidratación.",
    freeCta: "Ver guías gratuitas",
  },
};

interface PatientMaterialsPanelProps {
  planSlug: "start-nutri" | "lc30" | "lc60";
  planName: string;
  patientName: string;
  isPaid: boolean;
}

export function PatientMaterialsPanel({
  planSlug,
  planName,
  patientName,
  isPaid,
}: PatientMaterialsPanelProps) {
  const { locale } = useLanguage();
  const ui = COPY[locale];
  const [data, setData] = useState<{
    items: RichCustomMaterial[];
    replacedSlugs: string[];
  } | null>(null);
  const [failed, setFailed] = useState(false);
  const [viewing, setViewing] = useState<RichCustomMaterial | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    const res = await fetch("/api/patient/materials", { cache: "no-store" }).catch(() => null);
    const body = res?.ok ? await res.json().catch(() => null) : null;
    if (body?.ok) setData({ items: body.items, replacedSlugs: body.replacedSlugs });
    else setFailed(true);
  }, []);

  useEffect(() => {
    if (isPaid) void load();
  }, [isPaid, load]);

  // Guias prometidos no plano que ainda não têm uma versão publicada pela Dra. Letícia.
  const promised = DEFAULT_MATERIALS.filter(
    (m) =>
      !m.isFree &&
      m.allowedPlans.includes(planSlug) &&
      !data?.replacedSlugs.includes(m.slug)
  );

  const askUrl = (title: string) =>
    buildWhatsAppUrl(
      `Olá, Dra. Letícia! Sou ${patientName}, do plano ${planName}. Pode me enviar o material "${title}"?`
    );

  return (
    <div className="space-y-5">
      <p className="text-sm text-ink-700">{ui.intro(planName)}</p>

      {!isPaid ? (
        <p className="pnl-card p-6 text-sm text-ink-700">{ui.unpaid}</p>
      ) : failed ? (
        <div role="alert" className="pnl-card p-6 text-sm text-ink-700">
          <p>{ui.error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-2 font-semibold text-wine-900 underline"
          >
            {ui.retry}
          </button>
        </div>
      ) : !data ? (
        <p role="status" className="pnl-card p-6 text-sm text-ink-700">
          {ui.loading}
        </p>
      ) : data.items.length + promised.length === 0 ? (
        <p className="pnl-card p-6 text-sm text-ink-700">{ui.empty}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.items.map((item) => (
            <MaterialCard
              key={item.id}
              category={item.category}
              title={item.title}
              description={item.description}
              topics={item.highlights}
            >
              {item.pdfStoragePath && item.sections.length === 0 ? (
                <a
                  href={`/api/materials/download?id=${encodeURIComponent(item.id)}`}
                  className={PRIMARY_BTN}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  {ui.download}
                </a>
              ) : hasMaterialContent(item) ? (
                <button type="button" onClick={() => setViewing(item)} className={PRIMARY_BTN}>
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  {ui.open}
                </button>
              ) : (
                <AskForMaterial href={askUrl(item.title)} hint={ui.pending} label={ui.ask} />
              )}
            </MaterialCard>
          ))}
          {promised.map((item) => (
            <MaterialCard
              key={item.slug}
              category={item.category[locale]}
              title={item.title[locale]}
              description={item.description[locale]}
              topics={item.includedTopics[locale]}
            >
              <AskForMaterial
                href={askUrl(item.title["pt-BR"])}
                hint={ui.pending}
                label={ui.ask}
              />
            </MaterialCard>
          ))}
        </ul>
      )}

      <div className="pnl-card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="font-display text-xl font-medium text-wine-900">{ui.freeTitle}</h2>
          <p className="mt-1 text-xs text-ink-700">{ui.freeBody}</p>
        </div>
        <Link
          href="/materiais"
          className="inline-flex items-center gap-2 rounded-full bg-cream-200 px-5 py-2.5 font-sans text-[11px] font-semibold tracking-[0.1em] text-wine-900 uppercase transition-colors hover:bg-wine-900 hover:text-cream-50"
        >
          {ui.freeCta}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {viewing && <MaterialViewer material={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}

const PRIMARY_BTN =
  "inline-flex items-center gap-2 rounded-full bg-wine-900 px-5 py-2.5 font-sans text-[11px] font-semibold tracking-[0.1em] text-cream-50 uppercase transition-colors hover:bg-wine-800";

function AskForMaterial({ href, hint, label }: { href: string; hint: string; label: string }) {
  return (
    <>
      <p className="mb-3 text-xs text-ink-700">{hint}</p>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 font-sans text-[11px] font-semibold tracking-[0.1em] text-white uppercase transition-colors hover:bg-emerald-800"
      >
        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </a>
    </>
  );
}

function MaterialCard({
  category,
  title,
  description,
  topics,
  children,
}: {
  category: string;
  title: string;
  description: string;
  topics: string[];
  children: React.ReactNode;
}) {
  return (
    <li className="pnl-card flex flex-col justify-between p-6">
      <div>
        <p className="font-sans text-[10px] font-semibold tracking-[0.14em] text-wine-700 uppercase">
          {category}
        </p>
        <h2 className="mt-1.5 font-display text-2xl font-medium text-wine-900">{title}</h2>
        <p className="mt-2 text-xs leading-relaxed text-ink-700">{description}</p>
        {topics.length > 0 && (
          <ul className="mt-3 space-y-1.5 text-xs text-ink-700">
            {topics.slice(0, 4).map((topic) => (
              <li key={topic} className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-wine-900" aria-hidden="true" />
                <span>{topic}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-5">{children}</div>
    </li>
  );
}
