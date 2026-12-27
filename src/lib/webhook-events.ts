import type { SupabaseClient } from "@supabase/supabase-js";

type Provider = "asaas" | "calcom";

/** Para a rota responder 500: o Asaas/Cal.com reenvia o aviso depois. */
export function assertNoDbError(
  error: { message: string } | null | undefined,
  step: string
): void {
  if (error) throw new Error(`${step}: ${error.message}`);
}

export async function wasWebhookProcessed(
  admin: SupabaseClient,
  provider: Provider,
  eventId: string
): Promise<boolean> {
  const { data, error } = await admin
    .from("webhook_events")
    .select("id")
    .eq("provider", provider)
    .eq("event_id", eventId)
    .maybeSingle();
  assertNoDbError(error, "consultar aviso");
  return Boolean(data);
}

/**
 * Só é chamada DEPOIS de tudo gravado. Registrar antes fazia o reenvio de um
 * aviso que falhou no meio ser ignorado como repetido, e o pagamento se perdia.
 */
export async function markWebhookProcessed(
  admin: SupabaseClient,
  event: { provider: Provider; event_id: string; event_type: string; payload: unknown }
): Promise<void> {
  const { error } = await admin.from("webhook_events").insert(event);
  // 23505: o mesmo aviso chegou duas vezes ao mesmo tempo e já foi registrado.
  if (error?.code !== "23505") assertNoDbError(error, "registrar aviso");
}
