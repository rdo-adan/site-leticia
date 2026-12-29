"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  Bell,
  Menu,
  Search,
  Sparkles,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { PersonAvatar } from "@/components/panel/PersonAvatar";
import { LCMonogram } from "@/components/brand/LCMonogram";
import { cn } from "@/lib/utils";
import "./panel-shell.css";

export interface PanelNavItem<T extends string> {
  id: T;
  label: string;
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  count?: number;
  /** Pendências: destacam o número na barra lateral. */
  alerts?: number;
}

export interface PanelNavGroup<T extends string> {
  label: string;
  items: PanelNavItem<T>[];
}

export interface PanelAlert {
  label: string;
  onOpen: () => void;
}

export interface PanelPerson {
  key: string;
  label: string;
  hint: string;
  /** Texto extra em que a busca também procura (e-mail, plano...). */
  keywords: string;
  onOpen: () => void;
}

/** Textos da moldura; o painel do paciente passa a versão do idioma escolhido. */
export interface PanelLabels {
  loading: string;
  menu: string;
  sections: string;
  openMenu: string;
  closeMenu: string;
  alerts: string;
  noAlerts: string;
  account: string;
}

const LABELS_PT: PanelLabels = {
  loading: "Verificando credenciais...",
  menu: "Menu do painel",
  sections: "Seções do painel",
  openMenu: "Abrir menu",
  closeMenu: "Fechar menu",
  alerts: "Avisos",
  noAlerts: "Nenhuma pendência agora.",
  account: "Minha conta",
};

interface PanelShellProps<T extends string> {
  groups: PanelNavGroup<T>[];
  activeTab: T;
  onSelectTab: (tab: T) => void;
  /** Nome abaixo do logo, na barra lateral. */
  panelName: string;
  /** Com esta lista, o topo mostra a busca (Ctrl/⌘ + K) por pessoas e seções. */
  searchPeople?: PanelPerson[];
  /** Itens à direita no topo, antes do sino. */
  topExtra?: ReactNode;
  alerts: PanelAlert[];
  user: { initials: string; name: string; email: string; photoUrl?: string | null };
  onOpenAccount?: () => void;
  /** Rodapé da barra lateral: resumo e links (use a classe "pnl-nav-item"). */
  sidebarFooter: ReactNode;
  /** Esconde o chat de dúvidas do site público. */
  hideSiteChat?: boolean;
  labels?: PanelLabels;
  saveNotice?: string | null;
  errorNotice?: string | null;
  /** Botões à direita do título da seção. */
  actions?: ReactNode;
  children: ReactNode;
}

/** Texto sem acento e em minúsculas, para "noticias" achar "Notícias". */
function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Tela de carregamento com o mesmo fundo do painel (evita piscar o site). */
export function PanelShellLoading({ label = LABELS_PT.loading }: { label?: string }) {
  return (
    <div className="pnl-shell flex items-center justify-center" role="status">
      <div className="pnl-backdrop" aria-hidden="true" />
      <p className="relative text-sm text-cream-50">{label}</p>
    </div>
  );
}

