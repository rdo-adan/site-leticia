import type { SupabaseClient } from "@supabase/supabase-js";
import { sendTransactionalEmail } from "@/lib/email-resend";
import type { BrandProfileConfig } from "@/lib/studio-store";

/**
 * Avisa a Dra. Letícia por e-mail (ADMIN_NOTIFICATION_EMAIL), respeitando os
 * avisos que ela desligou em "Minha conta". Server-only.
 * O aviso é um extra: se falhar, a operação que o disparou continua valendo.
 */
export async function notifyAdmin(
  admin: SupabaseClient,
  kind: keyof BrandProfileConfig["notifications"],
  message: { subject: string; html: string }
): Promise<void> {
  const to = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
  if (!to) return;

  const { data } = await admin
    .from("site_settings")
    .select("value")
    .eq("key", "profile_brand")
    .maybeSingle();
  const prefs = (data?.value as Partial<BrandProfileConfig> | null)?.notifications;
  if (prefs?.[kind] === false) return;

  const result = await sendTransactionalEmail({ to, ...message });
  if (!result.sent) console.error(`[admin-notify] aviso "${kind}" não enviado`);
}
