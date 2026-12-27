import { NextResponse } from "next/server";
import { getPaidPlanSlugs, listStudioMaterials } from "@/lib/material-access";
import { createAdminSupabase } from "@/lib/supabase/admin";

/** GET /api/patient/materials: materiais exclusivos do plano pago da paciente, com conteúdo. */
export async function GET() {
  const admin = createAdminSupabase();
  if (!admin) return NextResponse.json({ ok: true, mode: "preview", items: [], replacedSlugs: [] });

  try {
    const { loggedIn, slugs } = await getPaidPlanSlugs(admin);
    if (!loggedIn) {
      return NextResponse.json({ ok: false, error: "Autenticação necessária." }, { status: 401 });
    }
    const { items, hiddenDefaultSlugs } = await listStudioMaterials(admin);
    return NextResponse.json({
      ok: true,
      mode: "live",
      items: items
        .filter(
          (m) =>
            m.isPublished &&
            m.pricingMode === "exclusive_plans" &&
            m.allowedPlans.some((slug) => slugs.includes(slug))
        )
        .map((m) => ({ ...m, pdfStoragePath: m.pdfStoragePath ? "__ready__" : undefined })),
      // Guias padrão que a Dra. Letícia ocultou ou trocou por uma versão própria.
      replacedSlugs: [
        ...hiddenDefaultSlugs,
        ...items.flatMap((m) => (m.sourceDefaultSlug ? [m.sourceDefaultSlug] : [m.slug])),
      ],
    });
  } catch (err) {
    console.error("[patient-materials]", err);
    return NextResponse.json(
      { ok: false, error: "Não foi possível carregar seus materiais." },
      { status: 500 }
    );
  }
}
