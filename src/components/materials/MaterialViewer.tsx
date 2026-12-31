"use client";

import { useEffect } from "react";
import {
  AlertTriangle,
  Download,
  ExternalLink,
  Lightbulb,
  X,
} from "lucide-react";
import {
  BRAND_RGB,
  drawLeticiaPdfFooter,
  drawLeticiaPdfHeader,
  loadBrandAssets,
} from "@/lib/pdf-brand";
import { sanitizeSafeHref } from "@/lib/security";
import type { MaterialContentBlock, RichCustomMaterial } from "@/lib/studio-store";
import { cn } from "@/lib/utils";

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

function buildDownloadUrl(materialId: string, purchaseQuery = ""): string {
  return `/api/materials/download?id=${encodeURIComponent(materialId)}${
    purchaseQuery ? `&${purchaseQuery}` : ""
  }`;
}

/** Leitura completa de um material, com o PDF para baixar. */
export function MaterialViewer({
  material,
  purchaseQuery,
  onClose,
}: {
  material: RichCustomMaterial;
  /** Compra avulsa: `compra=...&chave=...`, para liberar o PDF pago. */
  purchaseQuery?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={material.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-cream-200 pb-4">
          <div>
            <span className="rounded-full bg-wine-900/10 px-3 py-1 font-sans text-[10px] font-bold text-wine-900 uppercase">
              {material.category} · {material.formatBadge}
            </span>
            <h3 className="mt-2 font-display text-3xl font-medium text-wine-900">
              {material.title}
            </h3>
            {material.subtitle && (
              <p className="mt-1 text-xs text-ink-600">{material.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-full p-2 text-ink-500 hover:bg-cream-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {material.sections.map((sec) => (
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
            {material.pdfStoragePath ? (
              <a
                href={buildDownloadUrl(material.id, purchaseQuery)}
                className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-5 py-2.5 font-sans text-xs font-bold text-cream-50 uppercase hover:bg-wine-800"
              >
                <Download className="h-4 w-4" />
                Baixar PDF Pronto ({material.pdfFileName || "PDF"})
              </a>
            ) : material.pdfDemoDataUrl ? (
              <a
                href={material.pdfDemoDataUrl}
                download={material.pdfFileName || `${material.slug}.pdf`}
                className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-5 py-2.5 font-sans text-xs font-bold text-cream-50 uppercase hover:bg-wine-800"
              >
                <Download className="h-4 w-4" />
                Baixar PDF Pronto
              </a>
            ) : material.sections.length > 0 ? (
              <button
                type="button"
                onClick={() => downloadRichMaterialPdf(material)}
                className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-5 py-2.5 font-sans text-xs font-bold text-cream-50 uppercase hover:bg-wine-800"
              >
                <Download className="h-4 w-4" />
                Baixar PDF Completo
              </button>
            ) : null}
            {material.externalUrl &&
              sanitizeSafeHref(material.externalUrl, "") !== "" && (
                <a
                  href={sanitizeSafeHref(material.externalUrl, "#")}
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
            onClick={onClose}
            className="text-xs font-semibold text-ink-500 hover:text-wine-900"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
