import { NextResponse } from "next/server";
import { checkMaterialAccess, findStudioMaterial } from "@/lib/material-access";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { type RichCustomMaterial } from "@/lib/studio-store";
import { createAdminSupabase } from "@/lib/supabase/admin";

/**
 * GET /api/materials/download?id=<materialId>
 * Faz download seguro de PDF pronto enviado pela Dra. Letícia:
 * - Materiais gratuitos (`free`): liberados após validação pública
 * - Exclusivos (`exclusive_plans`): exige paciente autenticado com plano ativo (ou admin)
 * - Pagos (`paid_store`): exige o link assinado da compra (`compra` + `chave`) e o pagamento confirmado no Asaas
 */
export async function GET(request: Request) {
  const rl = checkRateLimit("material-download", getClientIp(request), 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Muitas tentativas de download. Aguarde instantes." },
      { status: 429 }
    );
  }

  const params = new URL(request.url).searchParams;
  const id = params.get("id")?.trim();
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

  let mat: RichCustomMaterial | null;
  try {
    mat = await findStudioMaterial(admin, id);
    if (!mat?.pdfStoragePath || (!mat.isPublished && mat.pricingMode !== "paid_store")) {
      return NextResponse.json(
        { ok: false, error: "Arquivo PDF não encontrado." },
        { status: 404 }
      );
    }
    const denied = await checkMaterialAccess(admin, mat, params);
    if (denied) {
      return NextResponse.json({ ok: false, error: denied.error }, { status: denied.status });
    }
  } catch (err) {
    console.error("[material-download]", err);
    return NextResponse.json(
      { ok: false, error: "Não foi possível liberar o arquivo agora. Tente de novo." },
      { status: 502 }
    );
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
