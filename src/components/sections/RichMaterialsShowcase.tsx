"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  CreditCard,
  Download,
  Droplets,
  ExternalLink,
  Flame,
  Heart,
  Lightbulb,
  Plane,
  QrCode,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import { SectionEyebrow } from "@/components/ui/EditorialElements";
import { formatCpf, formatPhoneBR, isValidCpf } from "@/lib/cpf";
import { useLanguage, type Locale } from "@/lib/i18n/context";
import {
  BRAND_RGB,
  drawLeticiaPdfFooter,
  drawLeticiaPdfHeader,
  loadBrandAssets,
} from "@/lib/pdf-brand";
import { sanitizeSafeHref } from "@/lib/security";
import { resolveStudioTheme } from "@/lib/studio-colors";
import {
  fetchStudioSetting,
  STUDIO_SYNC_CHANNEL,
  type MaterialContentBlock,
  type RichCustomMaterial,
  type RichMaterialIcon,
} from "@/lib/studio-store";
import { assetPath, buildWhatsAppUrl, cn, formatBRL } from "@/lib/utils";

const ICON_MAP: Record<RichMaterialIcon, typeof Sparkles> = {
  sparkles: Sparkles,
  book: BookOpen,
  shopping: ShoppingCart,
  utensils: Utensils,
  flame: Flame,
  heart: Heart,
  clipboard: ClipboardList,
  award: Award,
  droplets: Droplets,
  plane: Plane,
};

