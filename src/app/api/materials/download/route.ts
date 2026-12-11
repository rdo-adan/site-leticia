import { NextResponse } from "next/server";
import { requireAdminApiContext } from "@/lib/admin-auth-server";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { type RichCustomMaterial } from "@/lib/studio-store";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * GET /api/materials/download?id=<materialId>
 * Faz download seguro de PDF pronto enviado pela Dra. Letícia:
 * - Materiais gratuitos (`free`): liberados após validação pública
 * - Exclusivos (`exclusive_plans`): exige paciente autenticado com plano ativo (ou admin)
 * - Pagos (`paid_store`): bloqueado para não-admin antes da confirmação de compra
 */
export async function GET(request: Request) {
  const rl = checkRateLimit("material-download", getClientIp(request), 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Muitas tentativas de download. Aguarde instantes." },
      { status: 429 }
    );
  }

  const id = new URL(request.url).searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json(
      { ok: false, error: "Material não informado." },
      { status: 400 }
    );
  }

  const admin = createAdminSupabase();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Storage não configurado neste ambiente." },
      { status: 503 }
    );
  }

  const { data: row } = await admin
    .from("site_settings")
    .select("value")
    .eq("key", "custom_materials_studio")
    .maybeSingle();

  const items =
    (row?.value as { items?: RichCustomMaterial[] } | null)?.items ?? [];
  const mat = items.find((m) => m.id === id || m.slug === id);

  if (!mat || !mat.pdfStoragePath || !mat.isPublished) {
    return NextResponse.json(
      { ok: false, error: "Arquivo PDF não encontrado." },
      { status: 404 }
    );
  }

  const adminCtx = await requireAdminApiContext();
  const isAdmin = adminCtx.status === "ok";

  if (!isAdmin) {
    if (mat.pricingMode === "paid_store") {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Este PDF é um material pago. Após a confirmação do pagamento, a Dra. Letícia libera o arquivo diretamente para você.",
        },
        { status: 403 }
      );
    }

    if (mat.pricingMode === "exclusive_plans") {
      const supabase = await createServerSupabase();
      const user = supabase
        ? (await supabase.auth.getUser()).data.user
        : null;
      if (!user) {
        return NextResponse.json(
          { ok: false, error: "Faça login como paciente para baixar este material." },
          { status: 401 }
        );
      }

      const { data: orders } = await admin
        .from("orders")
        .select("payment_status, plans(slug)")
        .eq("user_id", user.id)
        .in("payment_status", ["confirmed", "received"]);

      const hasEligiblePlan = (orders ?? []).some((o) => {
        const plan = Array.isArray(o.plans) ? o.plans[0] : o.plans;
        return Boolean(
          plan?.slug &&
            mat.allowedPlans.includes(
              plan.slug as "start-nutri" | "lc30" | "lc60"
            )
        );
      });

      if (!hasEligiblePlan) {
        return NextResponse.json(
          {
            ok: false,
            error: "Material exclusivo para pacientes com plano elegível ativo.",
          },
          { status: 403 }
        );
      }
    }
  }

  const { data: fileBlob, error: dlErr } = await admin.storage
    .from("patient-dossiers")
    .download(mat.pdfStoragePath);

  if (dlErr || !fileBlob) {
    return NextResponse.json(
      { ok: false, error: "Erro ao baixar o arquivo PDF." },
      { status: 500 }
    );
  }

  const arrayBuffer = await fileBlob.arrayBuffer();
  const downloadName = (mat.pdfFileName || `${mat.slug}.pdf`).replace(
    /[^a-zA-Z0-9._-]/g,
    "_"
  );

  return new NextResponse(arrayBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${downloadName}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
