"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, Menu, X, User } from "lucide-react";
import { LCMonogram } from "@/components/brand/LCMonogram";
import { useLanguage, type Locale } from "@/lib/i18n/context";
import { getDictionary } from "@/lib/i18n/translations";
import { cn } from "@/lib/utils";

const LOCALE_OPTIONS: Array<{ value: Locale; label: string; title: string }> = [
  { value: "pt-BR", label: "PT", title: "Português (Brasil)" },
  { value: "en-US", label: "EN", title: "English (US)" },
  { value: "es-ES", label: "ES", title: "Español (España)" },
];

function LanguageSwitcher({
  locale,
  setLocale,
  ariaLabel,
}: {
  locale: Locale;
  setLocale: (next: Locale) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex items-center rounded-full border border-wine-900/15 bg-cream-50 p-0.5"
    >
      <Globe className="ml-2 mr-1 hidden h-3.5 w-3.5 text-wine-900/70 sm:block" />
      {LOCALE_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          title={opt.title}
          onClick={() => setLocale(opt.value)}
          aria-pressed={locale === opt.value}
          className={cn(
            "rounded-full px-1.5 py-1 font-sans text-[10px] sm:px-2 font-semibold tracking-[0.06em] uppercase transition",
            locale === opt.value
              ? "bg-wine-900 text-cream-50 shadow-xs"
              : "text-ink-500 hover:text-wine-900"
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Marcador deslizante do menu: uma pílula creme vai até o link sob o mouse
 * (ou com foco do teclado) e volta ao link da página atual quando o mouse sai.
 * Mexe só em variáveis CSS do próprio elemento, sem re-render do React.
 */
function useNavPill(activeIndex: number) {
  const listRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const placedRef = useRef(false);

  const moveTo = useCallback((el: HTMLElement | null) => {
    const pill = pillRef.current;
    if (!pill) return;
    if (!el) {
      pill.classList.remove("is-on");
      placedRef.current = false;
      return;
    }
    // Primeira aparição: surge no lugar, sem deslizar a partir da esquerda.
    pill.classList.toggle("no-anim", !placedRef.current);
    pill.style.setProperty("--pill-x", `${el.offsetLeft}px`);
    pill.style.setProperty("--pill-w", `${el.offsetWidth}px`);
    pill.classList.add("is-on");
    placedRef.current = true;
  }, []);

  const moveToActive = useCallback(() => {
    const links = listRef.current?.querySelectorAll<HTMLElement>("[data-nav-link]");
    moveTo(activeIndex >= 0 && links ? links[activeIndex] ?? null : null);
  }, [activeIndex, moveTo]);

  useEffect(() => {
    moveToActive();
    // As fontes da web mudam a largura dos links quando terminam de carregar.
    document.fonts?.ready.then(moveToActive).catch(() => {});
    window.addEventListener("resize", moveToActive);
    return () => window.removeEventListener("resize", moveToActive);
  }, [moveToActive]);

  return { listRef, pillRef, moveTo, moveToActive };
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { locale, setLocale } = useLanguage();
  const t = getDictionary(locale).nav;

  const navItems = [
    { label: t.home, href: "/#home", match: "/" },
    { label: t.about, href: "/quem-sou-eu", match: "/quem-sou-eu" },
    { label: t.plans, href: "/#planos", match: "" },
    { label: t.materials, href: "/materiais", match: "/materiais" },
    { label: t.contact, href: "/contato", match: "/contato" },
  ];
  const activeIndex = navItems.findIndex(
    (item) => item.match !== "" && pathname === item.match
  );
  const pill = useNavPill(activeIndex);

  return (
    <header className="fx-header sticky top-0 z-50 border-b border-wine-900/8">
      <span className="fx-progress" aria-hidden="true" />
      <div className="mx-auto flex h-17 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2 transition-opacity hover:opacity-85 sm:gap-2.5"
        >
          <span aria-hidden="true" className="hidden h-10 w-13 shrink-0 items-center justify-center rounded-xl min-[400px]:flex bg-cream-50 px-1 ring-1 ring-cream-200">
            <LCMonogram tone="wine" className="h-8 w-11" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-display text-lg font-semibold leading-none tracking-tight text-wine-900 sm:text-xl">
              Dra. Letícia Cabeça
            </span>
            <span className="mt-0.5 truncate font-sans text-[8.5px] font-medium tracking-[0.14em] text-ink-500 uppercase sm:text-[9px] sm:tracking-[0.18em]">
              {t.brandSubtitle}
            </span>
          </span>
        </Link>

        {/* Navegação Desktop */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-5 lg:flex xl:gap-6"
        >
          <div
            ref={pill.listRef}
            className="relative flex items-center"
            onMouseLeave={pill.moveToActive}
            onBlur={pill.moveToActive}
          >
            <span ref={pill.pillRef} className="fx-nav-pill" aria-hidden="true" />
            {navItems.map((item, index) => {
              const isActive = index === activeIndex;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-nav-link
                  aria-current={isActive ? "page" : undefined}
                  onMouseEnter={(e) => pill.moveTo(e.currentTarget)}
                  onFocus={(e) => pill.moveTo(e.currentTarget)}
                  className={cn(
                    "relative whitespace-nowrap px-2.5 py-1.5 font-sans text-[11.5px] font-medium tracking-[0.1em] uppercase transition-colors",
                    isActive ? "text-wine-900" : "text-ink-500 hover:text-wine-900"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="ml-1 flex items-center gap-2">
            <LanguageSwitcher
              locale={locale}
              setLocale={setLocale}
              ariaLabel={t.languageAria}
            />
            <Link
              href="/entrar"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-wine-900/20 bg-cream-50 px-3.5 py-1.5 font-sans text-[10.5px] font-semibold tracking-[0.1em] text-wine-900 uppercase transition hover:border-wine-900 hover:bg-cream-200"
            >
              <User className="h-3.5 w-3.5" />
              {t.patientShort}
            </Link>
            <Link
              href="/inscricao"
              className="fx-magnetic inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-wine-900 px-4 py-1.5 font-sans text-[10.5px] font-semibold tracking-[0.12em] text-cream-50 uppercase shadow-xs transition hover:-translate-y-0.5 hover:bg-wine-800"
            >
              {t.enroll}
            </Link>
          </div>
        </nav>

        {/* Mobile: Botão de idioma sempre acessível + Menu */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2 lg:hidden">
          <LanguageSwitcher
            locale={locale}
            setLocale={setLocale}
            ariaLabel={t.languageAria}
          />
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-full p-2 text-wine-900 transition-colors hover:bg-cream-100"
            aria-label={open ? t.closeMenu : t.openMenu}
            aria-expanded={open}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Menu Mobile */}
      <div
        className={cn("fx-collapse lg:hidden", open && "is-open")}
        inert={!open}
      >
          <div
            className={cn(
              "overflow-hidden bg-white/95 backdrop-blur-xl",
              open && "border-t border-cream-200 shadow-lg"
            )}
          >
            <nav className="flex flex-col gap-1 px-4 pb-5 pt-3">
              {navItems.map((item) => {
                const isActive = item.match !== "" && pathname === item.match;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "rounded-xl px-4 py-2.5 font-sans text-xs font-semibold tracking-[0.12em] uppercase transition-colors",
                      isActive
                        ? "bg-cream-100 text-wine-900"
                        : "text-ink-700 hover:bg-cream-50 hover:text-wine-900"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-cream-200 pt-3.5">
                <Link
                  href="/inscricao"
                  onClick={() => setOpen(false)}
                  className="rounded-full bg-wine-900 px-4 py-2.5 text-center font-sans text-[11px] font-semibold tracking-[0.12em] text-cream-50 uppercase transition-colors hover:bg-wine-800"
                >
                  {t.enroll}
                </Link>
                <Link
                  href="/entrar"
                  onClick={() => setOpen(false)}
                  className="rounded-full border border-wine-900/25 bg-cream-50 px-4 py-2.5 text-center font-sans text-[11px] font-semibold tracking-[0.12em] text-wine-900 uppercase transition-colors hover:bg-cream-200"
                >
                  {t.patientArea}
                </Link>
              </div>
            </nav>
          </div>
      </div>
    </header>
  );
}
