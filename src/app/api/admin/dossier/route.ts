import { NextResponse } from "next/server";
import { requireAdminApiContext } from "@/lib/admin-auth-server";

/**
 * GET /api/admin/dossier?orderId=...
 * Pasta clínica real de um pedido (anamnese + arquivos enviados), só para a
 * Dra. Letícia. Os arquivos saem como links assinados de 2 minutos do bucket
 * privado; nada fica público.
 */
export async function GET(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview", anamnesis: null, files: [] });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const orderId = new URL(request.url).searchParams.get("orderId")?.trim();
  if (!orderId || !/^[0-9a-f-]{36}$/i.test(orderId)) {
    return NextResponse.json({ ok: false, error: "orderId inválido." }, { status: 400 });
  }

  const { data: form, error: formErr } = await ctx.admin
    .from("anamnesis_forms")
    .select("status, answers, ai_body_analysis, submitted_at, updated_at")
    .eq("order_id", orderId)
    .maybeSingle();

  if (formErr) {
    return NextResponse.json({ ok: false, error: "Erro ao carregar a anamnese." }, { status: 500 });
  }

  const { data: fileRows } = await ctx.admin
    .from("patient_files")
    .select("id, category, file_name, mime_type, size_bytes, storage_path, created_at")
    .eq("order_id", orderId)
    .neq("category", "report_pdf")
    .order("created_at", { ascending: true });

  const files = await Promise.all(
    (fileRows ?? []).map(async (f) => {
      const { data: signed } = await ctx.admin.storage
        .from("patient-dossiers")
        .createSignedUrl(f.storage_path, 120);
      return {
        id: f.id,
        category: f.category,
        fileName: f.file_name,
        mimeType: f.mime_type,
        sizeBytes: f.size_bytes,
        storagePath: f.storage_path,
        uploadedAt: f.created_at,
        signedUrl: signed?.signedUrl ?? null,
      };
    })
  );

  return NextResponse.json({
    ok: true,
    mode: "live",
    anamnesis: form
      ? {
          status: form.status,
          answers: form.answers ?? {},
          aiBodyAnalysis: form.ai_body_analysis ?? null,
          submittedAt: form.submitted_at,
          updatedAt: form.updated_at,
        }
      : null,
    files,
  });
}
