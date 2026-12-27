"use client";

import { useEffect, useState } from "react";
import {
  Award,
  BookOpen,
  CheckSquare,
  ClipboardList,
  Copy,
  Droplets,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Flame,
  Heart,
  Layers,
  Palette,
  Plane,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  Utensils,
} from "lucide-react";
import { StudioColorField } from "@/components/admin/StudioColorField";
import { resolveStudioTheme, THEME_BASE_COLORS } from "@/lib/studio-colors";
import { DEFAULT_MATERIALS, type MaterialItem } from "@/lib/materials-data";
import {
  fetchStudioSetting,
  saveStudioSetting,
  STUDIO_COVER_PRESETS,
  STUDIO_THEMES,
  type CustomMaterialsStudioPayload,
  type MaterialBlockKind,
  type MaterialContentBlock,
  type MaterialPricingMode,
  type MaterialSectionBlock,
  type RichCustomMaterial,
  type RichMaterialIcon,
  type StudioThemeId,
} from "@/lib/studio-store";
import { cn, formatBRL } from "@/lib/utils";

const THEME_PRESETS = (Object.keys(STUDIO_THEMES) as StudioThemeId[]).map((id) => ({
  id,
  label: STUDIO_THEMES[id].label,
  colors: THEME_BASE_COLORS[id],
}));

const ICON_OPTIONS: Array<{
  id: RichMaterialIcon;
  label: string;
  Icon: typeof Sparkles;
}> = [
  { id: "sparkles", label: "Destaque", Icon: Sparkles },
  { id: "book", label: "E-book", Icon: BookOpen },
  { id: "shopping", label: "Compras", Icon: ShoppingCart },
  { id: "utensils", label: "Receitas", Icon: Utensils },
  { id: "flame", label: "Metabolismo", Icon: Flame },
  { id: "heart", label: "Saúde", Icon: Heart },
  { id: "clipboard", label: "Checklist", Icon: ClipboardList },
  { id: "award", label: "Protocolo", Icon: Award },
  { id: "droplets", label: "Hidratação", Icon: Droplets },
  { id: "plane", label: "Viagens", Icon: Plane },
];

const BLOCK_KINDS: Array<{ kind: MaterialBlockKind; label: string }> = [
  { kind: "paragraph", label: "Parágrafo" },
  { kind: "bullets", label: "Lista de Tópicos" },
  { kind: "checklist", label: "Checklist Prático" },
  { kind: "tip_box", label: "Caixa Dica da Dra." },
  { kind: "warning_box", label: "Alerta Clínico" },
  { kind: "table_pairs", label: "Tabela (Chave: Valor)" },
];

function createEmptyBlock(kind: MaterialBlockKind = "paragraph"): MaterialContentBlock {
  return {
    id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind,
    heading: "",
    text: "",
    items: kind === "bullets" || kind === "checklist" || kind === "table_pairs" ? [""] : [],
    children: [],
  };
}