export function PanelShell<T extends string>({
  groups,
  activeTab,
  onSelectTab,
  panelName,
  searchPeople,
  topExtra,
  alerts,
  user,
  onOpenAccount,
  sidebarFooter,
  hideSiteChat,
  labels = LABELS_PT,
  saveNotice,
  errorNotice,
  actions,
  children,
}: PanelShellProps<T>) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);

  const active = groups.flatMap((g) => g.items).find((i) => i.id === activeTab);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  // Menu do celular: trava a rolagem do fundo, foca o "fechar" e sai com Esc.
  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };
    // Se a janela crescer para o formato de computador, o menu deixa de ser gaveta.
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => wide.matches && setMenuOpen(false);
    document.addEventListener("keydown", onKeyDown);
    wide.addEventListener("change", onWide);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      wide.removeEventListener("change", onWide);
    };
  }, [menuOpen, closeMenu]);

  // A pílula de vidro acompanha a seção aberta.
  useLayoutEffect(() => {
    const place = () => {
      const el = navRef.current?.querySelector<HTMLElement>("[aria-current='page']");
      const pill = pillRef.current;
      if (!el || !pill) return;
      pill.style.setProperty("--pill-y", `${el.offsetTop}px`);
      pill.style.setProperty("--pill-h", `${el.offsetHeight}px`);
    };
    place();
    const observer = new ResizeObserver(place);
    if (navRef.current) observer.observe(navRef.current);
    document.fonts?.ready.then(place).catch(() => {});
    return () => observer.disconnect();
  }, [activeTab]);

  const userDetails = (
    <>
      <PersonAvatar
        photoUrl={user.photoUrl}
        initials={user.initials}
        className="h-[2.4rem] w-[2.4rem] text-xs"
      />
      <span className="hidden max-w-44 xl:block">
        <span className="block truncate text-xs font-semibold text-white">{user.name}</span>
        <span className="block truncate text-[11px] text-cream-100/80">{user.email}</span>
      </span>
    </>
  );

  return (
    <div className="pnl-shell" data-hide-chat={hideSiteChat || undefined}>
      <div className="pnl-backdrop" aria-hidden="true" />

      <div className="pnl-layout">
        <div
          className={cn("pnl-scrim", menuOpen && "is-open")}
          onClick={closeMenu}
          aria-hidden="true"
        />
        <aside
          id="pnl-sidebar"
          aria-label={labels.menu}
          className={cn("pnl-sidebar", menuOpen && "is-open")}
        >
          <div className="flex items-center gap-3 px-4 pt-4 pb-2">
            <span
              aria-hidden="true"
              className="flex h-10 w-12 shrink-0 items-center justify-center rounded-xl bg-cream-50 px-1"
            >
              <LCMonogram tone="wine" weight={10} className="h-7 w-10" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-white">
                Letícia Cabeça
              </span>
              <span className="block text-[11px] text-cream-100/80">{panelName}</span>
            </span>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeMenu}
              aria-label={labels.closeMenu}
              className="pnl-icon-btn pnl-mobile-only"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav ref={navRef} className="pnl-nav" aria-label={labels.sections}>
            <span ref={pillRef} className="pnl-nav-pill" aria-hidden="true" />
            {groups.map((group) => (
              <div key={group.label} role="group" aria-label={group.label}>
                <p className="pnl-nav-group" aria-hidden="true">
                  {group.label}
                </p>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const badge = item.alerts || item.count;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={item.id === activeTab ? "page" : undefined}
                      onClick={() => {
                        if (menuOpen) closeMenu();
                        onSelectTab(item.id);
                      }}
                      className="pnl-nav-item"
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                      {badge ? (
                        <span className={cn("pnl-badge", item.alerts && "is-alert")}>
                          {badge}
                          {item.alerts ? <span className="sr-only"> pendência(s)</span> : null}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="border-t border-white/15 p-2.5">
            {sidebarFooter}
          </div>
        </aside>

        <div className="pnl-main">
          <div className="pnl-top">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={labels.openMenu}
              aria-expanded={menuOpen}
              aria-controls="pnl-sidebar"
              className="pnl-icon-btn pnl-mobile-only"
            >
              <Menu className="h-5 w-5" />
            </button>

            {searchPeople ? (
              <PanelSearch groups={groups} people={searchPeople} onSelectTab={onSelectTab} />
            ) : (
              <p className="min-w-0 truncate pl-2 text-sm font-semibold text-white max-sm:sr-only">
                {panelName}
              </p>
            )}

            <div className="ml-auto flex shrink-0 items-center gap-2">
              {topExtra}
              <PanelAlerts alerts={alerts} labels={labels} />
              {onOpenAccount ? (
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="flex items-center gap-2.5 rounded-full text-left xl:pr-2"
                >
                  <span className="sr-only">{labels.account}</span>
                  {userDetails}
                </button>
              ) : (
                <div className="flex items-center gap-2.5 xl:pr-2">{userDetails}</div>
              )}
            </div>
          </div>

          <div className="pnl-panel">
            <div key={activeTab} className="pnl-view">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-wine-950 sm:text-[1.75rem]">
                    {active?.title}
                  </h1>
                  {active?.subtitle && (
                    <p className="mt-1 max-w-2xl text-[13px] text-ink-900/85">
                      {active.subtitle}
                    </p>
                  )}
                </div>
                {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
              </div>
              {children}
            </div>
          </div>
        </div>
      </div>

      <div aria-live="polite" role="status">
        {saveNotice && (
          <div className="pnl-toast flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-semibold text-emerald-900 shadow-2xl">
            <Sparkles className="h-4 w-4 shrink-0 text-emerald-700" />
            {saveNotice}
          </div>
        )}
      </div>
      <div role="alert">
        {errorNotice && (
          <div className="pnl-toast flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-900 shadow-2xl">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
            {errorNotice}
          </div>
        )}
      </div>
    </div>
  );
}

/** Fecha um menu suspenso ao clicar ou levar o foco para fora dele. */
function useDismiss(open: boolean, onDismiss: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onOutside = (e: Event) => {
      if (e.target instanceof Node && !ref.current?.contains(e.target)) onDismiss();
    };
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("focusin", onOutside);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("focusin", onOutside);
    };
  }, [open, onDismiss]);
  return ref;
}

/** Busca do topo (Ctrl/⌘ + K): leva a uma seção ou a um paciente. */
function PanelSearch<T extends string>({
  groups,
  people,
  onSelectTab,
}: Pick<PanelShellProps<T>, "groups" | "onSelectTab"> & { people: PanelPerson[] }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dismiss = useCallback(() => setOpen(false), []);
  const boxRef = useDismiss(open, dismiss);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const results = useMemo(() => {
    const q = normalize(query.trim());
    const sections = groups
      .flatMap((g) => g.items)
      .filter((i) => !q || normalize(`${i.label} ${i.title}`).includes(q))
      .map((i) => ({
        key: `s-${i.id}`,
        icon: i.icon,
        label: i.label,
        hint: "Seção",
        run: () => onSelectTab(i.id),
      }));
    const found = q
      ? people
          .filter((p) => normalize(`${p.label} ${p.hint} ${p.keywords}`).includes(q))
          .slice(0, 6)
          .map((p) => ({
            key: `p-${p.key}`,
            icon: User,
            label: p.label,
            hint: p.hint,
            run: p.onOpen,
          }))
      : [];
    return [...found, ...sections];
  }, [query, groups, people, onSelectTab]);

  const choose = (index: number) => {
    const item = results[index];
    if (!item) return;
    item.run();
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open) choose(cursor);
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && results.length > 0) {
      e.preventDefault();
      setOpen(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      setCursor((c) => (c + step + results.length) % results.length);
    }
  };

  const activeKey = open ? results[cursor]?.key : undefined;

  // Com o teclado, o item escolhido precisa continuar visível na lista.
  useEffect(() => {
    if (activeKey) {
      document.getElementById(`pnl-opt-${activeKey}`)?.scrollIntoView({ block: "nearest" });
    }
  }, [activeKey]);

  return (
    <div ref={boxRef} className="relative min-w-0 flex-1 sm:max-w-md">
      <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-cream-100/80" />
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Buscar pacientes e seções"
        aria-expanded={open}
        aria-controls="pnl-search-list"
        aria-autocomplete="list"
        aria-activedescendant={activeKey ? `pnl-opt-${activeKey}` : undefined}
        autoComplete="off"
        value={query}
        placeholder="Buscar pacientes e seções"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setCursor(0);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className="pnl-search"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md bg-white/15 px-1.5 py-0.5 font-sans text-[10px] text-cream-50 sm:block">
        Ctrl K
      </kbd>
      {open && (
        <div className="pnl-popover top-[calc(100%+0.6rem)] right-0 left-0">
          <div
            id="pnl-search-list"
            role="listbox"
            aria-label="Resultados"
            className="max-h-80 overflow-y-auto p-1.5"
          >
            {results.map((r, index) => {
              const Icon = r.icon;
              return (
                <button
                  key={r.key}
                  id={`pnl-opt-${r.key}`}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={index === cursor}
                  onClick={() => choose(index)}
                  className="pnl-option"
                >
                  <Icon className="h-4 w-4 shrink-0 text-wine-700" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate font-medium">{r.label}</span>
                  <span className="text-[11px] text-ink-700">{r.hint}</span>
                </button>
              );
            })}
          </div>
          {results.length === 0 && (
            <p className="px-4 pb-4 text-[13px] text-ink-700">Nada encontrado.</p>
          )}
        </div>
      )}
    </div>
  );
}

