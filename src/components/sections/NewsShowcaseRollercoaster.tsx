"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Megaphone,
  Pause,
  Pin,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import { SectionEyebrow } from "@/components/ui/EditorialElements";
import { useLanguage, type Locale } from "@/lib/i18n/context";
import { sanitizeSafeHref } from "@/lib/security";
import {
  DEFAULT_ANNOUNCEMENT,
  DEFAULT_NEWS_FEED,
  fetchStudioSetting,
  STUDIO_SYNC_CHANNEL,
  type NewsCategory,
  type NewsFeedState,
  type NewsPostItem,
  type RichCustomMaterial,
  type TopAnnouncementConfig,
} from "@/lib/studio-store";
import { resolveAnnouncementLook, resolveStudioTheme } from "@/lib/studio-colors";
import { assetPath, cn, formatBRL } from "@/lib/utils";

const NEWS_I18N: Record<
  Locale,
  {
    defaultEyebrow: string;
    defaultHeading: string;
    defaultSubheading: string;
    filters: Record<"all" | NewsCategory, string>;
    featuredBadge: string;
    ribbonText: string;
    readDetails: string;
    learnMore: string;
    openNow: string;
    publishedOn: string;
    close: string;
    pause: string;
    resume: string;
    prevAria: string;
    nextAria: string;
    pauseAria: string;
    playAria: string;
    swipeHint: string;
    upNext: string;
    autoMaterialFree: string;
    autoMaterialExclusive: string;
    autoMaterialStoreCta: string;
    autoMaterialOpenCta: string;
  }
> = {
  "pt-BR": {
    defaultEyebrow: "Radar da Clínica · Novidades ao Vivo",
    defaultHeading: "Novidades, materiais frescos e avisos da Dra. Letícia",
    defaultSubheading:
      "Acompanhe lançamentos de guias exclusivos, abertura de agenda, bastidores científicos e atualizações preparadas especialmente para sua jornada nutricional.",
    filters: {
      all: "Tudo",
      novidade: "Novidades",
      material: "Materiais",
      agenda: "Agenda",
      ciencia: "Ciência",
      promocao: "Promoções",
      evento: "Eventos",
    },
    featuredBadge: "Destaque",
    ribbonText: "NOVIDADE",
    readDetails: "Ler detalhes",
    learnMore: "Saiba mais",
    openNow: "Acessar agora",
    publishedOn: "Publicado em",
    close: "Fechar",
    pause: "Pausar",
    resume: "Retomar",
    prevAria: "Notícia anterior",
    nextAria: "Próxima notícia",
    pauseAria: "Pausar notícias",
    playAria: "Continuar notícias",
    swipeHint: "Arraste (swipe) para os lados, clique nos cartões ou use as setas",
    upNext: "Mais novidades",
    autoMaterialFree: "Gratuito",
    autoMaterialExclusive: "Exclusivo",
    autoMaterialStoreCta: "Ver na Loja de Materiais",
    autoMaterialOpenCta: "Abrir Material",
  },
  "en-US": {
    defaultEyebrow: "Clinic Updates · Latest Highlights",
    defaultHeading: "News, fresh resources & announcements from Dr. Letícia",
    defaultSubheading:
      "Follow newly released nutrition guides, open consultation slots, science updates, and announcements curated for your nutrition journey.",
    filters: {
      all: "All",
      novidade: "News",
      material: "Resources",
      agenda: "Schedule",
      ciencia: "Science",
      promocao: "Offers",
      evento: "Events",
    },
    featuredBadge: "Featured",
    ribbonText: "NEW",
    readDetails: "Read details",
    learnMore: "Learn more",
    openNow: "Open now",
    publishedOn: "Published on",
    close: "Close",
    pause: "Pause",
    resume: "Resume",
    prevAria: "Previous update",
    nextAria: "Next update",
    pauseAria: "Pause updates",
    playAria: "Resume updates",
    swipeHint: "Swipe left/right, click any card, or use the arrows",
    upNext: "More updates",
    autoMaterialFree: "Free",
    autoMaterialExclusive: "Exclusive",
    autoMaterialStoreCta: "View in Resource Store",
    autoMaterialOpenCta: "Open Resource",
  },
  "es-ES": {
    defaultEyebrow: "Actualidad Clínica · Novedades",
    defaultHeading: "Novedades, guías recientes y avisos de la Dra. Letícia",
    defaultSubheading:
      "Sigue lanzamientos de guías exclusivas, apertura de agenda, actualizaciones científicas y novedades preparadas para tu proceso nutricional.",
    filters: {
      all: "Todo",
      novidade: "Novedades",
      material: "Recursos",
      agenda: "Agenda",
      ciencia: "Ciencia",
      promocao: "Promociones",
      evento: "Eventos",
    },
    featuredBadge: "Destacado",
    ribbonText: "NUEVO",
    readDetails: "Ver detalles",
    learnMore: "Saber más",
    openNow: "Acceder ahora",
    publishedOn: "Publicado el",
    close: "Cerrar",
    pause: "Pausar",
    resume: "Reanudar",
    prevAria: "Noticia anterior",
    nextAria: "Siguiente noticia",
    pauseAria: "Pausar noticias",
    playAria: "Reanudar noticias",
    swipeHint: "Desliza hacia los lados, pulsa una tarjeta o usa las flechas",
    upNext: "Más novedades",
    autoMaterialFree: "Gratis",
    autoMaterialExclusive: "Exclusivo",
    autoMaterialStoreCta: "Ver en Tienda de Recursos",
    autoMaterialOpenCta: "Abrir Material",
  },
};

