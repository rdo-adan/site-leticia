import { NextResponse } from "next/server";
import { checkMaterialAccess, findStudioMaterial } from "@/lib/material-access";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { createAdminSupabase } from "@/lib/supabase/admin";

/**
 * GET /api/materials/content?id=<materialId>[&compra=<cobrança>&chave=<assinatura>]
 * Conteúdo completo de um material, só para quem tem direito a ele.
 */
export async function GET(request: Request) {
  const rl = checkRateLimit("material-content", getClientIp(request), 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Muitas tentativas. Aguarde instantes." },
      { status: 429 }
    );
  }

  const params = new URL(request.url).searchParams;
  const id = params.get("id")?.trim();
  const admin = createAdminSupabase();
  if (!id || !admin) {
    return NextResponse.json({ ok: false, error: "Material não encontrado." }, { status: 404 });
  }

  try {
    const material = await findStudioMaterial(admin, id);
    // Quem já comprou continua abrindo mesmo que o material saia da vitrine.
    if (!material || (!material.isPublished && material.pricingMode !== "paid_store")) {
      return NextResponse.json({ ok: false, error: "Material não encontrado." }, { status: 404 });
    }
    const denied = await checkMaterialAccess(admin, material, params);
    if (denied) {
      return NextResponse.json({ ok: false, error: denied.error }, { status: denied.status });
    }
    return NextResponse.json({
      ok: true,
      material: { ...material, pdfStoragePath: material.pdfStoragePath ? "__ready__" : undefined },
    });
  } catch (err) {
    console.error("[material-content]", err);
    return NextResponse.json(
      { ok: false, error: "Não foi possível abrir o material agora. Tente de novo." },
      { status: 502 }
    );
  }
}