/** Sino com as pendências da pessoa. */
function PanelAlerts({ alerts, labels }: { alerts: PanelAlert[]; labels: PanelLabels }) {
  const [open, setOpen] = useState(false);
  const dismiss = useCallback(() => setOpen(false), []);
  const boxRef = useDismiss(open, dismiss);
  const buttonRef = useRef<HTMLButtonElement>(null);

  return (
    <div
      ref={boxRef}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          buttonRef.current?.focus();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={
          alerts.length > 0 ? `${labels.alerts}: ${alerts.length}` : labels.alerts
        }
        className="pnl-icon-btn"
      >
        <Bell className="h-4 w-4" />
        {alerts.length > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-cream-200 px-1 text-[10px] font-bold text-wine-950"
          >
            {alerts.length}
          </span>
        )}
      </button>
      {open && (
        <div className="pnl-popover top-[calc(100%+0.8rem)] right-0 w-72 max-w-[calc(100vw-2.5rem)] p-1.5">
          {alerts.length === 0 ? (
            <p className="px-3 py-3 text-[13px] text-ink-700">{labels.noAlerts}</p>
          ) : (
            alerts.map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  a.onOpen();
                }}
                className="pnl-option font-medium"
              >
                <Bell className="h-4 w-4 shrink-0 text-wine-700" aria-hidden="true" />
                {a.label}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
