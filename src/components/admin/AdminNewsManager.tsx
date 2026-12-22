"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Globe,
  Megaphone,
  Pin,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { StudioColorField } from "@/components/admin/StudioColorField";
import { resolveStudioTheme, THEME_BASE_COLORS } from "@/lib/studio-colors";
import {
  DEFAULT_NEWS_FEED,
  fetchStudioSetting,
  saveStudioSetting,
  STUDIO_COVER_PRESETS,
  STUDIO_THEMES,
  type NewsCategory,
  type NewsEffectStyle,
  type NewsFeedState,
  type NewsPostItem,
  type StudioThemeId,
} from "@/lib/studio-store";
import { cn } from "@/lib/utils";

const THEME_PRESETS = (Object.keys(STUDIO_THEMES) as StudioThemeId[]).map((id) => ({
  id,
  label: STUDIO_THEMES[id].label,
  colors: THEME_BASE_COLORS[id],
}));

const CATEGORIES: Array<{ id: NewsCategory; label: string }> = [
  { id: "novidade", label: "Novidade" },
  { id: "material", label: "Material Novo" },
  { id: "agenda", label: "Agenda Aberta" },
  { id: "ciencia", label: "Ciência & Bioquímica" },
  { id: "promocao", label: "Promoção / Cupom" },
  { id: "evento", label: "Evento / Live" },
];

const EFFECTS: Array<{ id: NewsEffectStyle; label: string; desc: string }> = [
  { id: "aurora", label: "Brilho Aurora", desc: "Halo luminoso animado" },
  { id: "glass3d", label: "Vidro 3D", desc: "Reflexo translúcido + profundidade" },
  { id: "pulse", label: "Pulso Destaque", desc: "Selo pulsante chamativo" },
  { id: "ribbon", label: "Fita Lançamento", desc: "Faixa diagonal editorial" },
  { id: "minimal", label: "Editorial Limpo", desc: "Clássico sofisticado" },
];

const CTA_PRESETS: Array<{ label: string; href: string }> = [
  { label: "Ir para Inscrição / Planos", href: "/inscricao" },
  { label: "Ir para Materiais & Loja", href: "/materiais" },
  { label: "Ir para Área do Paciente", href: "/paciente" },
  { label: "Ir para Quem Sou Eu", href: "/quem-sou-eu" },
  { label: "Ir para Contato", href: "/contato" },
];

function createBlankPost(): NewsPostItem {
  return {
    id: `news-${Date.now().toString(36)}`,
    title: "",
    subtitle: "",
    body: "",
    bullets: [],
    category: "novidade",
    badgeText: "Novidade",
    theme: "wine",
    effect: "aurora",
    coverImageUrl: "/images/studio/hero-leticia.webp",
    ctaLabel: "Saiba mais",
    ctaHref: "/inscricao",
    pinned: false,
    isPublished: true,
    publishedAt: new Date().toISOString().slice(0, 10),
  };
}

interface AdminNewsManagerProps {
  onFlashSuccess: (msg: string) => void;
  onFlashError?: (msg: string) => void;
}