function createEmptySection(idx: number): MaterialSectionBlock {
  return {
    id: `sec-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
    title: `Seção ${idx + 1}`,
    subtitle: "",
    blocks: [createEmptyBlock("paragraph")],
  };
}

function createBlankMaterial(): RichCustomMaterial {
  const now = new Date().toISOString();
  return {
    id: `rmat-${Date.now().toString(36)}`,
    slug: "",
    title: "",
    subtitle: "",
    description: "",
    category: "E-book & Guia",
    badgeText: "Lançamento",
    formatBadge: "E-book PDF + Guia",
    pagesLabel: "12 páginas",
    readTimeMinutes: 10,
    theme: "wine",
    icon: "book",
    coverImageUrl: "/images/studio/materiais-tablet.webp",
    pricingMode: "paid_store",
    priceCents: 4990,
    promoPriceCents: null,
    allowedPlans: ["start-nutri", "lc30", "lc60"],
    highlights: [
      "Conteúdo prático baseado em evidências científicas",
      "Pronto para consultar no celular ou imprimir em PDF",
    ],
    sections: [createEmptySection(0)],
    externalUrl: "",
    ctaLabel: "",
    featured: true,
    isPublished: true,
    createdAt: now,
    updatedAt: now,
  };
}

/** Editor recursivo de blocos + sub-blocos aninhados (até 3 níveis) */
function RecursiveBlockEditor({
  blocks,
  depth,
  onChange,
}: {
  blocks: MaterialContentBlock[];
  depth: number;
  onChange: (next: MaterialContentBlock[]) => void;
}) {
  const updateAt = (id: string, patch: Partial<MaterialContentBlock>) => {
    onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const removeAt = (id: string) => {
    onChange(blocks.filter((b) => b.id !== id));
  };

  const addChild = (id: string, kind: MaterialBlockKind) => {
    onChange(
      blocks.map((b) =>
        b.id === id
          ? { ...b, children: [...(b.children ?? []), createEmptyBlock(kind)] }
          : b
      )
    );
  };

  return (
    <div className={cn("space-y-2.5", depth > 0 && "ml-4 border-l-2 border-wine-900/20 pl-3")}>
      {blocks.map((blk, i) => (
        <div
          key={blk.id}
          className="rounded-2xl border border-cream-300 bg-white p-3 shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-cream-200 px-2 py-0.5 font-sans text-[9px] font-bold text-wine-900 uppercase">
                Nível {depth + 1} · Bloco {i + 1}
              </span>
              <select
                value={blk.kind}
                onChange={(e) =>
                  updateAt(blk.id, {
                    kind: e.target.value as MaterialBlockKind,
                  })
                }
                className="rounded-lg border border-cream-300 bg-cream-50 px-2 py-1 text-[11px] font-semibold text-wine-900"
              >
                {BLOCK_KINDS.map((k) => (
                  <option key={k.kind} value={k.kind}>
                    {k.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              {depth < 2 && (
                <button
                  type="button"
                  onClick={() => addChild(blk.id, "bullets")}
                  className="inline-flex items-center gap-1 rounded-full bg-cream-100 px-2.5 py-1 text-[9.5px] font-bold text-wine-900 uppercase hover:bg-cream-200"
                >
                  <Layers className="h-3 w-3" />+ Sub-bloco
                </button>
              )}
              <button
                type="button"
                onClick={() => removeAt(blk.id)}
                className="rounded-lg p-1 text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <input
            type="text"
            value={blk.heading ?? ""}
            onChange={(e) => updateAt(blk.id, { heading: e.target.value })}
            placeholder="Subtítulo deste bloco (opcional)"
            className="mt-2 w-full rounded-xl border border-cream-200 bg-cream-50/40 px-3 py-1.5 text-xs font-semibold text-wine-900"
          />

          {(blk.kind === "paragraph" ||
            blk.kind === "tip_box" ||
            blk.kind === "warning_box") && (
            <textarea
              rows={2}
              value={blk.text ?? ""}
              onChange={(e) => updateAt(blk.id, { text: e.target.value })}
              placeholder={
                blk.kind === "tip_box"
                  ? "Escreva a dica prática da Dra. Letícia..."
                  : blk.kind === "warning_box"
                    ? "Escreva o alerta clínico importante..."
                    : "Texto explicativo deste bloco..."
              }
              className="mt-2 w-full rounded-xl border border-cream-200 bg-white px-3 py-2 text-xs text-ink-900"
            />
          )}

          {(blk.kind === "bullets" ||
            blk.kind === "checklist" ||
            blk.kind === "table_pairs") && (
            <div className="mt-2 space-y-1.5">
              {(blk.items ?? []).map((line, lIdx) => (
                <div key={lIdx} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={line}
                    onChange={(e) => {
                      const nextItems = [...(blk.items ?? [])];
                      nextItems[lIdx] = e.target.value;
                      updateAt(blk.id, { items: nextItems });
                    }}
                    placeholder={
                      blk.kind === "table_pairs"
                        ? "Ex.: Proteína magra: 120 g de frango ou tilápia"
                        : `Item ${lIdx + 1}`
                    }
                    className="flex-1 rounded-xl border border-cream-200 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateAt(blk.id, {
                        items: (blk.items ?? []).filter((_, j) => j !== lIdx),
                      })
                    }
                    className="rounded-lg px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  updateAt(blk.id, { items: [...(blk.items ?? []), ""] })
                }
                className="inline-flex items-center gap-1 text-[10px] font-bold text-wine-900 hover:underline"
              >
                <Plus className="h-3 w-3" />
                Adicionar item à lista
              </button>
            </div>
          )}

          {blk.children && blk.children.length > 0 && (
            <div className="mt-3">
              <RecursiveBlockEditor
                blocks={blk.children}
                depth={depth + 1}
                onChange={(nextChildren) =>
                  updateAt(blk.id, { children: nextChildren })
                }
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

interface AdminMaterialsStudioProps {
  onFlashSuccess: (msg: string) => void;
  onFlashError?: (msg: string) => void;
}

function convertDefaultToRichMaterial(m: MaterialItem): RichCustomMaterial {
  const now = new Date().toISOString();
  const guide = m.richGuide?.["pt-BR"];
  const sections: MaterialSectionBlock[] = (guide?.sections ?? []).map((sec, idx) => ({
    id: `sec-def-${idx}-${Date.now()}`,
    title: sec.heading,
    subtitle: "",
    blocks: [
      ...(sec.intro
        ? [
            {
              id: `blk-intro-${idx}`,
              kind: "paragraph" as const,
              text: sec.intro,
              children: [],
            },
          ]
        : []),
      ...(sec.bullets && sec.bullets.length > 0
        ? [
            {
              id: `blk-bul-${idx}`,
              kind: "bullets" as const,
              items: [...sec.bullets],
              children: [],
            },
          ]
        : []),
    ],
  }));

  return {
    id: `def-override-${m.slug}`,
    slug: m.slug,
    sourceDefaultSlug: m.slug,
    title: m.title["pt-BR"],
    subtitle: guide?.subtitle ?? m.description["pt-BR"],
    description: m.description["pt-BR"],
    category: m.category["pt-BR"],
    badgeText: m.formatBadge["pt-BR"],
    formatBadge: m.formatBadge["pt-BR"],
    pagesLabel: m.pagesLabel["pt-BR"],
    readTimeMinutes: m.readTimeMinutes,
    theme: m.isFree ? "cream" : "wine",
    icon: m.icon === "shopping" ? "shopping" : m.icon === "droplets" ? "droplets" : m.icon === "plane" ? "plane" : "book",
    coverImageUrl: "",
    pricingMode: m.isFree ? "free" : "exclusive_plans",
    priceCents: 0,
    promoPriceCents: null,
    allowedPlans: [...m.allowedPlans],
    highlights: [...m.includedTopics["pt-BR"]],
    sections: sections.length > 0 ? sections : [createEmptySection(0)],
    externalUrl: "",
    ctaLabel: "",
    featured: false,
    isPublished: true,
    createdAt: now,
    updatedAt: now,
  };
}

export function AdminMaterialsStudio({
  onFlashSuccess,
  onFlashError,
}: AdminMaterialsStudioProps) {
  const [materials, setMaterials] = useState<RichCustomMaterial[]>([]);
  const [hiddenDefaultSlugs, setHiddenDefaultSlugs] = useState<string[]>([]);
  const [draft, setDraft] = useState<RichCustomMaterial>(createBlankMaterial);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [priceInput, setPriceInput] = useState("49,90");
  const [promoPriceInput, setPromoPriceInput] = useState("");
  const [highlightDraft, setHighlightDraft] = useState("");
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [pdfUploadError, setPdfUploadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchStudioSetting<CustomMaterialsStudioPayload>(
      "custom_materials_studio",
      { items: [], hiddenDefaultSlugs: [] }
    ).then((res) => {
      if (Array.isArray(res?.items)) {
        setMaterials(res.items);
      }
      if (Array.isArray(res?.hiddenDefaultSlugs)) {
        setHiddenDefaultSlugs(res.hiddenDefaultSlugs);
      }
    });
  }, []);

  const persistStudio = async (
    nextItems: RichCustomMaterial[],
    nextHidden: string[],
    msg: string
  ) => {
    setSaving(true);
    setMaterials(nextItems);
    setHiddenDefaultSlugs(nextHidden);
    const res = await saveStudioSetting("custom_materials_studio", {
      items: nextItems,
      hiddenDefaultSlugs: nextHidden,
    });
    setSaving(false);
    if (!res.ok) {
      onFlashError?.("Não foi possível salvar no servidor. Confira a conexão e tente de novo.");
      return;
    }
    onFlashSuccess(msg);
  };

  const persistList = async (next: RichCustomMaterial[], msg: string) => {
    await persistStudio(next, hiddenDefaultSlugs, msg);
  };

  const handleUploadReadyPdf = async (file: File | null) => {
    if (!file) return;
    setPdfUploadError(null);
    if (file.type !== "application/pdf") {
      setPdfUploadError("Selecione um arquivo no formato .PDF.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setPdfUploadError("O arquivo PDF deve ter no máximo 10 MB.");
      return;
    }

    setUploadingPdf(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/materials/upload-pdf", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mode?: "live" | "preview";
        storagePath?: string;
        fileName?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setPdfUploadError(data.error || "Não foi possível enviar o PDF.");
        setUploadingPdf(false);
        return;
      }

      if (data.mode === "live" && data.storagePath) {
        setDraft((d) => ({
          ...d,
          pdfStoragePath: data.storagePath,
          pdfFileName: data.fileName || file.name,
          formatBadge: "PDF Pronto",
        }));
        onFlashSuccess(`PDF "${file.name}" enviado e anexado ao material!`);
      } else {
        // Fallback modo demonstração local
        const reader = new FileReader();
        reader.onload = () => {
          setDraft((d) => ({
            ...d,
            pdfFileName: file.name,
            pdfDemoDataUrl: typeof reader.result === "string" ? reader.result : undefined,
            formatBadge: "PDF Pronto",
          }));
          onFlashSuccess(`PDF "${file.name}" anexado (modo preview local)!`);
        };
        reader.readAsDataURL(file);
      }
    } catch {
      setPdfUploadError("Erro de conexão ao enviar o PDF.");
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleEditDefaultGuide = (defItem: MaterialItem) => {
    const existingOverride = materials.find(
      (m) => m.sourceDefaultSlug === defItem.slug || m.slug === defItem.slug
    );
    if (existingOverride) {
      handleEdit(existingOverride);
      return;
    }
    const converted = convertDefaultToRichMaterial(defItem);
    setDraft(converted);
    setEditingId(null);
    setPriceInput("29,90");
    setPromoPriceInput("");
    onFlashSuccess(
      `Guia "${defItem.title["pt-BR"]}" carregado no editor! Faça suas alterações e clique em Publicar.`
    );
  };

  const handleToggleDefaultVisibility = async (slug: string) => {
    const isHidden = hiddenDefaultSlugs.includes(slug);
    const nextHidden = isHidden
      ? hiddenDefaultSlugs.filter((s) => s !== slug)
      : [...hiddenDefaultSlugs, slug];
    await persistStudio(
      materials,
      nextHidden,
      isHidden
        ? "Guia padrão reexibido na página /materiais."
        : "Guia padrão ocultado da página /materiais."
    );
  };

  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.title.trim().length < 3) return;

    const priceCents = Math.max(
      0,
      Math.round((Number.parseFloat(priceInput.replace(",", ".")) || 0) * 100)
    );
    const promoCents = promoPriceInput.trim()
      ? Math.round(
          (Number.parseFloat(promoPriceInput.replace(",", ".")) || 0) * 100
        )
      : null;

    const slug =
      draft.slug ||
      draft.title
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") +
        "-" +
        Date.now().toString(36).slice(-4);

    const finalized: RichCustomMaterial = {
      ...draft,
      slug,
      title: draft.title.trim(),
      subtitle: draft.subtitle.trim(),
      description: draft.description.trim(),
      priceCents: draft.pricingMode === "paid_store" ? Math.max(500, priceCents) : 0,
      promoPriceCents:
        draft.pricingMode === "paid_store" && promoCents && promoCents > 0
          ? promoCents
          : null,
      highlights: draft.highlights.filter((h) => h.trim().length > 0),
      updatedAt: new Date().toISOString(),
    };

    const next = editingId
      ? materials.map((m) => (m.id === editingId ? finalized : m))
      : [finalized, ...materials];

    await persistList(
      next,
      editingId
        ? `Material "${finalized.title}" atualizado na vitrine /materiais!`
        : `Material "${finalized.title}" publicado na plataforma!`
    );

    setDraft(createBlankMaterial());
    setEditingId(null);
    setPriceInput("49,90");
    setPromoPriceInput("");
  };

  const handleEdit = (m: RichCustomMaterial) => {
    setDraft(m);
    setEditingId(m.id);
    setPriceInput(((m.priceCents || 0) / 100).toFixed(2).replace(".", ","));
    setPromoPriceInput(
      m.promoPriceCents
        ? (m.promoPriceCents / 100).toFixed(2).replace(".", ",")
        : ""
    );
  };

  const handleDuplicate = async (m: RichCustomMaterial) => {
    const clone: RichCustomMaterial = {
      ...m,
      id: `rmat-${Date.now().toString(36)}`,
      slug: `${m.slug}-copia-${Date.now().toString(36).slice(-3)}`,
      title: `${m.title} (Cópia)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await persistList([clone, ...materials], "Material duplicado!");
  };

  const handleTogglePublish = async (id: string) => {
    const next = materials.map((m) =>
      m.id === id ? { ...m, isPublished: !m.isPublished } : m
    );
    await persistList(next, "Visibilidade do material atualizada.");
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Excluir este material personalizado?")) return;
    const next = materials.filter((m) => m.id !== id);
    await persistList(next, "Material excluído.");
  };

  const themeSpec = resolveStudioTheme(draft);
  const IconPreview =
    ICON_OPTIONS.find((x) => x.id === draft.icon)?.Icon ?? Sparkles;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* EDITOR COMPLETO (8 cols) */}
        <form
          onSubmit={handleSaveMaterial}
          className="space-y-5 rounded-[26px] bg-white p-6 shadow-card lg:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-display text-3xl font-medium text-wine-900">
                <Palette className="h-6 w-6 text-wine-700" />
                {editingId
                  ? "Editando Material Personalizado"
                  : "Estúdio Criador de Materiais & Loja"}
              </h2>
              <p className="mt-0.5 text-xs text-ink-500">
                Personalize visual, tema, seções recursivas e venda materiais avulsos diretamente com Pix ou Cartão Asaas.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setDraft(createBlankMaterial());
                  setEditingId(null);
                }}
                className="rounded-full border border-cream-300 px-3 py-1.5 text-[10px] font-bold text-ink-700 uppercase hover:bg-cream-100"
              >
                + Novo do Zero
              </button>
            )}
          </div>

          {/* BLOCO 1: INFORMAÇÕES BÁSICAS */}
          <div className="grid gap-3 rounded-2xl border border-cream-200 bg-cream-50/40 p-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-wine-900">
                Título do Material *
              </label>
              <input
                type="text"
                required
                value={draft.title}
                onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                placeholder="Ex.: Guia Completo de Organização Semanal Sem Marmitas"
                className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-wine-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-wine-900">
                Subtítulo / Chamada de Impacto
              </label>
              <input
                type="text"
                value={draft.subtitle}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, subtitle: e.target.value }))
                }
                placeholder="Ex.: Cardápio prático, listas de substituições e estratégias de bioquímica aplicada"
                className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2 text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-wine-900">
                Descrição da Vitrine *
              </label>
              <textarea
                rows={2}
                required
                value={draft.description}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, description: e.target.value }))
                }
                placeholder="Explique o que o leitor/comprador vai aprender e aplicar na prática..."
                className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2 text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-wine-900">Categoria</label>
              <input
                type="text"
                value={draft.category}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, category: e.target.value }))
                }
                placeholder="E-book, Receituário, Checklist..."
                className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-wine-900">
                Selo / Badge no Card
              </label>
              <input
                type="text"
                value={draft.badgeText}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, badgeText: e.target.value }))
                }
                placeholder="Ex.: Lançamento, Mais Vendido, Exclusivo"
                className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-wine-900">
                Formato / Extensão
              </label>
              <input
                type="text"
                value={draft.formatBadge}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, formatBadge: e.target.value }))
                }
                placeholder="PDF + Guia Interativo"
                className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-wine-900">
                  Páginas
                </label>
                <input
                  type="text"
                  value={draft.pagesLabel}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, pagesLabel: e.target.value }))
                  }
                  placeholder="16 páginas"
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-wine-900">
                  Leitura (min)
                </label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={draft.readTimeMinutes}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      readTimeMinutes: Number(e.target.value) || 5,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>

          {/* BLOCO 2: MODELO DE ACESSO E VENDA NA PLATAFORMA */}
          <div className="rounded-2xl border border-emerald-700/20 bg-emerald-50/40 p-4">
            <p className="flex items-center gap-1.5 font-sans text-xs font-bold text-wine-900 uppercase">
              <ShoppingBag className="h-4 w-4 text-emerald-700" />
              Modelo de Acesso & Monetização
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {(
                [
                  {
                    id: "paid_store",
                    title: "Venda Avulsa (Loja)",
                    sub: "Checkout Pix / Cartão Asaas",
                  },
                  {
                    id: "free",
                    title: "Gratuito (Lead)",
                    sub: "Baixa após informar e-mail",
                  },
                  {
                    id: "exclusive_plans",
                    title: "Exclusivo Pacientes",
                    sub: "Incluso nos planos ativos",
                  },
                ] as Array<{
                  id: MaterialPricingMode;
                  title: string;
                  sub: string;
                }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({ ...d, pricingMode: opt.id }))
                  }
                  className={cn(
                    "rounded-2xl border p-3 text-left transition",
                    draft.pricingMode === opt.id
                      ? "border-wine-900 bg-wine-900 text-cream-50 shadow-xs"
                      : "border-cream-300 bg-white text-wine-900 hover:border-wine-900/40"
                  )}
                >
                  <p className="font-sans text-xs font-bold">{opt.title}</p>
                  <p
                    className={cn(
                      "mt-0.5 text-[10.5px]",
                      draft.pricingMode === opt.id
                        ? "text-cream-200"
                        : "text-ink-500"
                    )}
                  >
                    {opt.sub}
                  </p>
                </button>
              ))}
            </div>

            {draft.pricingMode === "paid_store" && (
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-[11px] font-bold text-wine-900">
                    Preço (R$) *
                  </label>
                  <input
                    type="text"
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    placeholder="49,90"
                    className="mt-1 w-full rounded-xl border border-emerald-700/30 bg-white px-3 py-2 text-sm font-bold text-emerald-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-wine-900">
                    Preço Promocional (opcional)
                  </label>
                  <input
                    type="text"
                    value={promoPriceInput}
                    onChange={(e) => setPromoPriceInput(e.target.value)}
                    placeholder="Ex.: 37,00"
                    className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-sm font-bold text-wine-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-wine-900">
                    Texto do Botão (CTA)
                  </label>
                  <input
                    type="text"
                    value={draft.ctaLabel ?? ""}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, ctaLabel: e.target.value }))
                    }
                    placeholder="Comprar agora (Pix/Cartão)"
                    className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            {draft.pricingMode === "exclusive_plans" && (
              <div className="mt-3 flex flex-wrap gap-2">
                {(["start-nutri", "lc30", "lc60"] as const).map((slug) => {
                  const active = draft.allowedPlans.includes(slug);
                  return (
                    <button
                      key={slug}
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          allowedPlans: active
                            ? d.allowedPlans.filter((x) => x !== slug)
                            : [...d.allowedPlans, slug],
                        }))
                      }
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 font-sans text-[10px] font-bold uppercase",
                        active
                          ? "border-wine-900 bg-wine-900 text-cream-50"
                          : "border-cream-300 bg-white text-ink-700"
                      )}
                    >
                      {slug.toUpperCase()}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* BLOCO 3: ESTILIZAÇÃO VISUAL (TEMA, ÍCONE, CAPA) */}
          <div className="space-y-3 rounded-2xl border border-cream-200 bg-cream-50/40 p-4">
            <p className="font-sans text-xs font-bold text-wine-900 uppercase">
              Estilização Visual do Card & Capa
            </p>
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

            <div className="flex flex-wrap gap-1.5">
              {ICON_OPTIONS.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, icon: id }))}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[10.5px] font-semibold",
                    draft.icon === id
                      ? "border-wine-900 bg-wine-900 text-cream-50"
                      : "border-cream-300 bg-white text-ink-700"
                  )}
                >
                  <Icon className="h-3 w-3" />
                  {label}
                </button>
              ))}
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label className="text-[11px] font-bold text-wine-900">
                  Capa (Foto de Estúdio ou Sem Foto)
                </label>
                <select
                  value={
                    STUDIO_COVER_PRESETS.some(
                      (p) => p.url === (draft.coverImageUrl ?? "")
                    )
                      ? (draft.coverImageUrl ?? "")
                      : "custom"
                  }
                  onChange={(e) => {
                    if (e.target.value !== "custom") {
                      setDraft((d) => ({ ...d, coverImageUrl: e.target.value }));
                    }
                  }}
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
                >
                  {STUDIO_COVER_PRESETS.map((p) => (
                    <option key={p.label} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                  <option value="custom">URL personalizada...</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-wine-900">
                  Link Externo / PDF já pronto (opcional)
                </label>
                <input
                  type="url"
                  value={draft.externalUrl ?? ""}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, externalUrl: e.target.value }))
                  }
                  placeholder="https://drive.google.com/... ou deixe vazio para gerar PDF"
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>

            {/* UPLOAD DE PDF PRONTO (GRATUITO, EXCLUSIVO OU PAGO) */}
            <div className="rounded-2xl border border-dashed border-wine-900/30 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-bold text-wine-900">
                    <FileText className="h-4 w-4 text-wine-700" />
                    Anexar PDF já pronto (opcional — até 10 MB)
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-500">
                    Já tem o e-book ou guia pronto em PDF? Suba aqui e escolha acima se será <strong>Gratuito</strong>, <strong>Exclusivo</strong> ou <strong>Pago (R$)</strong>.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-wine-900 px-4 py-2 font-sans text-[10px] font-bold text-cream-50 uppercase hover:bg-wine-800">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingPdf ? "Enviando PDF..." : "Escolher arquivo .PDF"}
                  <input
                    type="file"
                    accept="application/pdf"
                    disabled={uploadingPdf}
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      handleUploadReadyPdf(f);
                      e.target.value = "";
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              {pdfUploadError && (
                <p className="mt-2 rounded-xl bg-red-50 px-3 py-1.5 text-xs text-red-700">
                  {pdfUploadError}
                </p>
              )}

              {(draft.pdfStoragePath || draft.pdfDemoDataUrl || draft.pdfFileName) && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-950">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <FileText className="h-4 w-4 text-emerald-700" />
                    PDF pronto anexado: <strong>{draft.pdfFileName || "material.pdf"}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        pdfStoragePath: undefined,
                        pdfFileName: undefined,
                        pdfDemoDataUrl: undefined,
                      }))
                    }
                    className="text-[11px] font-bold text-red-700 hover:underline"
                  >
                    Remover PDF
                  </button>
                </div>
              )}
            </div>

            {/* Tópicos em destaque */}
            <div>
              <label className="text-[11px] font-bold text-wine-900">
                O que está incluso (bullets do card)
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  value={highlightDraft}
                  onChange={(e) => setHighlightDraft(e.target.value)}
                  placeholder="Ex.: 15 receitas práticas de alta saciedade"
                  className="flex-1 rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!highlightDraft.trim()) return;
                    setDraft((d) => ({
                      ...d,
                      highlights: [...d.highlights, highlightDraft.trim()],
                    }));
                    setHighlightDraft("");
                  }}
                  className="rounded-xl bg-wine-900 px-3 py-2 text-xs font-bold text-cream-50"
                >
                  + Tópico
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {draft.highlights.map((h, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] text-ink-800 border border-cream-300"
                  >
                    {h}
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          highlights: d.highlights.filter((_, j) => j !== i),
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
          </div>

          {/* BLOCO 4: CONSTRUTOR RECURSIVO DE SEÇÕES E CONTEÚDO */}
          <div className="space-y-3 rounded-2xl border border-wine-900/15 bg-cream-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 font-sans text-xs font-bold text-wine-900 uppercase">
                  <CheckSquare className="h-4 w-4 text-wine-700" />
                  Construtor Recursivo do Guia ({draft.sections.length} seções)
                </p>
                <p className="text-[11px] text-ink-500">
                  Monte capítulos, listas, checklists, alertas clínicos e sub-blocos aninhados — vira guia interativo + PDF automático!
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    sections: [...d.sections, createEmptySection(d.sections.length)],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-full bg-wine-900 px-3.5 py-1.5 font-sans text-[10px] font-bold text-cream-50 uppercase hover:bg-wine-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Nova Seção / Capítulo
              </button>
            </div>

            {draft.sections.map((sec, sIdx) => (
              <div
                key={sec.id}
                className="space-y-3 rounded-2xl border border-wine-900/15 bg-cream-100/50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-sans text-[10px] font-bold text-wine-900 uppercase">
                    Capítulo {sIdx + 1}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {BLOCK_KINDS.map((bk) => (
                      <button
                        key={bk.kind}
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({
                            ...d,
                            sections: d.sections.map((s) =>
                              s.id === sec.id
                                ? {
                                    ...s,
                                    blocks: [...s.blocks, createEmptyBlock(bk.kind)],
                                  }
                                : s
                            ),
                          }))
                        }
                        className="rounded-full border border-cream-300 bg-white px-2.5 py-0.5 text-[9.5px] font-semibold text-wine-900 hover:bg-cream-200"
                      >
                        + {bk.label}
                      </button>
                    ))}
                    {draft.sections.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({
                            ...d,
                            sections: d.sections.filter((s) => s.id !== sec.id),
                          }))
                        }
                        className="rounded-lg p-1 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={sec.title}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        sections: d.sections.map((s) =>
                          s.id === sec.id ? { ...s, title: e.target.value } : s
                        ),
                      }))
                    }
                    placeholder="Título da seção"
                    className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs font-bold text-wine-900"
                  />
                  <input
                    type="text"
                    value={sec.subtitle ?? ""}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        sections: d.sections.map((s) =>
                          s.id === sec.id
                            ? { ...s, subtitle: e.target.value }
                            : s
                        ),
                      }))
                    }
                    placeholder="Subtítulo opcional"
                    className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
                  />
                </div>

                <RecursiveBlockEditor
                  blocks={sec.blocks}
                  depth={0}
                  onChange={(nextBlocks) =>
                    setDraft((d) => ({
                      ...d,
                      sections: d.sections.map((s) =>
                        s.id === sec.id ? { ...s, blocks: nextBlocks } : s
                      ),
                    }))
                  }
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-wine-900">
              <input
                type="checkbox"
                checked={draft.featured}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, featured: e.target.checked }))
                }
                className="h-4 w-4 accent-wine-900"
              />
              Destacar na vitrine & no Painel de Novidades da Home
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-6 py-3 font-sans text-xs font-bold tracking-[0.12em] text-cream-50 uppercase shadow-soft hover:bg-wine-800 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {saving
                ? "Salvando..."
                : editingId
                  ? "Salvar Alterações no Material"
                  : "Publicar Material na Plataforma"}
            </button>
          </div>
        </form>

        {/* COLUNA DIREITA (4 cols): PREVIEW AO VIVO + LISTA DE MATERIAIS */}
        <div className="space-y-5 lg:col-span-4">
          {/* PREVIEW DO CARD */}
          <div className="rounded-[26px] bg-white p-5 shadow-card">
            <p className="font-sans text-[10px] font-bold tracking-[0.14em] text-ink-500 uppercase">
              Pré-visualização ao vivo do card
            </p>
            <div
              className={cn(
                "mt-3 overflow-hidden rounded-[24px] border p-5 shadow-soft transition-all",
                themeSpec.cardClass
              )}
              style={themeSpec.cardStyle}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-sans text-[9.5px] font-bold uppercase",
                    themeSpec.badgeClass
                  )}
                  style={themeSpec.badgeStyle}
                >
                  <IconPreview className="h-3 w-3" />
                  {draft.badgeText || draft.category}
                </span>
                <span className="font-sans text-[10px] font-semibold opacity-80">
                  {draft.formatBadge}
                </span>
              </div>

              <h3 className="mt-4 font-display text-2xl font-medium leading-tight">
                {draft.title || "Título do seu novo material"}
              </h3>
              <p className={cn("mt-2 text-xs leading-relaxed", themeSpec.textMutedClass)}>
                {draft.description ||
                  "A descrição atrativa do seu material aparece aqui para o paciente ou visitante."}
              </p>

              {draft.pricingMode === "paid_store" && (
                <div className="mt-4 flex items-baseline gap-2">
                  {promoPriceInput.trim() && (
                    <span className="text-xs line-through opacity-60">
                      R$ {priceInput}
                    </span>
                  )}
                  <span className="font-display text-3xl font-semibold">
                    R$ {promoPriceInput.trim() || priceInput || "49,90"}
                  </span>
                  <span className="text-[10px] uppercase opacity-75">
                    Pix ou Cartão
                  </span>
                </div>
              )}

              <div
                className={cn(
                  "mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 font-sans text-[10px] font-bold tracking-[0.12em] uppercase",
                  themeSpec.buttonClass
                )}
                style={themeSpec.buttonStyle}
              >
                {draft.pricingMode === "paid_store"
                  ? draft.ctaLabel || "Comprar agora (Pix / Cartão)"
                  : draft.pricingMode === "free"
                    ? "Baixar PDF gratuito"
                    : "Exclusivo para pacientes"}
              </div>
            </div>
          </div>

          {/* LISTA DOS MATERIAIS CRIADOS + OS 6 GUIAS PADRÃO EDITÁVEIS */}
          <div className="rounded-[26px] bg-white p-5 shadow-card">
            <h3 className="font-display text-2xl font-medium text-wine-900">
              Meus Materiais ({materials.length})
            </h3>
            <p className="mt-0.5 text-[11px] text-ink-500">
              Crie novos, suba PDFs prontos ou edite/precifique qualquer guia da plataforma abaixo.
            </p>

            <div className="mt-4 space-y-2.5">
              {materials.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-cream-300 bg-cream-50/50 p-4 text-center text-xs text-ink-500">
                  Nenhum material customizado criado ainda. Use o estúdio ao lado para lançar seu primeiro e-book, receita ou guia pago/gratuito!
                </p>
              ) : (
                materials.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-cream-200 bg-cream-50/60 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor: resolveStudioTheme(m).accentDot,
                            }}
                          />
                          <span className="text-[9.5px] font-bold text-wine-700 uppercase">
                            {m.pricingMode === "paid_store"
                              ? `VENDA ${formatBRL(m.promoPriceCents || m.priceCents)}`
                              : m.pricingMode === "free"
                                ? "GRATUITO"
                                : "PACIENTES"}
                          </span>
                          {!m.isPublished && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-900">
                              OCULTO
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs font-bold text-wine-900">
                          {m.title}
                        </p>
                        <p className="text-[10.5px] text-ink-500">
                          {m.sections.length} seção(ões) · {m.category}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          title="Editar"
                          onClick={() => handleEdit(m)}
                          className="rounded-lg p-1.5 text-wine-900 hover:bg-cream-200"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Duplicar"
                          onClick={() => handleDuplicate(m)}
                          className="rounded-lg p-1.5 text-ink-700 hover:bg-cream-200"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title={m.isPublished ? "Ocultar" : "Publicar"}
                          onClick={() => handleTogglePublish(m.id)}
                          className="rounded-lg p-1.5 text-ink-700 hover:bg-cream-200"
                        >
                          {m.isPublished ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          title="Excluir"
                          onClick={() => handleDelete(m.id)}
                          className="rounded-lg p-1.5 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* OS 6 GUIAS PADRÃO DA PLATAFORMA (AGORA 100% EDITÁVEIS PELA DRA. LETÍCIA!) */}
            <div className="mt-5 border-t border-cream-200 pt-4">
              <p className="font-sans text-[10px] font-bold tracking-[0.14em] text-wine-700 uppercase">
                Guias Padrão da Plataforma ({DEFAULT_MATERIALS.length}) — Clique para Editar ou Precificar
              </p>
              <div className="mt-2.5 space-y-2">
                {DEFAULT_MATERIALS.map((dm) => {
                  const hasOverride = materials.some(
                    (m) => m.sourceDefaultSlug === dm.slug || m.slug === dm.slug
                  );
                  const isHidden = hiddenDefaultSlugs.includes(dm.slug);
                  return (
                    <div
                      key={dm.slug}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-cream-200 bg-cream-50/40 px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[9px] font-bold text-ink-500 uppercase">
                            {dm.isFree ? "Gratuito" : "Exclusivo"}
                          </span>
                          {!dm.isFree && !hasOverride && (
                            <span className="rounded bg-red-100 px-1.5 py-0.5 text-[8.5px] font-bold text-red-900 uppercase">
                              Falta o conteúdo
                            </span>
                          )}
                          {hasOverride && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[8.5px] font-bold text-emerald-900 uppercase">
                              Editado por você
                            </span>
                          )}
                          {isHidden && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[8.5px] font-bold text-amber-900 uppercase">
                              Oculto
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs font-semibold text-wine-900">
                          {dm.title["pt-BR"]}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          title="Editar título, texto, PDF ou definir valor (R$)"
                          onClick={() => handleEditDefaultGuide(dm)}
                          className="inline-flex items-center gap-1 rounded-full bg-wine-900/10 px-2.5 py-1 font-sans text-[9.5px] font-bold text-wine-900 uppercase hover:bg-wine-900 hover:text-cream-50"
                        >
                          <Edit3 className="h-3 w-3" />
                          Editar
                        </button>
                        <button
                          type="button"
                          title={isHidden ? "Reexibir na vitrine" : "Ocultar da vitrine"}
                          onClick={() => handleToggleDefaultVisibility(dm.slug)}
                          className="rounded-lg p-1.5 text-ink-600 hover:bg-cream-200"
                        >
                          {isHidden ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
