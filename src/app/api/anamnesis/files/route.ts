import { NextResponse } from "next/server";
import {
  checkRateLimit,
  getClientIp,
  validateFileMagicBytes,
} from "@/lib/security";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

const ALLOWED_CATEGORIES = new Set([
  "photo_front",
  "photo_side",
  "photo_back",
  "lab_exam",
]);

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

function sanitizeFilename(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 120);
}

export async function POST(request: Request) {
  const rl = checkRateLimit("dossier-upload", getClientIp(request), 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Muitos uploads por minuto. Aguarde instantes." },
      { status: 429 }
    );
  }
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Envio multipart/form-data inválido." },
      { status: 400 }
    );
  }

  const orderId = String(formData.get("orderId") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const file = formData.get("file");

  if (!orderId || !ALLOWED_CATEGORIES.has(category) || !(file instanceof File)) {
    return NextResponse.json(
      { ok: false, error: "Parâmetros de upload inválidos." },
      { status: 400 }
    );
  }

  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json(
      { ok: false, error: "Formato não permitido. Envie JPG, PNG, WebP ou PDF." },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Arquivo excede o limite máximo de 10 MB." },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabase();
  const admin = createAdminSupabase();

  // Modo demonstração (sem Supabase configurado)
  if (!supabase || !admin) {
    return NextResponse.json({
      ok: true,
      mode: "preview",
      storagePath: `demo/${orderId}/${category}/${sanitizeFilename(file.name)}`,
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Faça login para enviar arquivos." },
      { status: 401 }
    );
  }

  // Valida que o pedido pertence ao paciente autenticado
  const { data: order } = await admin
    .from("orders")
    .select("id")
    .eq("id", orderId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!order) {
    return NextResponse.json(
      { ok: false, error: "Pedido não encontrado para esta conta." },
      { status: 404 }
    );
  }

  const safeName = sanitizeFilename(file.name);
  const storagePath = `${user.id}/${orderId}/${category}/${Date.now()}_${safeName}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (!validateFileMagicBytes(buffer, file.type)) {
    return NextResponse.json(
      { ok: false, error: "Arquivo inválido ou corrompido. Envie um JPG, PNG, WebP ou PDF autêntico." },
      { status: 400 }
    );
  }

  const { error: uploadErr } = await admin.storage
    .from("patient-dossiers")
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadErr) {
    return NextResponse.json(
      {
        ok: false,
        error: "Erro ao armazenar arquivo na pasta do paciente.",
      },
      { status: 500 }
    );
  }

  const { data: fileRow, error: dbErr } = await admin
    .from("patient_files")
    .insert({
      order_id: orderId,
      user_id: user.id,
      category,
      file_name: file.name,
      mime_type: file.type,
      size_bytes: file.size,
      storage_path: storagePath,
    })
    .select("id, storage_path")
    .single();

  if (dbErr) {
    return NextResponse.json(
      { ok: false, error: "Erro ao registrar arquivo na pasta clínica." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "live",
    fileId: fileRow.id,
    storagePath: fileRow.storage_path,
  });
}
