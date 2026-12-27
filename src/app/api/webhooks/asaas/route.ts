import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyAdmin } from "@/lib/admin-notify";
import { getAsaasCustomer, verifyAsaasWebhookToken } from "@/lib/asaas";
import { sendTransactionalEmail } from "@/lib/email-resend";
import {
  buildMaterialAccessUrl,
  findStudioMaterial,
  parseMaterialReference,
} from "@/lib/material-access";
import { provisionPaidOrder } from "@/lib/order-provisioning";
import { escapeHtml } from "@/lib/security";
import { absoluteUrl } from "@/lib/site-config";
import { createAdminSupabase } from "@/lib/supabase/admin";
import {
  assertNoDbError,
  markWebhookProcessed,
  wasWebhookProcessed,
} from "@/lib/webhook-events";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface AsaasWebhookBody {
  id?: string;
  event?: string;
  payment?: {
    id?: string;
    externalReference?: string;
    billingType?: string;
    description?: string;
    customer?: string;
  };
}

/**
 * Webhook oficial Asaas:
 * - Valida `asaas-access-token` em tempo constante
 * - Grava tudo antes de marcar o aviso como processado. Se o banco falhar no meio,
 *   responde 500 e o Asaas reenvia; repetir é seguro porque cada passo é idempotente.
 * - Libera anamnese, consultas e fatura do plano, ou o material avulso comprado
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
  const payment = body?.payment;
  const paymentId = payment?.id;
  if (!body || !eventType || !payment || !paymentId) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  const eventId = body.id || `${eventType}:${paymentId}`;

  try {
    if (await wasWebhookProcessed(admin, "asaas", eventId)) {
      return NextResponse.json({ ok: true, duplicate: true }, { status: 200 });
    }

    const isPaidEvent =
      eventType === "PAYMENT_CONFIRMED" || eventType === "PAYMENT_RECEIVED";
    const materialId = parseMaterialReference(payment.externalReference);

    if (materialId) {
      // No cartão chegam dois avisos (aprovação e repasse): o e-mail sai só no
      // primeiro. No Pix só existe o PAYMENT_RECEIVED.
      if (
        eventType === "PAYMENT_CONFIRMED" ||
        (eventType === "PAYMENT_RECEIVED" && payment.billingType !== "CREDIT_CARD")
      ) {
        await deliverMaterial(admin, materialId, paymentId, payment);
      }
    } else {
      const order = await findOrder(admin, paymentId, payment.externalReference, isPaidEvent);
      if (order) await applyToOrder(admin, order, eventType, paymentId);
    }

    await markWebhookProcessed(admin, {
      provider: "asaas",
      event_id: eventId,
      event_type: eventType,
      payload: body,
    });
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    console.error("[asaas-webhook] falha ao processar; o Asaas vai reenviar", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

const ORDER_COLUMNS =
  "id, user_id, coupon_id, final_amount_cents, asaas_payment_id, asaas_invoice_url, payment_status, plans(slug, name, consultations_count)";

async function findOrder(
  admin: SupabaseClient,
  paymentId: string,
  externalReference: string | undefined,
  isPaidEvent: boolean
) {
  const { data: byPayment, error } = await admin
    .from("orders")
    .select(ORDER_COLUMNS)
    .eq("asaas_payment_id", paymentId)
    .maybeSingle();
  assertNoDbError(error, "buscar pedido");
  if (byPayment || !externalReference || !UUID_RE.test(externalReference)) return byPayment;

  // O aviso pode chegar antes de o checkout guardar o número da cobrança. A cobrança
  // leva o número do pedido, então ele serve de segunda chave. Vencimento ou exclusão
  // de uma cobrança antiga não pode mexer num pedido que já tem outra.
  const { data: byReference, error: refError } = await admin
    .from("orders")
    .select(ORDER_COLUMNS)
    .eq("id", externalReference)
    .maybeSingle();
  assertNoDbError(refError, "buscar pedido pela referência");
  return byReference && (isPaidEvent || !byReference.asaas_payment_id) ? byReference : null;
}

type OrderRow = NonNullable<Awaited<ReturnType<typeof findOrder>>>;

async function applyToOrder(
  admin: SupabaseClient,
  order: OrderRow,
  eventType: string,
  paymentId: string
) {
  const alreadyPaid =
    order.payment_status === "confirmed" || order.payment_status === "received";

  if (eventType === "PAYMENT_CONFIRMED" || eventType === "PAYMENT_RECEIVED") {
    // No cartão, o Asaas manda PAYMENT_CONFIRMED (aprovação) e, uns 30 dias depois,
    // PAYMENT_RECEIVED (repasse). O segundo aviso só atualiza o status financeiro:
    // não pode voltar o pedido para "aguardando anamnese", trocar a data do
    // pagamento nem criar outra fatura no mês do repasse.
    if (alreadyPaid) {
      if (eventType === "PAYMENT_RECEIVED" && order.payment_status !== "received") {
        const { error } = await admin
          .from("orders")
          .update({ payment_status: "received" })
          .eq("id", order.id);
        assertNoDbError(error, "atualizar repasse");
      }
      return;
    }

    // Libera anamnese, vagas de consulta (1 para LC30, 2 para LC60) e a fatura do mês
    // (Etapa 1/2: pago no gateway Asaas, aguardando OK final da Dra. Letícia).
    // Vem antes de marcar como pago: se falhar aqui, o reenvio refaz tudo.
    const planInfo = Array.isArray(order.plans) ? order.plans[0] : order.plans;
    const consultations = planInfo?.consultations_count ?? 0;
    await provisionPaidOrder(admin, {
      orderId: order.id,
      userId: order.user_id,
      planName: planInfo?.name ?? "Plano Nutricional",
      consultationsCount: consultations,
      amountCents: order.final_amount_cents ?? 0,
      asaasPaymentId: paymentId,
      asaasInvoiceUrl: order.asaas_invoice_url ?? null,
    });

    // O filtro por status garante que, com avisos simultâneos, só um envia e-mail
    // e conta o cupom.
    const { data: updated, error: payErr } = await admin
      .from("orders")
      .update({
        payment_status: eventType === "PAYMENT_RECEIVED" ? "received" : "confirmed",
        paid_at: new Date().toISOString(),
        clinical_status: "awaiting_anamnesis",
        asaas_payment_id: paymentId,
      })
      .eq("id", order.id)
      .not("payment_status", "in", "(confirmed,received)")
      .select("id");
    assertNoDbError(payErr, "marcar pedido como pago");
    if (!updated?.length) return;

    if (order.coupon_id) {
      const { error } = await admin.rpc("increment_coupon_use", {
        p_coupon_id: order.coupon_id,
      });
      if (error) console.error("[asaas-webhook] cupom não contabilizado", error);
    }

    const { data: profile } = await admin
      .from("profiles")
      .select("email, full_name")
      .eq("id", order.user_id)
      .maybeSingle();

    if (profile?.email) {
      const link = absoluteUrl("/paciente");
      await sendTransactionalEmail({
        to: profile.email,
        subject: "Inscrição confirmada! Acesse sua Área do Paciente — Dra. Letícia Cabeça",
        html: `<p>Olá, ${escapeHtml(profile.full_name || "paciente")}!</p><p>Seu pagamento foi recebido com sucesso. Agora preencha seu Questionário Clínico${
          consultations > 0 ? " e agende sua consulta por videochamada" : ""
        } na <strong>Área do Paciente</strong>:</p><p><a href="${link}">${link}</a></p><p>Entre com este mesmo e-mail (${escapeHtml(profile.email)}). Você não precisa de senha: o site envia um link de acesso para a sua caixa de entrada.</p>`,
      });
    }
    await notifyAdmin(admin, "onNewPayment", {
      subject: `Novo pagamento recebido — ${profile?.full_name || "Paciente"}`,
      html: `<p>O pagamento do pedido <strong>${order.id}</strong> foi confirmado no Asaas. Confira no <a href="${absoluteUrl("/admin#financeiro")}">Consultório Digital</a> para dar o OK final.</p>`,
    });
    return;
  }

  let update: { payment_status: string; clinical_status?: string } | null = null;
  if (eventType === "PAYMENT_OVERDUE" && !alreadyPaid) {
    update = { payment_status: "overdue" };
  } else if (eventType === "PAYMENT_REFUNDED") {
    update = { payment_status: "refunded", clinical_status: "cancelled" };
  } else if (eventType === "PAYMENT_DELETED") {
    update = { payment_status: "cancelled", clinical_status: "cancelled" };
  }
  if (update) {
    const { error } = await admin.from("orders").update(update).eq("id", order.id);
    assertNoDbError(error, "atualizar pedido");
  }
}

/** Compra avulsa: manda para quem comprou o link que abre o material pago. */
async function deliverMaterial(
  admin: SupabaseClient,
  materialId: string,
  paymentId: string,
  payment: NonNullable<AsaasWebhookBody["payment"]>
) {
  const material = await findStudioMaterial(admin, materialId);
  const link = buildMaterialAccessUrl(materialId, paymentId);
  if (!material || !link) {
    throw new Error("material pago sem cadastro ou link");
  }
  const customer = await findBuyer(admin, payment);

  const title = escapeHtml(material.title);
  if (customer?.email) {
    await sendTransactionalEmail({
      to: customer.email,
      subject: `Seu material está liberado: ${material.title}`,
      html: `<p>Olá, ${escapeHtml(customer.name || "")}!</p><p>Seu pagamento foi confirmado e o material <strong>${title}</strong> já está liberado:</p><p><a href="${link}">Abrir e baixar o material</a></p><p>Guarde este e-mail: o link é só seu e pode ser usado de novo.</p>`,
    });
  }
  await notifyAdmin(admin, "onNewPayment", {
    subject: `Material vendido — ${material.title}`,
    html: `<p><strong>${title}</strong> foi pago por ${escapeHtml(customer?.name || "cliente")} (${escapeHtml(customer?.email || "sem e-mail")}). Se a pessoa não receber o e-mail, envie este link a ela:</p><p><a href="${link}">${link}</a></p>`,
  });
}

/** E-mail digitado na compra; o cadastro do Asaas (por CPF) pode ter um endereço antigo. */
async function findBuyer(
  admin: SupabaseClient,
  payment: NonNullable<AsaasWebhookBody["payment"]>
): Promise<{ name: string; email: string } | null> {
  const code = payment.description?.match(/\((MAT-[0-9A-Z]+)\)/)?.[1];
  if (code) {
    const { data, error } = await admin
      .from("leads")
      .select("full_name, email")
      .like("message", `Compra de material ${code}:%`)
      .limit(1)
      .maybeSingle();
    assertNoDbError(error, "buscar comprador");
    if (data) return { name: data.full_name, email: data.email };
  }
  return payment.customer ? getAsaasCustomer(payment.customer) : null;
}