const FILTER_ORDER: Array<"all" | NewsCategory> = [
  "all",
  "novidade",
  "material",
  "agenda",
  "ciencia",
  "promocao",
  "evento",
];

const SPEED_MS: Record<NewsFeedState["config"]["speed"], number | null> = {
  slow: 8000,
  medium: 5500,
  dynamic: 3500,
  manual: null,
};

function resolveLocalizedPost(item: NewsPostItem, locale: Locale): NewsPostItem {
  if (locale === "pt-BR") return item;
  const fallbackBuiltin = DEFAULT_NEWS_FEED.items.find((d) => d.id === item.id);
  const tr =
    item.translations?.[locale] ?? fallbackBuiltin?.translations?.[locale];
  if (!tr) return item;
  return {
    ...item,
    title: tr.title || item.title,
    subtitle: tr.subtitle || item.subtitle,
    body: tr.body || item.body,
    bullets: tr.bullets && tr.bullets.length > 0 ? tr.bullets : item.bullets,
    badgeText: tr.badgeText || item.badgeText,
    ctaLabel: tr.ctaLabel || item.ctaLabel,
  };
}

/** Faixa opcional de aviso global configurável pela Dra. Letícia em /admin -> Minha Conta */
export function GlobalAnnouncementBar() {
  const [bar, setBar] = useState<TopAnnouncementConfig>(DEFAULT_ANNOUNCEMENT);

  useEffect(() => {
    const load = () => {
      fetchStudioSetting<TopAnnouncementConfig>(
        "announcement",
        DEFAULT_ANNOUNCEMENT
      ).then((res) => {
        if (res && typeof res === "object") {
          setBar({ ...DEFAULT_ANNOUNCEMENT, ...res });
        }
      });
    };
    load();
    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel(STUDIO_SYNC_CHANNEL);
      ch.onmessage = (ev) => {
        if (ev.data?.key === "announcement") load();
      };
    } catch {
      // noop
    }
    return () => {
      ch?.close();
    };
  }, []);

  if (!bar.enabled || !bar.text.trim()) return null;

  const look = resolveAnnouncementLook(bar);

  return (
    <div className={cn("relative z-20 px-4 py-2.5 text-center", look.className)} style={look.style}>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-3 text-xs font-medium">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          {bar.text}
        </span>
        {bar.ctaLabel && bar.ctaHref && (
          <Link
            href={sanitizeSafeHref(bar.ctaHref, "/inscricao")}
            className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 font-sans text-[10px] font-bold tracking-[0.1em] uppercase underline-offset-4 hover:bg-white/25"
            style={look.buttonStyle}
          >
            {bar.ctaLabel}
            <ArrowRight className="h-3 w-3" />
          </Link>
        )}
      </div>
    </div>
  );
}

