import { NextResponse } from "next/server";
import { verifyAsaasWebhookToken } from "@/lib/asaas";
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
      "id, user_id, plan_id, coupon_id, payment_status, plans(slug, consultations_count)"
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

    // Incrementa uso do cupom apenas na primeira confirmação
    if (!wasAlreadyPaid && order.coupon_id) {
      await admin.rpc("increment_coupon_use", {
        p_coupon_id: order.coupon_id,
      });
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
