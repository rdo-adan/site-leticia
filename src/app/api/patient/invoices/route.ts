import { NextResponse } from "next/server";
import { sendTransactionalEmail } from "@/lib/email-resend";
import {
  checkRateLimit,
  escapeHtml,
  getClientIp,
  validateFileMagicBytes,
} from "@/lib/security";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export async function GET() {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ ok: true, mode: "preview", invoices: [] });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Autenticação necessária." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("invoices")
    .select(
      "id, order_id, reference_year, reference_month, plan_name, amount_cents, due_date, asaas_invoice_url, gateway_status, receipt_file_name, receipt_uploaded_at, nutritionist_verified, nutritionist_verified_at, nutritionist_notes"
    )
    .eq("user_id", user.id)
    .order("reference_year", { ascending: false })
    .order("reference_month", { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, error: "Erro ao carregar faturas." }, { status: 500 });
  }

  const invoices = (data ?? []).map((row) => ({
    id: row.id,
    orderId: row.order_id,
    referenceYear: row.reference_year,
    referenceMonth: row.reference_month,
    planName: row.plan_name,
    amountCents: row.amount_cents,
    dueDate: row.due_date,
    asaasInvoiceUrl: row.asaas_invoice_url,
    gatewayStatus: row.gateway_status,
    receiptFileName: row.receipt_file_name,
    receiptUploadedAt: row.receipt_uploaded_at,
    nutritionistVerified: row.nutritionist_verified,
    nutritionistVerifiedAt: row.nutritionist_verified_at,
    nutritionistNotes: row.nutritionist_notes,
  }));

  return NextResponse.json({ ok: true, mode: "live", invoices });
}

/** Paciente anexa comprovante de pagamento na Etapa 1/2 -> notifica Dra. Letícia */
export async function POST(request: Request) {
  const rl = checkRateLimit("receipt-upload", getClientIp(request), 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Muitos envios em sequência. Aguarde um minuto." },
      { status: 429 }
    );
  }
  const supabase = await createServerSupabase();
  const admin = createAdminSupabase();
  if (!supabase || !admin) {
    return NextResponse.json({ ok: true, mode: "preview" });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Autenticação necessária." }, { status: 401 });
  }

  const fd = await request.formData().catch(() => null);
  if (!fd) {
    return NextResponse.json({ ok: false, error: "Envio inválido." }, { status: 400 });
  }

  const invoiceId = String(fd.get("invoiceId") ?? "").trim();
  const file = fd.get("file");
  if (!invoiceId || !(file instanceof File) || !ALLOWED_MIME.has(file.type)) {
    return NextResponse.json(
      { ok: false, error: "Envie um comprovante em PDF, JPG, PNG ou WebP." },
      { status: 400 }
    );
  }
  if (file.size > 8 * 1024 * 1024) {
    return NextResponse.json(
      { ok: false, error: "Comprovante excede o limite de 8 MB." },
      { status: 400 }
    );
  }

  const { data: inv } = await admin
    .from("invoices")
    .select("id, order_id, user_id, reference_month, reference_year, plan_name, nutritionist_verified")
    .eq("id", invoiceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!inv) {
    return NextResponse.json({ ok: false, error: "Fatura não encontrada." }, { status: 404 });
  }

  if (inv.nutritionist_verified) {
    return NextResponse.json(
      { ok: false, error: "Esta fatura já foi conferida pela Dra. Letícia." },
      { status: 409 }
    );
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100);
  const storagePath = `${user.id}/${inv.order_id}/receipts/${Date.now()}_${safeName}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (!validateFileMagicBytes(buffer, file.type)) {
    return NextResponse.json(
      { ok: false, error: "O conteúdo do arquivo não corresponde a um PDF, JPG, PNG ou WebP válido." },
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
    // Sem arquivo guardado, a fatura não pode aparecer como "comprovante enviado".
    console.error("[patient-invoices] falha no upload do comprovante", uploadErr);
    return NextResponse.json(
      { ok: false, error: "Não foi possível guardar o comprovante. Tente de novo." },
      { status: 500 }
    );
  }

  const nowIso = new Date().toISOString();
  const { error: updateErr } = await admin
    .from("invoices")
    .update({
      gateway_status: "receipt_submitted",
      receipt_file_name: file.name,
      receipt_storage_path: storagePath,
      receipt_uploaded_at: nowIso,
    })
    .eq("id", inv.id);
  if (updateErr) {
    console.error("[patient-invoices] falha ao registrar comprovante", updateErr);
    return NextResponse.json(
      { ok: false, error: "Não foi possível registrar o comprovante. Tente de novo." },
      { status: 500 }
    );
  }

  const adminNotify = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
  if (adminNotify) {
    await sendTransactionalEmail({
      to: adminNotify,
      subject: `Comprovante anexado — Fatura ${String(inv.reference_month).padStart(2, "0")}/${inv.reference_year} (${inv.plan_name})`,
      html: `<p>Um paciente enviou o comprovante <strong>${escapeHtml(safeName)}</strong> na Área do Paciente.</p><p>Acesse o Consultório Digital (aba Financeiro &amp; Faturas) para conferir o valor e dar o <strong>OK</strong>.</p>`,
    });
  }

  return NextResponse.json({
    ok: true,
    mode: "live",
    receiptFileName: file.name,
    receiptUploadedAt: nowIso,
  });
}
