import { NextResponse } from "next/server";
import { verifyAsaasWebhookToken } from "@/lib/asaas";
import { sendTransactionalEmail } from "@/lib/email-resend";
import { createAdminSupabase } from "@/lib/supabase/admin";

interface AsaasWebhookBody {
  id?: string;
  event?: string;
  payment?: {
    id?: string;
    externalReference?: string;
    status?: string;
    value?: number;
  };
}

/**
 * Webhook oficial Asaas (idempotente):
 * - Valida `asaas-access-token` em tempo constante
 * - Evita reprocessamento via tabela `public.webhook_events`
 * - Atualiza status de pagamento/clínico e libera anamnese + slots de consulta
 */
export async function POST(request: Request) {
  const token = request.headers.get("asaas-access-token");
  if (!verifyAsaasWebhookToken(token)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminSupabase();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase service_role not configured" },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => null)) as AsaasWebhookBody | null;
  const eventType = body?.event;
  const paymentId = body?.payment?.id;
  const eventId = body?.id || `${eventType}:${paymentId}`;

  if (!eventType || !paymentId) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  // Idempotência: ignora evento já processado
  const { error: dupError } = await admin.from("webhook_events").insert({
    provider: "asaas",
    event_id: eventId,
    event_type: eventType,
    payload: body,
  });

  if (dupError) {
    if (dupError.code === "23505") {
      return NextResponse.json({ ok: true, duplicate: true }, { status: 200 });
    }
    console.error("[asaas-webhook] falha ao registrar evento", dupError);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }

  // Localiza pedido correspondente
  const { data: order } = await admin
    .from("orders")
    .select(
      "id, user_id, plan_id, coupon_id, final_amount_cents, asaas_invoice_url, payment_status, plans(slug, name, consultations_count)"
    )
    .eq("asaas_payment_id", paymentId)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ ok: true, ignored: "order_not_found" }, { status: 200 });
  }

  if (eventType === "PAYMENT_CONFIRMED" || eventType === "PAYMENT_RECEIVED") {
    const wasAlreadyPaid =
      order.payment_status === "confirmed" ||
      order.payment_status === "received";

    await admin
      .from("orders")
      .update({
        payment_status:
          eventType === "PAYMENT_RECEIVED" ? "received" : "confirmed",
        paid_at: new Date().toISOString(),
        clinical_status: "awaiting_anamnesis",
      })
      .eq("id", order.id);

    // Libera formulário de anamnese (idempotente por UNIQUE(order_id))
    await admin.from("anamnesis_forms").upsert(
      {
        order_id: order.id,
        user_id: order.user_id,
        status: "draft",
      },
      { onConflict: "order_id", ignoreDuplicates: true }
    );

    // Libera slots de consulta (1 para LC30, 2 para LC60)
    const planInfo = Array.isArray(order.plans) ? order.plans[0] : order.plans;
    const consultations = planInfo?.consultations_count ?? 0;

    if (consultations > 0) {
      const slots = Array.from({ length: consultations }, (_, i) => ({
        order_id: order.id,
        user_id: order.user_id,
        consultation_number: i + 1,
        status: "pending_schedule",
      }));
      await admin.from("appointments").upsert(slots, {
        onConflict: "order_id,consultation_number",
        ignoreDuplicates: true,
      });
    }

    // Cria/atualiza fatura mensal (Etapa 1/2: pago no gateway Asaas, aguardando OK final da Dra. Letícia)
    const paidNow = new Date();
    await admin.from("invoices").upsert(
      {
        order_id: order.id,
        user_id: order.user_id,
        reference_year: paidNow.getFullYear(),
        reference_month: paidNow.getMonth() + 1,
        plan_name: planInfo?.name ?? "Plano Nutricional",
        amount_cents: order.final_amount_cents ?? 0,
        due_date: paidNow.toISOString().slice(0, 10),
        asaas_payment_id: paymentId,
        asaas_invoice_url: order.asaas_invoice_url ?? null,
        gateway_status: "paid_gateway",
      },
      { onConflict: "order_id,reference_year,reference_month" }
    );

    // Incrementa uso do cupom apenas na primeira confirmação
    if (!wasAlreadyPaid && order.coupon_id) {
      await admin.rpc("increment_coupon_use", {
        p_coupon_id: order.coupon_id,
      });
    }

    // Dispara e-mail transacional via Resend (quando configurado no .env)
    if (!wasAlreadyPaid) {
      const { data: profile } = await admin
        .from("profiles")
        .select("email, full_name")
        .eq("id", order.user_id)
        .maybeSingle();

      if (profile?.email) {
        await sendTransactionalEmail({
          to: profile.email,
          subject: "Inscrição confirmada! Acesse sua Área do Paciente — Dra. Letícia Cabeça",
          html: `<p>Olá, ${profile.full_name || "paciente"}!</p><p>Seu pagamento foi recebido com sucesso. Acesse agora sua <strong>Área do Paciente</strong> para preencher seu Questionário Clínico${
            consultations > 0 ? " e agendar sua consulta por videochamada" : ""
          }.</p>`,
        });
      }
      const adminNotify = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
      if (adminNotify) {
        await sendTransactionalEmail({
          to: adminNotify,
          subject: `Novo pagamento recebido — ${profile?.full_name || "Paciente"}`,
          html: `<p>O pagamento do pedido <strong>${order.id}</strong> foi confirmado no Asaas. Confira no Consultório Digital (/admin) para dar o OK final.</p>`,
        });
      }
    }
  } else if (eventType === "PAYMENT_OVERDUE") {
    await admin
      .from("orders")
      .update({ payment_status: "overdue" })
      .eq("id", order.id);
  } else if (eventType === "PAYMENT_REFUNDED") {
    await admin
      .from("orders")
      .update({ payment_status: "refunded", clinical_status: "cancelled" })
      .eq("id", order.id);
  } else if (eventType === "PAYMENT_DELETED") {
    await admin
      .from("orders")
      .update({ payment_status: "cancelled", clinical_status: "cancelled" })
      .eq("id", order.id);
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
