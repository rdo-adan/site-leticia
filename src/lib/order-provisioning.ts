import type { SupabaseClient } from "@supabase/supabase-js";
import { assertNoDbError } from "@/lib/webhook-events";

interface ProvisionPaidOrderInput {
  orderId: string;
  userId: string;
  planName: string;
  /** Consultas por videochamada do plano (0 = Start Nutri, 1 = LC30, 2 = LC60). */
  consultationsCount: number;
  amountCents: number;
  /** Cobrança do Asaas, quando o pagamento veio pelo site. */
  asaasPaymentId?: string | null;
  asaasInvoiceUrl?: string | null;
  /** true quando a própria Dra. Letícia registrou o pagamento (cadastro manual). */
  verifiedByNutritionist?: boolean;
}

/**
 * Libera o que um pedido pago precisa: formulário de anamnese, vagas de consulta
 * e a fatura do mês. Usado pelo webhook do Asaas e pelo cadastro manual do painel,
 * para que os dois caminhos deixem o paciente com as mesmas coisas.
 * Tudo é idempotente (pode rodar de novo sem duplicar). Lança erro se o banco falhar.
 */
export async function provisionPaidOrder(
  admin: SupabaseClient,
  input: ProvisionPaidOrderInput
): Promise<void> {
  const { error: formErr } = await admin.from("anamnesis_forms").upsert(
    {
      order_id: input.orderId,
      user_id: input.userId,
      status: "draft",
    },
    { onConflict: "order_id", ignoreDuplicates: true }
  );
  assertNoDbError(formErr, "liberar anamnese");

  if (input.consultationsCount > 0) {
    const slots = Array.from({ length: input.consultationsCount }, (_, i) => ({
      order_id: input.orderId,
      user_id: input.userId,
      consultation_number: i + 1,
      status: "pending_schedule",
    }));
    const { error: slotsErr } = await admin.from("appointments").upsert(slots, {
      onConflict: "order_id,consultation_number",
      ignoreDuplicates: true,
    });
    assertNoDbError(slotsErr, "liberar consultas");
  }

  const paidNow = new Date();
  const nowIso = paidNow.toISOString();
  const { error: invoiceErr } = await admin.from("invoices").upsert(
    {
      order_id: input.orderId,
      user_id: input.userId,
      reference_year: paidNow.getFullYear(),
      reference_month: paidNow.getMonth() + 1,
      plan_name: input.planName,
      amount_cents: input.amountCents,
      due_date: nowIso.slice(0, 10),
      asaas_payment_id: input.asaasPaymentId ?? null,
      asaas_invoice_url: input.asaasInvoiceUrl ?? null,
      gateway_status: "paid_gateway",
      ...(input.verifiedByNutritionist
        ? { nutritionist_verified: true, nutritionist_verified_at: nowIso }
        : {}),
    },
    { onConflict: "order_id,reference_year,reference_month" }
  );
  assertNoDbError(invoiceErr, "criar fatura");
}
