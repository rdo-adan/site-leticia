"use client";

import { useCallback, useEffect, useState } from "react";
import { BookOpen, RefreshCw } from "lucide-react";
import { MaterialViewer } from "@/components/materials/MaterialViewer";
import type { RichCustomMaterial } from "@/lib/studio-store";

interface Purchase {
  materialId: string;
  /** `compra=...&chave=...`: repetido no download do PDF. */
  query: string;
}

/**
 * Abre o material avulso de quem chega pelo link da compra (e-mail ou checkout):
 * /materiais?material=...&compra=...&chave=...
 */
export function PurchasedMaterial() {
  const [purchase, setPurchase] = useState<Purchase | null>(null);
  const [material, setMaterial] = useState<RichCustomMaterial | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (target: Purchase) => {
    setLoading(true);
    setError(null);
    const res = await fetch(
      `/api/materials/content?id=${encodeURIComponent(target.materialId)}&${target.query}`,
      { cache: "no-store" }
    ).catch(() => null);
    const data = await res?.json().catch(() => null);
    setLoading(false);
    if (res?.ok && data?.ok) {
      setMaterial(data.material);
      setOpen(true);
    } else {
      setError(data?.error ?? "Não foi possível abrir o material. Confira a conexão e tente de novo.");
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const materialId = params.get("material");
    const compra = params.get("compra");
    const chave = params.get("chave");
    if (!materialId || !compra || !chave) return;

    const target = { materialId, query: new URLSearchParams({ compra, chave }).toString() };
    setPurchase(target);
    void load(target);
  }, [load]);

  if (!purchase) return null;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-950">
        <p role="status">
          {loading
            ? "Conferindo seu pagamento..."
            : (error ?? `Pagamento confirmado. "${material?.title}" está liberado para você.`)}
        </p>
        {!loading && (
          <button
            type="button"
            onClick={() => (material ? setOpen(true) : void load(purchase))}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 font-sans text-xs font-bold text-white uppercase hover:bg-emerald-800"
          >
            {material ? <BookOpen className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
            {material ? "Abrir material" : "Conferir de novo"}
          </button>
        )}
      </div>

      {open && material && (
        <MaterialViewer
          material={material}
          purchaseQuery={purchase.query}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