/**
 * Painel Editorial & Interativo de Novidades da Home Page
 * - Padrão: Destaque Editorial + Pilha Interativa em Vidro Fosco (com Swipe real)
 * - Alternativas no /admin: Rollercoaster 3D ou Grade Magazine
 * - 100% traduzido em PT-BR, EN-US e ES-ES
 */
export function NewsShowcaseRollercoaster() {
  const { locale } = useLanguage();
  const ui = NEWS_I18N[locale];

  const [feed, setFeed] = useState<NewsFeedState>(DEFAULT_NEWS_FEED);
  const [studioMaterials, setStudioMaterials] = useState<RichCustomMaterial[]>(
    []
  );
  const [categoryFilter, setCategoryFilter] = useState<"all" | NewsCategory>(
    "all"
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [readingPost, setReadingPost] = useState<NewsPostItem | null>(null);
  const [dragStartX, setDragStartX] = useState<number | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);

  useEffect(() => {
    const loadAll = () => {
      fetchStudioSetting<NewsFeedState>("news_feed", DEFAULT_NEWS_FEED).then(
        (res) => {
          if (res?.config && Array.isArray(res?.items)) {
            setFeed(res);
          }
        }
      );
      fetchStudioSetting<{ items?: RichCustomMaterial[] }>(
        "custom_materials_studio",
        { items: [] }
      ).then((res) => {
        if (Array.isArray(res?.items)) {
          setStudioMaterials(res.items.filter((m) => m.isPublished));
        }
      });
    };
    loadAll();

    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel(STUDIO_SYNC_CHANNEL);
      ch.onmessage = (ev) => {
        if (
          ev.data?.key === "news_feed" ||
          ev.data?.key === "custom_materials_studio"
        ) {
          loadAll();
        }
      };
    } catch {
      // noop
    }
    return () => {
      ch?.close();
    };
  }, []);

  // Resolve cabeçalho traduzido automaticamente (tradução salva no config OU padrão do idioma)
  const cfgTr =
    locale !== "pt-BR" ? feed.config.translations?.[locale] : undefined;

  const resolvedEyebrow =
    cfgTr?.eyebrow ||
    (locale !== "pt-BR" &&
    feed.config.eyebrow === DEFAULT_NEWS_FEED.config.eyebrow
      ? ui.defaultEyebrow
      : feed.config.eyebrow);

  const resolvedHeading =
    cfgTr?.heading ||
    (locale !== "pt-BR" &&
    feed.config.heading === DEFAULT_NEWS_FEED.config.heading
      ? ui.defaultHeading
      : feed.config.heading);

  const resolvedSubheading =
    cfgTr?.subheading ||
    (locale !== "pt-BR" &&
    feed.config.subheading === DEFAULT_NEWS_FEED.config.subheading
      ? ui.defaultSubheading
      : feed.config.subheading);

  // Combina notícias publicadas (traduzidas no idioma ativo) + materiais novos
  const combinedItems = useMemo<NewsPostItem[]>(() => {
    const publishedNews = feed.items
      .filter((i) => i.isPublished)
      .map((i) => resolveLocalizedPost(i, locale));

    const materialPosts: NewsPostItem[] = feed.config.autoIncludeMaterials
      ? studioMaterials.map((m) => {
          const priceLabel =
            m.pricingMode === "paid_store"
              ? ` · ${formatBRL(m.promoPriceCents || m.priceCents)}`
              : m.pricingMode === "free"
                ? ` · ${ui.autoMaterialFree}`
                : ` · ${ui.autoMaterialExclusive}`;
          return {
            id: `auto-mat-${m.id}`,
            title: m.title,
            subtitle: m.subtitle || m.description,
            body: m.description,
            bullets: m.highlights,
            category: "material",
            badgeText: `${m.badgeText || ui.filters.material}${priceLabel}`,
            theme: m.theme,
            customColors: m.customColors,
            effect: m.featured ? "aurora" : "glass3d",
            coverImageUrl: m.coverImageUrl,
            ctaLabel:
              m.pricingMode === "paid_store"
                ? ui.autoMaterialStoreCta
                : ui.autoMaterialOpenCta,
            ctaHref: "/materiais",
            pinned: m.featured,
            isPublished: true,
            publishedAt: m.createdAt.slice(0, 10),
            linkedMaterialId: m.id,
          };
        })
      : [];

    const all = [...materialPosts, ...publishedNews];
    all.sort((a, b) => Number(b.pinned) - Number(a.pinned));
    return all;
  }, [feed, studioMaterials, locale, ui]);

  const filteredItems = useMemo(() => {
    if (categoryFilter === "all") return combinedItems;
    return combinedItems.filter((i) => i.category === categoryFilter);
  }, [combinedItems, categoryFilter]);

  const safeIndex =
    filteredItems.length > 0 ? activeIndex % filteredItems.length : 0;

  useEffect(() => {
    const delay = SPEED_MS[feed.config.speed];
    if (!delay || paused || filteredItems.length <= 1 || readingPost) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % filteredItems.length);
    }, delay);
    return () => window.clearInterval(timer);
  }, [feed.config.speed, paused, filteredItems.length, readingPost]);

  if (!feed.config.enabled || combinedItems.length === 0) return null;

  const prevIdx =
    filteredItems.length > 1
      ? (safeIndex - 1 + filteredItems.length) % filteredItems.length
      : -1;
  const nextIdx =
    filteredItems.length > 1 ? (safeIndex + 1) % filteredItems.length : -1;

  const swipeHandlers = {
    onPointerDown: (e: React.PointerEvent) => {
      setDragStartX(e.clientX);
      setDragOffsetX(0);
      setPaused(true);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (dragStartX === null) return;
      const delta = e.clientX - dragStartX;
      setDragOffsetX(Math.max(-140, Math.min(140, delta)));
    },
    onPointerUp: () => {
      if (dragStartX === null) return;
      if (dragOffsetX < -45 && filteredItems.length > 1) {
        setActiveIndex((safeIndex + 1) % filteredItems.length);
      } else if (dragOffsetX > 45 && filteredItems.length > 1) {
        setActiveIndex(
          (safeIndex - 1 + filteredItems.length) % filteredItems.length
        );
      }
      setDragStartX(null);
      setDragOffsetX(0);
      setPaused(false);
    },
    onPointerCancel: () => {
      setDragStartX(null);
      setDragOffsetX(0);
      setPaused(false);
    },
  };

  const renderCard = (
    item: NewsPostItem,
    role: "crest" | "left" | "right" | "grid" | "spotlight",
    onClickCard?: () => void
  ) => {
    const theme = resolveStudioTheme(item);
    const showBullets = role === "crest" || role === "grid" || role === "spotlight";

    return (
      <article
        onClick={onClickCard}
        style={theme.cardStyle}
        className={cn(
          "fx-spotlight group relative flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-[30px] border p-6 transition-all duration-500 sm:p-8",
          theme.cardClass,
          role === "crest" && "rc-card-crest z-20",
          role === "left" && "rc-card-left z-10 hidden opacity-75 hover:opacity-95 lg:flex",
          role === "right" && "rc-card-right z-10 hidden opacity-75 hover:opacity-95 lg:flex",
          role === "grid" && "fx-tilt hover:-translate-y-1.5 shadow-card",
          role === "spotlight" && "shadow-card"
        )}
      >
        {item.effect === "aurora" && (
          <div
            aria-hidden="true"
            className="rc-aurora-halo pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full blur-3xl"
            style={{ background: `${theme.accentDot}55` }}
          />
        )}

        {item.effect === "ribbon" && (
          <div className="pointer-events-none absolute -right-10 top-6 rotate-45 bg-amber-300 px-12 py-1 font-sans text-[9px] font-extrabold tracking-[0.14em] text-ink-900 uppercase shadow-xs">
            {ui.ribbonText}
          </div>
        )}

        {item.effect === "glass3d" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/20 to-transparent"
          />
        )}

        <div className="relative z-10">
          {item.coverImageUrl && (
            <div
              className={cn(
                "relative -mx-6 -mt-6 mb-5 overflow-hidden border-b border-white/15 sm:-mx-8 sm:-mt-8",
                role === "spotlight" ? "h-56 sm:h-64" : "h-44"
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  item.coverImageUrl.startsWith("http")
                    ? item.coverImageUrl
                    : assetPath(item.coverImageUrl)
                }
                alt={item.title}
                className="h-full w-full object-cover object-[center_20%] transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
              <div className="absolute bottom-3 left-5 flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "fx-glass inline-flex items-center gap-1 rounded-full px-3 py-1 font-sans text-[9.5px] font-bold text-wine-900 uppercase",
                    item.effect === "pulse" && "animate-pulse"
                  )}
                >
                  <Sparkles className="h-3 w-3" />
                  {item.badgeText}
                </span>
                {item.pinned && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-2.5 py-1 font-sans text-[9px] font-extrabold text-ink-900 uppercase">
                    <Pin className="h-2.5 w-2.5" />
                    {ui.featuredBadge}
                  </span>
                )}
              </div>
            </div>
          )}

          {!item.coverImageUrl && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                style={theme.badgeStyle}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-3 py-1 font-sans text-[9.5px] font-bold uppercase",
                  theme.badgeClass,
                  item.effect === "pulse" && "animate-pulse"
                )}
              >
                <Sparkles className="h-3 w-3" />
                {item.badgeText}
              </span>
              {item.pinned && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-2.5 py-0.5 font-sans text-[9px] font-extrabold text-ink-900 uppercase">
                  <Pin className="h-2.5 w-2.5" />
                  {ui.featuredBadge}
                </span>
              )}
            </div>
          )}

          <h3
            className={cn(
              "mt-3 font-display font-medium leading-tight",
              role === "spotlight"
                ? "text-3xl sm:text-[34px]"
                : "text-2xl sm:text-[26px]"
            )}
          >
            {item.title}
          </h3>
          <p className={cn("mt-2.5 text-xs leading-relaxed sm:text-sm", theme.textMutedClass)}>
            {item.subtitle}
          </p>

          {showBullets && item.bullets.length > 0 && (
            <ul className="mt-4 space-y-1.5">
              {item.bullets.slice(0, 3).map((b, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-xs opacity-90"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-current/15 pt-4">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setReadingPost(item);
            }}
            className="font-sans text-[10.5px] font-bold tracking-[0.12em] uppercase underline underline-offset-4 opacity-90 hover:opacity-100"
          >
            {ui.readDetails}
          </button>

          {item.ctaHref && (
            <Link
              href={sanitizeSafeHref(item.ctaHref, "/")}
              onClick={(e) => e.stopPropagation()}
              style={theme.buttonStyle}
              className={cn(
                "fx-shine fx-tremble-hover relative inline-flex items-center gap-1.5 overflow-hidden rounded-full px-4 py-2 font-sans text-[10px] font-bold tracking-[0.12em] uppercase shadow-xs transition",
                theme.buttonClass
              )}
            >
              {item.ctaLabel || ui.learnMore}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </article>
    );
  };

  return (
    <section
      id="novidades"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden bg-gradient-to-b from-cream-50 via-white to-cream-50 py-16 sm:py-24"
    >
      <div className="fx-orb fx-orb--gold -left-24 top-20 h-96 w-96" aria-hidden="true" />
      <div className="fx-orb fx-orb--wine -right-24 bottom-12 h-96 w-96" aria-hidden="true" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* CABEÇALHO + FILTROS TRADUZIDOS */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <SectionEyebrow label={resolvedEyebrow} />
            <h2 className="mt-3 font-display text-3xl font-medium leading-tight text-wine-900 sm:text-4xl lg:text-[46px]">
              {resolvedHeading}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-700">
              {resolvedSubheading}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_ORDER.map((fid) => {
              const count =
                fid === "all"
                  ? combinedItems.length
                  : combinedItems.filter((x) => x.category === fid).length;
              if (fid !== "all" && count === 0) return null;
              return (
                <button
                  key={fid}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(fid);
                    setActiveIndex(0);
                  }}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 font-sans text-[10px] font-bold uppercase transition",
                    categoryFilter === fid
                      ? "bg-wine-900 text-cream-50 shadow-xs"
                      : "fx-glass text-wine-900 hover:bg-white"
                  )}
                >
                  {ui.filters[fid]} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Faixa deslizante opcional em vidro fosco com fade suave nas bordas */}
        {feed.config.showTickerMarquee && (
          <div
            className="fx-glass mt-8 overflow-hidden rounded-full py-2.5"
            style={{
              WebkitMaskImage:
                "linear-gradient(to right, transparent, black 8%, black 92%, transparent)",
              maskImage:
                "linear-gradient(to right, transparent, black 8%, black 92%, transparent)",
            }}
          >
            <div className="rc-marquee-track flex items-center gap-6 px-6">
              {[...combinedItems, ...combinedItems].map((item, idx) => (
                <button
                  key={`${item.id}-${idx}`}
                  type="button"
                  onClick={() => {
                    setCategoryFilter("all");
                    const targetIdx = combinedItems.findIndex(
                      (x) => x.id === item.id
                    );
                    if (targetIdx >= 0) setActiveIndex(targetIdx);
                    setReadingPost(item);
                  }}
                  className="inline-flex shrink-0 items-center gap-2 text-xs font-medium text-wine-900 transition hover:opacity-75"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor:
                        resolveStudioTheme(item).accentDot,
                    }}
                  />
                  <span className="rounded-full bg-wine-900/10 px-2.5 py-0.5 font-sans text-[9.5px] font-bold text-wine-900 uppercase">
                    {item.badgeText}
                  </span>
                  <span className="font-display text-sm font-semibold">
                    {item.title}
                  </span>
                  <span className="text-wine-900/30">✦</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* MODO PADRÃO (RECOMENDADO): EDITORIAL SPOTLIGHT + PILHA INTERATIVA EM VIDRO FOSCO */}
        {feed.config.animationStyle === "editorial_carousel" &&
          filteredItems.length > 0 && (
            <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-12">
              {/* Destaque Principal (7 cols) com gesto de Swipe */}
              <div
                className="select-none cursor-grab active:cursor-grabbing lg:col-span-7"
                {...swipeHandlers}
              >
                <div
                  className="h-full transition-transform duration-150"
                  style={
                    dragOffsetX !== 0
                      ? { transform: `translate3d(${dragOffsetX * 0.35}px, 0, 0)` }
                      : undefined
                  }
                >
                  {renderCard(filteredItems[safeIndex], "spotlight", () => {
                    if (Math.abs(dragOffsetX) < 12) {
                      setReadingPost(filteredItems[safeIndex]);
                    }
                  })}
                </div>
              </div>

              {/* Pilha Interativa de Cartões em Vidro Fosco (5 cols) */}
              <div className="flex flex-col justify-between gap-3 lg:col-span-5">
                <div className="flex items-center justify-between px-1">
                  <span className="font-sans text-[10px] font-bold tracking-[0.16em] text-ink-500 uppercase">
                    {ui.upNext} ({filteredItems.length})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={ui.prevAria}
                      onClick={() =>
                        setActiveIndex(
                          (safeIndex - 1 + filteredItems.length) %
                            filteredItems.length
                        )
                      }
                      className="fx-glass flex h-8 w-8 items-center justify-center rounded-full text-wine-900 transition hover:bg-wine-900 hover:text-cream-50"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={ui.nextAria}
                      onClick={() =>
                        setActiveIndex((safeIndex + 1) % filteredItems.length)
                      }
                      className="fx-glass flex h-8 w-8 items-center justify-center rounded-full text-wine-900 transition hover:bg-wine-900 hover:text-cream-50"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    {feed.config.speed !== "manual" && (
                      <button
                        type="button"
                        onClick={() => setPaused((p) => !p)}
                        aria-label={paused ? ui.playAria : ui.pauseAria}
                        aria-pressed={paused}
                        className="fx-glass inline-flex h-8 items-center gap-1 rounded-full px-2.5 font-sans text-[9.5px] font-bold text-wine-900 uppercase"
                      >
                        {paused ? (
                          <Play className="h-3 w-3" />
                        ) : (
                          <Pause className="h-3 w-3" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-3">
                  {filteredItems.map((it, idx) => {
                    const active = idx === safeIndex;
                    // Cor livre: a bolinha usa o fundo do card (a do botão some no item ativo, vinho).
                    const dotColor =
                      it.customColors?.background ?? resolveStudioTheme(it).accentDot;
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        className={cn(
                          "fx-spotlight fx-spotlight--light group relative flex flex-1 flex-col justify-center overflow-hidden rounded-[22px] p-4 text-left transition-all duration-300",
                          active
                            ? "bg-wine-900 text-cream-50 shadow-card translate-x-1"
                            : "fx-glass-card text-wine-900 hover:translate-x-1"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-sans text-[9.5px] font-bold tracking-[0.1em] uppercase opacity-85">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: dotColor }}
                            />
                            {it.badgeText}
                          </span>
                          <ArrowRight
                            className={cn(
                              "h-3.5 w-3.5 transition-transform duration-300",
                              active
                                ? "translate-x-0.5 text-amber-200"
                                : "opacity-40 group-hover:translate-x-0.5 group-hover:opacity-100"
                            )}
                          />
                        </div>
                        <p className="mt-1.5 font-display text-xl font-medium leading-snug">
                          {it.title}
                        </p>
                        <p
                          className={cn(
                            "mt-1 line-clamp-2 text-[11.5px] leading-relaxed",
                            active ? "text-cream-100/80" : "text-ink-600"
                          )}
                        >
                          {it.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

        {/* MODO ALTERNATIVO 2: ROLLERCOASTER 3D EM PERSPECTIVA (COM SWIPE) */}
        {feed.config.animationStyle === "rollercoaster3d" &&
          filteredItems.length > 0 && (
            <div
              className="rc-stage mt-12 select-none cursor-grab active:cursor-grabbing"
              {...swipeHandlers}
            >
              <div
                className="grid items-stretch gap-5 transition-transform duration-150 lg:grid-cols-12"
                style={
                  dragOffsetX !== 0
                    ? { transform: `translate3d(${dragOffsetX * 0.35}px, 0, 0)` }
                    : undefined
                }
              >
                <div className="lg:col-span-3">
                  {prevIdx >= 0 &&
                    renderCard(filteredItems[prevIdx], "left", () =>
                      setActiveIndex(prevIdx)
                    )}
                </div>
                <div className="lg:col-span-6">
                  {renderCard(filteredItems[safeIndex], "crest", () => {
                    if (Math.abs(dragOffsetX) < 12) {
                      setReadingPost(filteredItems[safeIndex]);
                    }
                  })}
                </div>
                <div className="lg:col-span-3">
                  {nextIdx >= 0 &&
                    renderCard(filteredItems[nextIdx], "right", () =>
                      setActiveIndex(nextIdx)
                    )}
                </div>
              </div>

              <p className="mt-4 text-center font-sans text-[10px] font-semibold tracking-[0.14em] text-ink-500 uppercase">
                {ui.swipeHint}
              </p>

              {filteredItems.length > 1 && (
                <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                  <button
                    type="button"
                    aria-label={ui.prevAria}
                    onClick={() =>
                      setActiveIndex(
                        (safeIndex - 1 + filteredItems.length) %
                          filteredItems.length
                      )
                    }
                    className="fx-glass flex h-10 w-10 items-center justify-center rounded-full text-wine-900 shadow-xs transition hover:bg-wine-900 hover:text-cream-50"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>

                  <div className="flex items-center gap-2">
                    {filteredItems.map((it, idx) => (
                      <button
                        key={it.id}
                        type="button"
                        aria-label={it.title}
                        onClick={() => setActiveIndex(idx)}
                        className={cn(
                          "h-2.5 rounded-full transition-all duration-300",
                          idx === safeIndex
                            ? "w-10 bg-wine-900"
                            : "w-2.5 bg-wine-900/25 hover:bg-wine-900/50"
                        )}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    aria-label={ui.nextAria}
                    onClick={() =>
                      setActiveIndex((safeIndex + 1) % filteredItems.length)
                    }
                    className="fx-glass flex h-10 w-10 items-center justify-center rounded-full text-wine-900 shadow-xs transition hover:bg-wine-900 hover:text-cream-50"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>

                  {feed.config.speed !== "manual" && (
                    <button
                      type="button"
                      onClick={() => setPaused((p) => !p)}
                      className="fx-glass inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-sans text-[10px] font-bold text-ink-600 uppercase hover:text-wine-900"
                    >
                      {paused ? (
                        <>
                          <Play className="h-3 w-3" />
                          {ui.resume}
                        </>
                      ) : (
                        <>
                          <Pause className="h-3 w-3" />
                          {ui.pause}
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

        {/* MODO ALTERNATIVO 3: GRADE MAGAZINE INTERATIVA */}
        {feed.config.animationStyle === "magazine_grid" && (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <div key={item.id}>
                {renderCard(item, "grid", () => setReadingPost(item))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL DE LEITURA COMPLETA DA NOVIDADE */}
      {readingPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setReadingPost(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[30px] bg-white p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-wine-900/10 px-3 py-1 font-sans text-[10px] font-bold text-wine-900 uppercase">
                  <Megaphone className="h-3 w-3" />
                  {readingPost.badgeText}
                </span>
                <h3 className="mt-3 font-display text-3xl font-medium text-wine-900">
                  {readingPost.title}
                </h3>
                <p className="mt-1 text-xs text-ink-500">
                  {ui.publishedOn}{" "}
                  {new Date(`${readingPost.publishedAt}T12:00:00`).toLocaleDateString(
                    locale
                  )}{" "}
                  · Dra. Letícia Cabeça
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReadingPost(null)}
                className="rounded-full p-2 text-ink-500 hover:bg-cream-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {readingPost.coverImageUrl && (
              <div className="mt-5 h-56 overflow-hidden rounded-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    readingPost.coverImageUrl.startsWith("http")
                      ? readingPost.coverImageUrl
                      : assetPath(readingPost.coverImageUrl)
                  }
                  alt={readingPost.title}
                  className="h-full w-full object-cover object-[center_20%]"
                />
              </div>
            )}

            <p className="mt-5 text-sm font-semibold text-wine-900">
              {readingPost.subtitle}
            </p>
            {readingPost.body && (
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-700">
                {readingPost.body}
              </p>
            )}

            {readingPost.bullets.length > 0 && (
              <ul className="mt-5 space-y-2 rounded-2xl bg-cream-50 p-4">
                {readingPost.bullets.map((b, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-xs text-ink-800"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-cream-200 pt-5">
              {readingPost.ctaHref && (
                <Link
                  href={sanitizeSafeHref(readingPost.ctaHref, "/")}
                  onClick={() => setReadingPost(null)}
                  className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-6 py-3 font-sans text-xs font-bold tracking-[0.12em] text-cream-50 uppercase shadow-soft hover:bg-wine-800"
                >
                  {readingPost.ctaLabel || ui.openNow}
                  {readingPost.ctaHref.startsWith("http") ? (
                    <ExternalLink className="h-4 w-4" />
                  ) : (
                    <ArrowRight className="h-4 w-4" />
                  )}
                </Link>
              )}
              <button
                type="button"
                onClick={() => setReadingPost(null)}
                className="text-xs font-semibold text-ink-500 hover:text-wine-900"
              >
                {ui.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
