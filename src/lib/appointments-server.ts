import type { SupabaseClient } from "@supabase/supabase-js";
import { assertNoDbError } from "@/lib/webhook-events";

/** Mudanças que acompanham uma consulta, iguais para o painel e para o Cal.com. */

/** Consulta marcada: o pedido sai de "aguardando" e vai para elaboração. */
export async function advanceOrderAfterBooking(admin: SupabaseClient, orderId: string) {
  const { error } = await admin
    .from("orders")
    .update({ clinical_status: "in_preparation" })
    .eq("id", orderId)
    .in("clinical_status", ["awaiting_schedule", "awaiting_anamnesis"]);
  assertNoDbError(error, "avançar pedido");
}

/** Depois do retorno (2ª consulta) há um plano novo para entregar em 48 horas. */
export async function reopenDeliveryAfterFollowUp(
  admin: SupabaseClient,
  orderId: string,
  consultationNumber: number
) {
  if (consultationNumber < 2) return;
  const { error } = await admin
    .from("orders")
    .update({ clinical_status: "in_preparation" })
    .eq("id", orderId)
    .eq("clinical_status", "delivered_dietsystem");
  assertNoDbError(error, "reabrir entrega");
}