export function AdminNewsManager({ onFlashSuccess,
  onFlashError }: AdminNewsManagerProps) {
  const [feed, setFeed] = useState<NewsFeedState>(DEFAULT_NEWS_FEED);
  const [draft, setDraft] = useState<NewsPostItem>(createBlankPost);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bulletInput, setBulletInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [translating, setTranslating] = useState(false);
  const [showTranslations, setShowTranslations] = useState(false);

  const runTranslateRequest = async (payload: {
    title?: string;
    subtitle?: string;
    body?: string;
    bullets?: string[];
    badgeText?: string;
    ctaLabel?: string;
  }) => {
    try {
      const res = await fetch("/api/admin/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        ok?: boolean;
        translations?: NewsPostItem["translations"];
      };
      return data.ok ? (data.translations ?? null) : null;
    } catch {
      return null;
    }
  };

  const handleManualTranslateDraft = async () => {
    if (draft.title.trim().length < 2) return;
    setTranslating(true);
    const tr = await runTranslateRequest({
      title: draft.title.trim(),
      subtitle: draft.subtitle.trim(),
      body: draft.body.trim(),
      bullets: draft.bullets.filter((b) => b.trim().length > 0),
      badgeText: draft.badgeText.trim(),
      ctaLabel: draft.ctaLabel.trim(),
    });
    setTranslating(false);
    if (tr) {
      setDraft((d) => ({ ...d, translations: tr }));
      setShowTranslations(true);
      onFlashSuccess("Traduções automáticas (EN + ES) geradas com sucesso!");
    }
  };

  const handleTranslateAllExisting = async () => {
    setTranslating(true);
    const updatedItems: NewsPostItem[] = [];
    for (const item of feed.items) {
      const tr = await runTranslateRequest({
        title: item.title,
        subtitle: item.subtitle,
        body: item.body,
        bullets: item.bullets,
        badgeText: item.badgeText,
        ctaLabel: item.ctaLabel,
      });
      updatedItems.push(tr ? { ...item, translations: tr } : item);
    }
    setTranslating(false);
    await persistFeed(
      { ...feed, items: updatedItems },
      "Todas as notícias foram traduzidas automaticamente para Inglês e Espanhol!"
    );
  };

  useEffect(() => {
    fetchStudioSetting<NewsFeedState>("news_feed", DEFAULT_NEWS_FEED).then(
      (res) => {
        if (res?.config && Array.isArray(res?.items)) {
          setFeed(res);
        }
      }
    );
  }, []);

  const persistFeed = async (next: NewsFeedState, msg: string) => {
    setSaving(true);
    setFeed(next);
    const res = await saveStudioSetting("news_feed", next);
    setSaving(false);
    if (!res.ok) {
      onFlashError?.("Não foi possível salvar no servidor. Confira a conexão e tente de novo.");
      return;
    }
    onFlashSuccess(msg);
  };

  const handleSaveConfig = async () => {
    setTranslating(true);
    const tr = await runTranslateRequest({
      badgeText: feed.config.eyebrow,
      title: feed.config.heading,
      subtitle: feed.config.subheading,
    });
    setTranslating(false);
    const nextFeed: NewsFeedState = {
      ...feed,
      config: {
        ...feed.config,
        translations: tr
          ? {
              "en-US": {
                eyebrow: tr["en-US"]?.badgeText,
                heading: tr["en-US"]?.title,
                subheading: tr["en-US"]?.subtitle,
              },
              "es-ES": {
                eyebrow: tr["es-ES"]?.badgeText,
                heading: tr["es-ES"]?.title,
                subheading: tr["es-ES"]?.subtitle,
              },
            }
          : feed.config.translations,
      },
    };
    await persistFeed(
      nextFeed,
      "Configurações e traduções (PT/EN/ES) do Painel da Home atualizadas!"
    );
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.title.trim().length < 3) return;

    const cleanBullets = draft.bullets.filter((b) => b.trim().length > 0);
    let resolvedTranslations = draft.translations;

    if (autoTranslate) {
      setTranslating(true);
      const tr = await runTranslateRequest({
        title: draft.title.trim(),
        subtitle: draft.subtitle.trim(),
        body: draft.body.trim(),
        bullets: cleanBullets,
        badgeText: draft.badgeText.trim(),
        ctaLabel: draft.ctaLabel.trim(),
      });
      setTranslating(false);
      if (tr) {
        resolvedTranslations = tr;
      }
    }

    const finalized: NewsPostItem = {
      ...draft,
      title: draft.title.trim(),
      subtitle: draft.subtitle.trim(),
      body: draft.body.trim(),
      bullets: cleanBullets,
      translations: resolvedTranslations,
    };

    const nextItems = editingId
      ? feed.items.map((item) => (item.id === editingId ? finalized : item))
      : [finalized, ...feed.items];

    await persistFeed(
      { ...feed, items: nextItems },
      editingId
        ? `Notícia "${finalized.title}" atualizada em PT, EN e ES na Home!`
        : `Notícia "${finalized.title}" publicada e traduzida (PT/EN/ES) na Home!`
    );

    setDraft(createBlankPost());
    setEditingId(null);
    setShowTranslations(false);
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= feed.items.length) return;
    const copy = [...feed.items];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    await persistFeed({ ...feed, items: copy }, "Ordem das notícias atualizada.");
  };

  const handleTogglePin = async (id: string) => {
    const next = feed.items.map((x) =>
      x.id === id ? { ...x, pinned: !x.pinned } : x
    );
    await persistFeed({ ...feed, items: next }, "Destaque fixado atualizado.");
  };

  const handleTogglePublish = async (id: string) => {
    const next = feed.items.map((x) =>
      x.id === id ? { ...x, isPublished: !x.isPublished } : x
    );
    await persistFeed({ ...feed, items: next }, "Status da notícia atualizado.");
  };

  const handleDuplicate = async (item: NewsPostItem) => {
    const clone: NewsPostItem = {
      ...item,
      id: `news-${Date.now().toString(36)}`,
      title: `${item.title} (Cópia)`,
      pinned: false,
    };
    await persistFeed(
      { ...feed, items: [clone, ...feed.items] },
      "Notícia duplicada!"
    );
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Remover esta notícia do painel da Home?")) return;
    await persistFeed(
      { ...feed, items: feed.items.filter((x) => x.id !== id) },
      "Notícia removida."
    );
  };

  const previewTheme = resolveStudioTheme(draft);

  return (
    <div className="space-y-6">
      {/* 1. CONTROLE GLOBAL DO ROLLERCOASTER DA HOMEPAGE */}
      <div className="rounded-[26px] border border-wine-900/15 bg-gradient-to-br from-white via-cream-50 to-cream-100/70 p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-3xl font-medium text-wine-900">
              <Megaphone className="h-6 w-6 text-wine-700" />
              Painel Rollercoaster de Novidades (Home Page)
            </h2>
            <p className="mt-0.5 text-xs text-ink-500">
              Controle o estilo de movimento, velocidade, efeitos visuais e exibição automática de novos materiais na página inicial.
            </p>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveConfig}
            className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-5 py-2.5 font-sans text-[10px] font-bold tracking-[0.12em] text-cream-50 uppercase shadow-soft hover:bg-wine-800"
          >
            <Save className="h-3.5 w-3.5" />
            Salvar Configs do Painel
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-cream-300 bg-white p-3.5">
            <label className="text-[10px] font-bold text-ink-500 uppercase">
              Estilo Visual do Painel
            </label>
            <select
              value={feed.config.animationStyle}
              onChange={(e) =>
                setFeed((f) => ({
                  ...f,
                  config: {
                    ...f.config,
                    animationStyle: e.target.value as NewsFeedState["config"]["animationStyle"],
                  },
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-cream-300 bg-cream-50/60 px-3 py-2 text-xs font-semibold text-wine-900"
            >
              <option value="editorial_carousel">Destaque Editorial + Pilha em Vidro (Recomendado)</option>
              <option value="magazine_grid">Grade Magazine Interativa (3 colunas)</option>
              <option value="rollercoaster3d">Rollercoaster 3D + Perspectiva</option>
            </select>
          </div>

          <div className="rounded-2xl border border-cream-300 bg-white p-3.5">
            <label className="text-[10px] font-bold text-ink-500 uppercase">
              Velocidade / Autoplay
            </label>
            <select
              value={feed.config.speed}
              onChange={(e) =>
                setFeed((f) => ({
                  ...f,
                  config: {
                    ...f.config,
                    speed: e.target.value as NewsFeedState["config"]["speed"],
                  },
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-cream-300 bg-cream-50/60 px-3 py-2 text-xs font-semibold text-wine-900"
            >
              <option value="slow">Lento (8s por card)</option>
              <option value="medium">Médio (5s por card)</option>
              <option value="dynamic">Dinâmico (3.5s por card)</option>
              <option value="manual">Manual (sem avançar sozinho)</option>
            </select>
          </div>

          <div className="flex flex-col justify-center gap-2 rounded-2xl border border-cream-300 bg-white p-3.5 text-xs">
            <label className="flex items-center gap-2 font-semibold text-wine-900">
              <input
                type="checkbox"
                checked={feed.config.enabled}
                onChange={(e) =>
                  setFeed((f) => ({
                    ...f,
                    config: { ...f.config, enabled: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-wine-900"
              />
              Exibir painel na Home Page
            </label>
            <label className="flex items-center gap-2 font-semibold text-wine-900">
              <input
                type="checkbox"
                checked={feed.config.showTickerMarquee}
                onChange={(e) =>
                  setFeed((f) => ({
                    ...f,
                    config: { ...f.config, showTickerMarquee: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-wine-900"
              />
              Faixa deslizante (Marquee)
            </label>
          </div>

          <div className="flex flex-col justify-center rounded-2xl border border-emerald-700/20 bg-emerald-50/60 p-3.5 text-xs">
            <label className="flex items-start gap-2 font-semibold text-emerald-950">
              <input
                type="checkbox"
                checked={feed.config.autoIncludeMaterials}
                onChange={(e) =>
                  setFeed((f) => ({
                    ...f,
                    config: {
                      ...f.config,
                      autoIncludeMaterials: e.target.checked,
                    },
                  }))
                }
                className="mt-0.5 h-4 w-4 accent-emerald-800"
              />
              <span>
                Incluir automaticamente materiais novos criados na aba Materiais
              </span>
            </label>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={feed.config.eyebrow}
            onChange={(e) =>
              setFeed((f) => ({
                ...f,
                config: { ...f.config, eyebrow: e.target.value },
              }))
            }
            placeholder="Sobretítulo (Eyebrow)"
            className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs font-semibold text-wine-900"
          />
          <input
            type="text"
            value={feed.config.heading}
            onChange={(e) =>
              setFeed((f) => ({
                ...f,
                config: { ...f.config, heading: e.target.value },
              }))
            }
            placeholder="Título principal da seção na Home"
            className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs font-semibold text-wine-900"
          />
          <input
            type="text"
            value={feed.config.subheading}
            onChange={(e) =>
              setFeed((f) => ({
                ...f,
                config: { ...f.config, subheading: e.target.value },
              }))
            }
            placeholder="Subtítulo descritivo"
            className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
          />
        </div>
      </div>

      {/* 2. CRIADOR / EDITOR DE NOTÍCIAS + PREVIEW + LISTA */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSavePost}
          className="space-y-4 rounded-[26px] bg-white p-6 shadow-card lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-2xl font-medium text-wine-900">
              {editingId ? "Editando Notícia" : "Criar Nova Notícia / Novidade"}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setDraft(createBlankPost());
                  setEditingId(null);
                }}
                className="rounded-full border border-cream-300 px-3 py-1 text-[10px] font-bold text-ink-700 uppercase"
              >
                + Nova
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-wine-900">
                Título da Novidade *
              </label>
              <input
                type="text"
                required
                value={draft.title}
                onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                placeholder="Ex.: Novo E-book de Lanches Proteicos já disponível!"
                className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50/40 px-3.5 py-2.5 text-sm font-semibold text-wine-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-wine-900">
                Subtítulo / Chamada curta *
              </label>
              <input
                type="text"
                required
                value={draft.subtitle}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, subtitle: e.target.value }))
                }
                placeholder="Resumo atrativo que aparece no card da Home..."
                className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50/40 px-3.5 py-2 text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-wine-900">
                Conteúdo Completo (ao clicar no card)
              </label>
              <textarea
                rows={3}
                value={draft.body}
                onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))}
                placeholder="Detalhes completos da novidade, datas, instruções ou bastidores científicos..."
                className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50/40 px-3.5 py-2 text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-wine-900">
                Categoria
              </label>
              <select
                value={draft.category}
                onChange={(e) => {
                  const cat = e.target.value as NewsCategory;
                  const label =
                    CATEGORIES.find((c) => c.id === cat)?.label ?? "Novidade";
                  setDraft((d) => ({ ...d, category: cat, badgeText: label }));
                }}
                className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-wine-900">
                Texto do Selo (Badge)
              </label>
              <input
                type="text"
                value={draft.badgeText}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, badgeText: e.target.value }))
                }
                className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <StudioColorField
                label="Cores do card"
                presets={THEME_PRESETS}
                preset={draft.theme}
                customColors={draft.customColors}
                onPreset={(theme) =>
                  setDraft((d) => ({ ...d, theme, customColors: undefined }))
                }
                onCustom={(customColors) => setDraft((d) => ({ ...d, customColors }))}
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-wine-900">
                Efeito Especial de Destaque
              </label>
              <select
                value={draft.effect}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    effect: e.target.value as NewsEffectStyle,
                  }))
                }
                className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
              >
                {EFFECTS.map((ef) => (
                  <option key={ef.id} value={ef.id}>
                    {ef.label} — {ef.desc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-wine-900">
                Imagem de Capa
              </label>
              <select
                value={
                  STUDIO_COVER_PRESETS.some(
                    (p) => p.url === (draft.coverImageUrl ?? "")
                  )
                    ? (draft.coverImageUrl ?? "")
                    : ""
                }
                onChange={(e) =>
                  setDraft((d) => ({ ...d, coverImageUrl: e.target.value }))
                }
                className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
              >
                {STUDIO_COVER_PRESETS.map((p) => (
                  <option key={p.label} value={p.url}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-wine-900">
                Data de Publicação
              </label>
              <input
                type="date"
                value={draft.publishedAt}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, publishedAt: e.target.value }))
                }
                className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-wine-900">
                Texto do Botão (CTA)
              </label>
              <input
                type="text"
                value={draft.ctaLabel}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, ctaLabel: e.target.value }))
                }
                placeholder="Ex.: Quero participar / Baixar agora"
                className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-wine-900">
                Link do Botão (Atalho ou URL)
              </label>
              <input
                type="text"
                list="news-cta-presets"
                value={draft.ctaHref}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, ctaHref: e.target.value }))
                }
                placeholder="/materiais ou https://..."
                className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
              />
              <datalist id="news-cta-presets">
                {CTA_PRESETS.map((p) => (
                  <option key={p.href} value={p.href}>
                    {p.label}
                  </option>
                ))}
              </datalist>
            </div>
          </div>

          {/* Tópicos da notícia */}
          <div>
            <label className="text-[11px] font-bold text-wine-900">
              Pontos de Destaque (Bullets dentro do modal de leitura)
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={bulletInput}
                onChange={(e) => setBulletInput(e.target.value)}
                placeholder="Ex.: 100% online com acesso imediato"
                className="flex-1 rounded-xl border border-cream-300 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!bulletInput.trim()) return;
                  setDraft((d) => ({
                    ...d,
                    bullets: [...d.bullets, bulletInput.trim()],
                  }));
                  setBulletInput("");
                }}
                className="rounded-xl bg-wine-900 px-3 py-2 text-xs font-bold text-cream-50"
              >
                + Ponto
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {draft.bullets.map((b, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 rounded-full border border-cream-300 bg-cream-50 px-3 py-1 text-[11px]"
                >
                  {b}
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        bullets: d.bullets.filter((_, j) => j !== i),
                      }))
                    }
                    className="text-red-600"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* TRADUÇÃO AUTOMÁTICA MULTI-IDIOMA (PT -> EN & ES) */}
          <div className="rounded-2xl border border-emerald-700/20 bg-emerald-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-emerald-950">
                <input
                  type="checkbox"
                  checked={autoTranslate}
                  onChange={(e) => setAutoTranslate(e.target.checked)}
                  className="h-4 w-4 accent-emerald-800"
                />
                <Globe className="h-4 w-4 text-emerald-700" />
                Traduzir automaticamente para Inglês (EN) e Espanhol (ES) ao publicar
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={translating || draft.title.trim().length < 2}
                  onClick={handleManualTranslateDraft}
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-800/30 bg-white px-3 py-1 font-sans text-[10px] font-bold text-emerald-900 uppercase hover:bg-emerald-100 disabled:opacity-50"
                >
                  <RefreshCw className={cn("h-3 w-3", translating && "animate-spin")} />
                  {translating ? "Traduzindo..." : "Pré-traduzir agora"}
                </button>
                {draft.translations && (
                  <button
                    type="button"
                    onClick={() => setShowTranslations((v) => !v)}
                    className="text-[10.5px] font-bold text-wine-900 underline"
                  >
                    {showTranslations ? "Ocultar EN/ES" : "Revisar EN/ES"}
                  </button>
                )}
              </div>
            </div>

            {showTranslations && draft.translations && (
              <div className="mt-3 grid gap-3 border-t border-emerald-700/15 pt-3 sm:grid-cols-2">
                {(["en-US", "es-ES"] as const).map((lang) => (
                  <div key={lang} className="space-y-1.5 rounded-xl bg-white p-3">
                    <p className="font-sans text-[10px] font-bold text-wine-900 uppercase">
                      {lang === "en-US" ? "English (EN-US)" : "Español (ES-ES)"}
                    </p>
                    <input
                      type="text"
                      value={draft.translations?.[lang]?.title ?? ""}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          translations: {
                            ...d.translations,
                            [lang]: {
                              ...d.translations?.[lang],
                              title: e.target.value,
                            },
                          },
                        }))
                      }
                      placeholder="Título traduzido"
                      className="w-full rounded-lg border border-cream-300 px-2.5 py-1.5 text-xs font-semibold"
                    />
                    <input
                      type="text"
                      value={draft.translations?.[lang]?.subtitle ?? ""}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          translations: {
                            ...d.translations,
                            [lang]: {
                              ...d.translations?.[lang],
                              subtitle: e.target.value,
                            },
                          },
                        }))
                      }
                      placeholder="Subtítulo traduzido"
                      className="w-full rounded-lg border border-cream-300 px-2.5 py-1.5 text-[11px]"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-wine-900">
              <input
                type="checkbox"
                checked={draft.pinned}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, pinned: e.target.checked }))
                }
                className="h-4 w-4 accent-wine-900"
              />
              Fixar como destaque principal (Pin)
            </label>

            <button
              type="submit"
              disabled={saving || translating}
              className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-6 py-2.5 font-sans text-xs font-bold tracking-[0.12em] text-cream-50 uppercase hover:bg-wine-800 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {translating
                ? "Traduzindo (EN/ES)..."
                : editingId
                  ? "Salvar Notícia"
                  : "Publicar na Home"}
            </button>
          </div>
        </form>

        {/* COLUNA DIREITA: PREVIEW + LISTA DE NOTÍCIAS */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-[26px] bg-white p-5 shadow-card">
            <p className="font-sans text-[10px] font-bold tracking-[0.14em] text-ink-500 uppercase">
              Prévia do Card no Rollercoaster
            </p>
            <div
              className={cn(
                "relative mt-3 overflow-hidden rounded-[24px] border p-5 shadow-soft",
                previewTheme.cardClass
              )}
              style={previewTheme.cardStyle}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-sans text-[9.5px] font-bold uppercase",
                    previewTheme.badgeClass
                  )}
                  style={previewTheme.badgeStyle}
                >
                  <Sparkles className="h-3 w-3" />
                  {draft.badgeText || "Novidade"}
                </span>
                {draft.pinned && (
                  <span className="rounded-full bg-amber-300/90 px-2 py-0.5 text-[9px] font-bold text-ink-900 uppercase">
                    Destaque
                  </span>
                )}
              </div>
              <h4 className="mt-3 font-display text-2xl font-medium leading-tight">
                {draft.title || "Título da sua novidade aqui"}
              </h4>
              <p className={cn("mt-2 text-xs leading-relaxed", previewTheme.textMutedClass)}>
                {draft.subtitle ||
                  "Chamada editorial com efeito interativo que aparece para os visitantes da Home."}
              </p>
              <span
                className={cn(
                  "mt-4 inline-flex rounded-full px-4 py-2 font-sans text-[10px] font-bold uppercase",
                  previewTheme.buttonClass
                )}
                style={previewTheme.buttonStyle}
              >
                {draft.ctaLabel || "Saiba mais"}
              </span>
            </div>
          </div>

          <div className="rounded-[26px] bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-2xl font-medium text-wine-900">
                Notícias Publicadas ({feed.items.length})
              </h3>
              <button
                type="button"
                disabled={translating}
                onClick={handleTranslateAllExisting}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-700/25 bg-emerald-50 px-3 py-1 font-sans text-[9.5px] font-bold text-emerald-900 uppercase hover:bg-emerald-100 disabled:opacity-50"
              >
                <Globe className="h-3 w-3" />
                {translating ? "Traduzindo..." : "Traduzir todas (EN/ES)"}
              </button>
            </div>
            <div className="mt-3 max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
              {feed.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-cream-200 bg-cream-50/70 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor:
                              resolveStudioTheme(item).accentDot,
                          }}
                        />
                        <span className="text-[9.5px] font-bold text-wine-700 uppercase">
                          {item.badgeText}
                        </span>
                        {item.translations?.["en-US"]?.title &&
                          item.translations?.["es-ES"]?.title && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[8.5px] font-bold text-emerald-900 uppercase">
                              PT·EN·ES
                            </span>
                          )}
                        {item.pinned && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-900">
                            PIN
                          </span>
                        )}
                        {!item.isPublished && (
                          <span className="rounded bg-ink-200 px-1.5 py-0.5 text-[9px] font-bold text-ink-700">
                            OCULTA
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-xs font-bold text-wine-900">
                        {item.title}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => handleMove(idx, -1)}
                        disabled={idx === 0}
                        className="rounded p-1 text-ink-600 hover:bg-cream-200 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 1)}
                        disabled={idx === feed.items.length - 1}
                        className="rounded p-1 text-ink-600 hover:bg-cream-200 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Fixar"
                        onClick={() => handleTogglePin(item.id)}
                        className={cn(
                          "rounded p-1 hover:bg-cream-200",
                          item.pinned ? "text-amber-700" : "text-ink-500"
                        )}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Editar"
                        onClick={() => {
                          setDraft(item);
                          setEditingId(item.id);
                        }}
                        className="rounded p-1 text-wine-900 hover:bg-cream-200"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Duplicar"
                        onClick={() => handleDuplicate(item)}
                        className="rounded p-1 text-ink-600 hover:bg-cream-200"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Ocultar / Exibir"
                        onClick={() => handleTogglePublish(item.id)}
                        className="rounded p-1 text-ink-600 hover:bg-cream-200"
                      >
                        {item.isPublished ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        title="Excluir"
                        onClick={() => handleDelete(item.id)}
                        className="rounded p-1 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
