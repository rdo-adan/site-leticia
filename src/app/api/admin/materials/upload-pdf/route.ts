import { NextResponse } from "next/server";
import { requireAdminApiContext } from "@/lib/admin-auth-server";
import {
  checkRateLimit,
  getClientIp,
  validateFileMagicBytes,
} from "@/lib/security";

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB (limite do bucket patient-dossiers)

function sanitizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 100);
}

/**
 * POST /api/admin/materials/upload-pdf
 * Permite que apenas a Dra. Letícia envie um arquivo .PDF pronto (gratuito, exclusivo ou pago)
 * para o Storage privado do Supabase (`patient-dossiers/materials-catalog/...`).
 */
export async function POST(request: Request) {
  const rl = checkRateLimit("admin-pdf-upload", getClientIp(request), 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Muitos uploads por minuto. Aguarde instantes." },
      { status: 429 }
    );
  }

  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json(
      { ok: false, error: "Acesso restrito à administração." },
      { status: 403 }
    );
  }

  const fd = await request.formData().catch(() => null);
  const file = fd?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { ok: false, error: "Selecione um arquivo PDF." },
      { status: 400 }
    );
  }

  if (file.type !== "application/pdf") {
    return NextResponse.json(
      { ok: false, error: "Envie apenas arquivos no formato PDF (.pdf)." },
      { status: 400 }
    );
  }

  if (file.size > MAX_PDF_BYTES) {
    return NextResponse.json(
      { ok: false, error: "O PDF excede o limite de 10 MB." },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!validateFileMagicBytes(buffer, "application/pdf")) {
    return NextResponse.json(
      { ok: false, error: "Arquivo inválido: o conteúdo não é um PDF autêntico." },
      { status: 400 }
    );
  }

  const safeName = sanitizeName(file.name.endsWith(".pdf") ? file.name : `${file.name}.pdf`);
  const storagePath = `materials-catalog/${Date.now()}_${safeName}`;

  const { error: uploadErr } = await ctx.admin.storage
    .from("patient-dossiers")
    .upload(storagePath, buffer, {
      contentType: "application/pdf",
      upsert: true,
    });

  if (uploadErr) {
    return NextResponse.json(
      { ok: false, error: "Não foi possível salvar o PDF no armazenamento." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "live",
    storagePath,
    fileName: safeName,
    sizeBytes: file.size,
  });
}
