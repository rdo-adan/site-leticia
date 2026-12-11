import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiContext } from "@/lib/admin-auth-server";
import { sendTransactionalEmail } from "@/lib/email-resend";
import { escapeHtml } from "@/lib/security";
import { formatBRL } from "@/lib/utils";

export async function GET() {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview", invoices: [] });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const { data, error } = await ctx.admin
    .from("invoices")
    .select(
      "id, order_id, reference_year, reference_month, plan_name, amount_cents, due_date, asaas_invoice_url, gateway_status, receipt_file_name, receipt_uploaded_at, nutritionist_verified, nutritionist_verified_at, nutritionist_notes, profiles!invoices_user_id_fkey(full_name, email)"
    )
    .order("reference_year", { ascending: false })
    .order("reference_month", { ascending: false })
    .limit(200);

  if (error) {
    return NextResponse.json({ ok: false, error: "Erro ao listar faturas." }, { status: 500 });
  }

  const invoices = (data ?? []).map((row) => {
    const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      id: row.id,
      orderId: row.order_id,
      patientName: prof?.full_name || "Paciente",
      patientEmail: prof?.email || "",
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
    };
  });

  return NextResponse.json({ ok: true, mode: "live", invoices });
}

const toggleOkSchema = z.object({
  invoiceId: z.string().min(1),
  verified: z.boolean(),
  notes: z.string().max(400).optional(),
});

export async function PATCH(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = toggleOkSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Dados inválidos." }, { status: 400 });
  }

  const { invoiceId, verified, notes } = parsed.data;
  const nowIso = new Date().toISOString();

  const { data: updated, error } = await ctx.admin
    .from("invoices")
    .update({
      nutritionist_verified: verified,
      nutritionist_verified_at: verified ? nowIso : null,
      nutritionist_verified_by: verified ? ctx.userId : null,
      nutritionist_notes: notes ?? null,
    })
    .eq("id", invoiceId)
    .select("id, plan_name, amount_cents, reference_month, reference_year, profiles(email, full_name)")
    .single();

  if (error || !updated) {
    return NextResponse.json({ ok: false, error: "Erro ao atualizar fatura." }, { status: 500 });
  }

  if (verified) {
    const profile = Array.isArray(updated.profiles)
      ? updated.profiles[0]
      : updated.profiles;
    if (profile?.email) {
      await sendTransactionalEmail({
        to: profile.email,
        subject: `Pagamento confirmado (OK) — ${updated.plan_name} · Dra. Letícia Cabeça`,
        html: `<p>Olá, ${escapeHtml(profile.full_name || "paciente")}!</p><p>A Dra. Letícia conferiu e confirmou o recebimento da sua fatura de <strong>${String(
          updated.reference_month
        ).padStart(2, "0")}/${updated.reference_year}</strong> no valor de <strong>${formatBRL(
          updated.amount_cents
        )}</strong>.</p><p>Seu comprovante oficial em PDF já está disponível na sua Área do Paciente.</p>`,
      });
    }
  }

  return NextResponse.json({ ok: true, mode: "live", invoice: updated });
}

const createInvoiceSchema = z.object({
  orderId: z.string().uuid(),
  referenceYear: z.number().int().min(2024).max(2100),
  referenceMonth: z.number().int().min(1).max(12),
  amountCents: z.number().int().min(0).max(500_000),
});

/** POST /api/admin/invoices — Dra. Letícia lança uma fatura mensal manual para um pedido. */
export async function POST(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const parsed = createInvoiceSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Dados da fatura inválidos." }, { status: 400 });
  }
  const p = parsed.data;

  const { data: order } = await ctx.admin
    .from("orders")
    .select("id, user_id, plans(name)")
    .eq("id", p.orderId)
    .maybeSingle();
  if (!order) {
    return NextResponse.json({ ok: false, error: "Pedido não encontrado." }, { status: 404 });
  }
  const plan = Array.isArray(order.plans) ? order.plans[0] : order.plans;

  const { error } = await ctx.admin.from("invoices").insert({
    order_id: order.id,
    user_id: order.user_id,
    reference_year: p.referenceYear,
    reference_month: p.referenceMonth,
    plan_name: plan?.name ?? "Plano",
    amount_cents: p.amountCents,
    due_date: `${p.referenceYear}-${String(p.referenceMonth).padStart(2, "0")}-10`,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, error: "Já existe fatura deste mês para o paciente, ou houve erro ao salvar." },
      { status: 409 }
    );
  }

  return NextResponse.json({ ok: true, mode: "live" });
}