function RecursiveBlockViewer({
  blocks,
  depth = 0,
}: {
  blocks: MaterialContentBlock[];
  depth?: number;
}) {
  return (
    <div
      className={cn(
        "space-y-3",
        depth > 0 && "ml-4 border-l-2 border-wine-900/20 pl-4"
      )}
    >
      {blocks.map((blk) => (
        <div key={blk.id} className="space-y-2">
          {blk.heading && (
            <h5 className="font-sans text-xs font-bold tracking-[0.06em] text-wine-900 uppercase">
              {blk.heading}
            </h5>
          )}

          {blk.kind === "paragraph" && blk.text && (
            <p className="text-xs leading-relaxed text-ink-800">{blk.text}</p>
          )}

          {blk.kind === "tip_box" && blk.text && (
            <div className="flex gap-2.5 rounded-2xl border border-emerald-700/20 bg-emerald-50/70 p-3.5 text-xs text-emerald-950">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <p className="leading-relaxed">{blk.text}</p>
            </div>
          )}

          {blk.kind === "warning_box" && blk.text && (
            <div className="flex gap-2.5 rounded-2xl border border-amber-700/25 bg-amber-50 p-3.5 text-xs text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p className="leading-relaxed">{blk.text}</p>
            </div>
          )}

          {blk.kind === "bullets" && blk.items && blk.items.length > 0 && (
            <ul className="space-y-1.5 pl-1">
              {blk.items
                .filter((x) => x.trim())
                .map((it, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs text-ink-800"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-wine-900" />
                    <span>{it}</span>
                  </li>
                ))}
            </ul>
          )}

          {blk.kind === "checklist" && blk.items && blk.items.length > 0 && (
            <div className="space-y-1.5">
              {blk.items
                .filter((x) => x.trim())
                .map((it, idx) => (
                  <label
                    key={idx}
                    className="flex items-start gap-2 rounded-xl bg-cream-50 px-3 py-2 text-xs text-ink-900"
                  >
                    <input type="checkbox" className="mt-0.5 accent-wine-900" />
                    <span>{it}</span>
                  </label>
                ))}
            </div>
          )}

          {blk.kind === "table_pairs" && blk.items && blk.items.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-cream-300">
              {blk.items
                .filter((x) => x.trim())
                .map((row, idx) => {
                  const [left, ...rest] = row.split(":");
                  return (
                    <div
                      key={idx}
                      className="grid grid-cols-12 border-b border-cream-200 text-xs last:border-b-0"
                    >
                      <div className="col-span-5 bg-cream-50 px-3 py-2 font-semibold text-wine-900">
                        {left?.trim()}
                      </div>
                      <div className="col-span-7 bg-white px-3 py-2 text-ink-800">
                        {rest.join(":").trim() || "—"}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {blk.children && blk.children.length > 0 && (
            <RecursiveBlockViewer blocks={blk.children} depth={depth + 1} />
          )}
        </div>
      ))}
    </div>
  );
}

async function downloadRichMaterialPdf(mat: RichCustomMaterial) {
  const { jsPDF } = await import("jspdf");
  await loadBrandAssets();
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const marginX = 16;
  const maxWidth = 178;
  let y = drawLeticiaPdfHeader(
    doc,
    mat.title,
    `${mat.category} · ${mat.formatBadge} · ${mat.pagesLabel}`
  );

  const ensureSpace = (needed: number) => {
    if (y + needed > 274) {
      doc.addPage();
      y = 18;
    }
  };

  if (mat.subtitle || mat.description) {
    const intro = doc.splitTextToSize(
      mat.subtitle || mat.description,
      maxWidth
    );
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.2);
    doc.setTextColor(...BRAND_RGB.ink);
    doc.text(intro, marginX, y);
    y += intro.length * 4.5 + 4;
  }

  const renderBlocks = (blocks: MaterialContentBlock[], indent = 0) => {
    for (const blk of blocks) {
      const x = marginX + indent;
      const w = maxWidth - indent;
      if (blk.heading) {
        ensureSpace(8);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(...BRAND_RGB.wineDark);
        doc.text(blk.heading, x, y);
        y += 5;
      }
      if (blk.text) {
        const lines = doc.splitTextToSize(blk.text, w);
        ensureSpace(lines.length * 4.3 + 4);
        doc.setFont(
          "helvetica",
          blk.kind === "tip_box" || blk.kind === "warning_box"
            ? "italic"
            : "normal"
        );
        doc.setFontSize(8.8);
        doc.setTextColor(...BRAND_RGB.ink);
        doc.text(lines, x, y);
        y += lines.length * 4.3 + 3;
      }
      if (blk.items && blk.items.length > 0) {
        for (const item of blk.items.filter((s) => s.trim())) {
          const prefix = blk.kind === "checklist" ? "[ ] " : "• ";
          const lines = doc.splitTextToSize(prefix + item, w - 3);
          ensureSpace(lines.length * 4.2 + 2);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(8.6);
          doc.setTextColor(...BRAND_RGB.ink);
          doc.text(lines, x + 2, y);
          y += lines.length * 4.2 + 1.5;
        }
        y += 2;
      }
      if (blk.children && blk.children.length > 0) {
        renderBlocks(blk.children, indent + 5);
      }
    }
  };

  for (const sec of mat.sections) {
    ensureSpace(14);
    doc.setFillColor(...BRAND_RGB.wine);
    doc.roundedRect(marginX, y, maxWidth, 7.5, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.6);
    doc.setTextColor(...BRAND_RGB.offWhite);
    doc.text(sec.title, marginX + 4, y + 5);
    y += 11;
    renderBlocks(sec.blocks, 0);
    y += 3;
  }

  drawLeticiaPdfFooter(doc);
  doc.save(`${mat.slug || "material-dra-leticia"}.pdf`);
}

interface CheckoutResp {
  mode: "live" | "preview";
  isSandbox?: boolean;
  purchaseCode: string;
  materialTitle: string;
  amountCents: number;
  billingType: "PIX" | "CREDIT_CARD";
  invoiceUrl?: string;
  pix?: { encodedImage: string; payload: string; expirationDate: string } | null;
}

const STORE_COPY: Record<
  Locale,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    buyBtn: string;
    openGuideBtn: string;
    pixOrCard: string;
  }
> = {
  "pt-BR": {
    eyebrow: "Lançamentos & Loja da Dra. Letícia",
    title: "E-books, Protocolos & Materiais Autorais",
    subtitle:
      "Conteúdos criados e estilizados diretamente pela Dra. Letícia Cabeça — adquira materiais exclusivos via Pix/Cartão ou baixe guias liberados.",
    buyBtn: "Comprar agora (Pix / Cartão)",
    openGuideBtn: "Abrir Guia & Baixar PDF",
    pixOrCard: "Pix / Cartão",
  },
  "en-US": {
    eyebrow: "Releases & Resource Store",
    title: "E-books, Clinical Protocols & Original Guides",
    subtitle:
      "Resources crafted by Dr. Letícia Cabeça — purchase exclusive e-books or unlock free practical guides.",
    buyBtn: "Buy now (Pix / Card)",
    openGuideBtn: "Open Guide & Download PDF",
    pixOrCard: "Pix / Card",
  },
  "es-ES": {
    eyebrow: "Lanzamientos y Tienda de Recursos",
    title: "E-books, Protocolos y Guías Originales",
    subtitle:
      "Contenidos creados por la Dra. Letícia Cabeça — adquiere materiales exclusivos o descarga guías liberadas.",
    buyBtn: "Comprar ahora (Pix / Tarjeta)",
    openGuideBtn: "Abrir Guía y Descargar PDF",
    pixOrCard: "Pix / Tarjeta",
  },
};

export function RichMaterialsShowcase() {
  const { locale } = useLanguage();
  const sc = STORE_COPY[locale];
  const [materials, setMaterials] = useState<RichCustomMaterial[]>([]);
  const [viewerMat, setViewerMat] = useState<RichCustomMaterial | null>(null);
  const [buyMat, setBuyMat] = useState<RichCustomMaterial | null>(null);

  // Checkout de material pago
  const [billingType, setBillingType] = useState<"PIX" | "CREDIT_CARD">("PIX");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [lgpd, setLgpd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [buyError, setBuyError] = useState<string | null>(null);
  const [checkoutResult, setCheckoutResult] = useState<CheckoutResp | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);

  useEffect(() => {
    const load = () => {
      fetchStudioSetting<{ items?: RichCustomMaterial[] }>(
        "custom_materials_studio",
        { items: [] }
      ).then((res) => {
        if (Array.isArray(res?.items)) {
          setMaterials(res.items.filter((m) => m.isPublished));
        }
      });
    };
    load();

    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel(STUDIO_SYNC_CHANNEL);
      ch.onmessage = (ev) => {
        if (ev.data?.key === "custom_materials_studio") load();
      };
    } catch {
      // noop
    }
    return () => {
      ch?.close();
    };
  }, []);

  if (materials.length === 0) return null;

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyMat) return;
    setBuyError(null);
    if (
      fullName.trim().length < 3 ||
      !email.includes("@") ||
      !isValidCpf(cpf) ||
      !lgpd
    ) {
      setBuyError("Preencha nome completo, e-mail válido, CPF válido e aceite o termo LGPD.");
      return;
    }

    setSubmitting(true);
    const activePrice =
      buyMat.promoPriceCents && buyMat.promoPriceCents > 0
        ? buyMat.promoPriceCents
        : buyMat.priceCents;

    try {
      const res = await fetch("/api/materials/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          materialId: buyMat.id,
          materialTitle: buyMat.title,
          priceCents: activePrice,
          billingType,
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          cpf,
          whatsapp,
          lgpdConsent: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setBuyError(data?.error || "Não foi possível gerar o pagamento.");
      } else {
        setCheckoutResult(data as CheckoutResp);
      }
    } catch {
      setBuyError("Erro de conexão ao gerar pagamento.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <SectionEyebrow label={sc.eyebrow} />
          <h2 className="mt-3 font-display text-3xl font-medium text-wine-900 sm:text-4xl">
            {sc.title}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-700">
            {sc.subtitle}
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {materials.map((mat) => {
          const theme = resolveStudioTheme(mat);
          const IconComp = ICON_MAP[mat.icon] ?? Sparkles;
          const effectivePrice =
            mat.promoPriceCents && mat.promoPriceCents > 0
              ? mat.promoPriceCents
              : mat.priceCents;

          return (
            <article
              key={mat.id}
              style={theme.cardStyle}
              className={cn(
                "group relative flex flex-col justify-between overflow-hidden rounded-[28px] border p-6 shadow-card transition duration-300 hover:-translate-y-1",
                theme.cardClass
              )}
            >
              <div>
                {mat.coverImageUrl && (
                  <div className="relative -mx-6 -mt-6 mb-5 h-40 overflow-hidden border-b border-white/15">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        mat.coverImageUrl.startsWith("http")
                          ? mat.coverImageUrl
                          : assetPath(mat.coverImageUrl)
                      }
                      alt={mat.title}
                      className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                    <span className="absolute bottom-3 left-4 inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 font-sans text-[9.5px] font-bold text-wine-900 uppercase shadow-xs">
                      <IconComp className="h-3 w-3" />
                      {mat.badgeText || mat.category}
                    </span>
                  </div>
                )}

                {!mat.coverImageUrl && (
                  <div className="flex items-center justify-between gap-2">
                    <span
                      style={theme.badgeStyle}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-3 py-1 font-sans text-[9.5px] font-bold uppercase",
                        theme.badgeClass
                      )}
                    >
                      <IconComp className="h-3 w-3" />
                      {mat.badgeText || mat.category}
                    </span>
                    <span className="font-sans text-[10px] font-semibold opacity-75">
                      {mat.formatBadge}
                    </span>
                  </div>
                )}

                <h3 className="mt-3 font-display text-2xl font-medium leading-tight">
                  {mat.title}
                </h3>
                {mat.subtitle && (
                  <p className="mt-1 text-xs font-semibold opacity-90">
                    {mat.subtitle}
                  </p>
                )}
                <p className={cn("mt-2 text-xs leading-relaxed", theme.textMutedClass)}>
                  {mat.description}
                </p>

                {mat.highlights.length > 0 && (
                  <ul className="mt-4 space-y-1.5">
                    {mat.highlights.slice(0, 4).map((h, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-[11.5px] opacity-90"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-6 border-t border-current/15 pt-4">
                {mat.pricingMode === "paid_store" ? (
                  <>
                    <div className="mb-3 flex items-baseline gap-2">
                      {mat.promoPriceCents && mat.promoPriceCents > 0 && (
                        <span className="text-xs line-through opacity-65">
                          {formatBRL(mat.priceCents)}
                        </span>
                      )}
                      <span className="font-display text-3xl font-semibold">
                        {formatBRL(effectivePrice)}
                      </span>
                      <span className="text-[10px] uppercase opacity-75">
                        {sc.pixOrCard}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBuyMat(mat);
                        setCheckoutResult(null);
                        setBuyError(null);
                      }}
                      style={theme.buttonStyle}
                      className={cn(
                        "inline-flex w-full items-center justify-center gap-2 rounded-full py-3 font-sans text-[11px] font-bold tracking-[0.12em] uppercase transition",
                        theme.buttonClass
                      )}
                    >
                      <ShoppingBag className="h-4 w-4" />
                      {mat.ctaLabel || sc.buyBtn}
                    </button>
                  </>
                ) : mat.pricingMode === "exclusive_plans" ? (
                  <a
                    href="/entrar"
                    style={theme.buttonStyle}
                    className={cn(
                      "inline-flex w-full items-center justify-center gap-2 rounded-full py-3 font-sans text-[11px] font-bold tracking-[0.12em] uppercase transition",
                      theme.buttonClass
                    )}
                  >
                    <BookOpen className="h-4 w-4" />
                    Exclusivo para Pacientes · Entrar
                  </a>
                ) : mat.pdfStoragePath && mat.sections.length === 0 ? (
                  <a
                    href={`/api/materials/download?id=${encodeURIComponent(mat.id)}`}
                    style={theme.buttonStyle}
                    className={cn(
                      "inline-flex w-full items-center justify-center gap-2 rounded-full py-3 font-sans text-[11px] font-bold tracking-[0.12em] uppercase transition",
                      theme.buttonClass
                    )}
                  >
                    <Download className="h-4 w-4" />
                    Baixar PDF Gratuito
                  </a>
                ) : mat.pdfDemoDataUrl && mat.sections.length === 0 ? (
                  <a
                    href={mat.pdfDemoDataUrl}
                    download={mat.pdfFileName || `${mat.slug}.pdf`}
                    style={theme.buttonStyle}
                    className={cn(
                      "inline-flex w-full items-center justify-center gap-2 rounded-full py-3 font-sans text-[11px] font-bold tracking-[0.12em] uppercase transition",
                      theme.buttonClass
                    )}
                  >
                    <Download className="h-4 w-4" />
                    Baixar PDF Gratuito
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setViewerMat(mat)}
                    style={theme.buttonStyle}
                    className={cn(
                      "inline-flex w-full items-center justify-center gap-2 rounded-full py-3 font-sans text-[11px] font-bold tracking-[0.12em] uppercase transition",
                      theme.buttonClass
                    )}
                  >
                    <BookOpen className="h-4 w-4" />
                    {sc.openGuideBtn}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* MODAL LEITOR RECURSIVO + PDF */}
      {viewerMat && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setViewerMat(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-cream-200 pb-4">
              <div>
                <span className="rounded-full bg-wine-900/10 px-3 py-1 font-sans text-[10px] font-bold text-wine-900 uppercase">
                  {viewerMat.category} · {viewerMat.formatBadge}
                </span>
                <h3 className="mt-2 font-display text-3xl font-medium text-wine-900">
                  {viewerMat.title}
                </h3>
                {viewerMat.subtitle && (
                  <p className="mt-1 text-xs text-ink-600">{viewerMat.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setViewerMat(null)}
                className="rounded-full p-2 text-ink-500 hover:bg-cream-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 space-y-6">
              {viewerMat.sections.map((sec) => (
                <div
                  key={sec.id}
                  className="rounded-2xl border border-cream-200 bg-cream-50/40 p-5"
                >
                  <h4 className="font-display text-2xl font-medium text-wine-900">
                    {sec.title}
                  </h4>
                  {sec.subtitle && (
                    <p className="mt-0.5 text-xs text-ink-500">{sec.subtitle}</p>
                  )}
                  <div className="mt-3">
                    <RecursiveBlockViewer blocks={sec.blocks} />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-cream-200 pt-5">
              <div className="flex flex-wrap gap-2">
                {viewerMat.pdfStoragePath ? (
                  <a
                    href={`/api/materials/download?id=${encodeURIComponent(viewerMat.id)}`}
                    className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-5 py-2.5 font-sans text-xs font-bold text-cream-50 uppercase hover:bg-wine-800"
                  >
                    <Download className="h-4 w-4" />
                    Baixar PDF Pronto ({viewerMat.pdfFileName || "PDF"})
                  </a>
                ) : viewerMat.pdfDemoDataUrl ? (
                  <a
                    href={viewerMat.pdfDemoDataUrl}
                    download={viewerMat.pdfFileName || `${viewerMat.slug}.pdf`}
                    className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-5 py-2.5 font-sans text-xs font-bold text-cream-50 uppercase hover:bg-wine-800"
                  >
                    <Download className="h-4 w-4" />
                    Baixar PDF Pronto
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => downloadRichMaterialPdf(viewerMat)}
                    className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-5 py-2.5 font-sans text-xs font-bold text-cream-50 uppercase hover:bg-wine-800"
                  >
                    <Download className="h-4 w-4" />
                    Baixar PDF Completo
                  </button>
                )}
                {viewerMat.externalUrl &&
                  sanitizeSafeHref(viewerMat.externalUrl, "") !== "" && (
                    <a
                      href={sanitizeSafeHref(viewerMat.externalUrl, "#")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-wine-900/20 px-5 py-2.5 font-sans text-xs font-bold text-wine-900 uppercase hover:bg-cream-100"
                    >
                      Abrir Link Complementar
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
              </div>
              <button
                type="button"
                onClick={() => setViewerMat(null)}
                className="text-xs font-semibold text-ink-500 hover:text-wine-900"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL COMPRA DIRETA ASAAS (PIX / CARTÃO) */}
      {buyMat && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setBuyMat(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 font-sans text-[10px] font-bold text-emerald-900 uppercase">
                  <ShoppingBag className="h-3 w-3" />
                  Checkout Seguro Asaas
                </span>
                <h3 className="mt-2 font-display text-2xl font-medium text-wine-900">
                  {buyMat.title}
                </h3>
                <p className="mt-0.5 font-display text-3xl font-semibold text-emerald-800">
                  {formatBRL(
                    buyMat.promoPriceCents && buyMat.promoPriceCents > 0
                      ? buyMat.promoPriceCents
                      : buyMat.priceCents
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBuyMat(null)}
                className="rounded-full p-2 text-ink-500 hover:bg-cream-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {checkoutResult ? (
              <div className="mt-5 space-y-4 text-center">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  Pedido {checkoutResult.purchaseCode} gerado!
                </div>

                {checkoutResult.pix && (
                  <div className="flex flex-col items-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`data:image/png;base64,${checkoutResult.pix.encodedImage}`}
                      alt="QR Code Pix"
                      className="h-48 w-48 rounded-2xl border border-cream-300 p-2"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(
                          checkoutResult.pix!.payload
                        );
                        setCopiedPix(true);
                        setTimeout(() => setCopiedPix(false), 2500);
                      }}
                      className="mt-3 inline-flex items-center gap-2 rounded-full bg-wine-900 px-5 py-2.5 text-xs font-bold text-cream-50 uppercase"
                    >
                      {copiedPix ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                      {copiedPix ? "Pix Copiado!" : "Copiar Código Pix"}
                    </button>
                    {checkoutResult.isSandbox && (
                      <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                        Ambiente de teste (Asaas Sandbox): QR Code ilustrativo — confirme o pagamento no painel Sandbox.
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-col gap-2 pt-2">
                  {checkoutResult.invoiceUrl && (
                    <a
                      href={sanitizeSafeHref(checkoutResult.invoiceUrl, "/materiais")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-wine-900 py-3 text-xs font-bold text-cream-50 uppercase"
                    >
                      Abrir Fatura Segura Asaas
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  <a
                    href={buildWhatsAppUrl(
                      `Olá, Dra. Letícia! Acabei de gerar a compra do material "${checkoutResult.materialTitle}" (Pedido ${checkoutResult.purchaseCode}). Segue meu comprovante para liberação!`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-wine-900/20 py-2.5 text-xs font-bold text-wine-900 uppercase hover:bg-cream-100"
                  >
                    Enviar Comprovante no WhatsApp da Dra.
                  </a>
                  <p className="text-[11px] text-ink-500">
                    Após a confirmação do pagamento no Asaas, o material completo em PDF é liberado no seu e-mail e WhatsApp.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCheckoutSubmit} className="mt-5 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBillingType("PIX")}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-bold",
                      billingType === "PIX"
                        ? "border-wine-900 bg-wine-900 text-cream-50"
                        : "border-cream-300 bg-cream-50 text-wine-900"
                    )}
                  >
                    <QrCode className="h-4 w-4" />
                    Pix na hora
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingType("CREDIT_CARD")}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-bold",
                      billingType === "CREDIT_CARD"
                        ? "border-wine-900 bg-wine-900 text-cream-50"
                        : "border-cream-300 bg-cream-50 text-wine-900"
                    )}
                  >
                    <CreditCard className="h-4 w-4" />
                    Cartão
                  </button>
                </div>

                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nome completo *"
                  className="w-full rounded-xl border border-cream-300 px-3.5 py-2.5 text-xs"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Seu e-mail para receber o material *"
                  className="w-full rounded-xl border border-cream-300 px-3.5 py-2.5 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={cpf}
                    onChange={(e) => setCpf(formatCpf(e.target.value))}
                    placeholder="CPF *"
                    className="w-full rounded-xl border border-cream-300 px-3.5 py-2.5 text-xs"
                  />
                  <input
                    type="tel"
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(formatPhoneBR(e.target.value))}
                    placeholder="WhatsApp *"
                    className="w-full rounded-xl border border-cream-300 px-3.5 py-2.5 text-xs"
                  />
                </div>

                <label className="flex items-start gap-2 text-[11px] text-ink-700">
                  <input
                    type="checkbox"
                    checked={lgpd}
                    onChange={(e) => setLgpd(e.target.checked)}
                    className="mt-0.5 accent-wine-900"
                  />
                  Aceito os termos de privacidade (LGPD) para emissão da cobrança e envio do material digital.
                </label>

                {buyError && (
                  <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                    {buyError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-wine-900 py-3 font-sans text-xs font-bold tracking-[0.12em] text-cream-50 uppercase hover:bg-wine-800 disabled:opacity-60"
                >
                  {submitting ? "Gerando cobrança..." : "Finalizar compra segura"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
