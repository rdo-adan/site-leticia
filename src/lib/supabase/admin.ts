import { createClient } from "@supabase/supabase-js";

/**
 * Cliente privilegiado (service_role) — usar SOMENTE em Route Handlers
 * confiáveis (webhooks Asaas/Cal.com, validação de cupons, criação de pedidos).
 * Jamais importar em Client Components!
 */
export function createAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
