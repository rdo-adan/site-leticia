import { notFound } from "next/navigation";
import { AdminContent } from "@/components/sections/AdminContent";
import { requireAdminApiContext } from "@/lib/admin-auth-server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Área Restrita | Dra. Letícia Cabeça",
  description: "Área administrativa restrita.",
  robots: { index: false, follow: false },
};

/**
 * Proteção server-side estrita:
 * - Quando Supabase está ativo, valida sessão + role='admin' + 2FA (se habilitado)
 *   NO SERVIDOR antes de enviar qualquer HTML ou JS do painel.
 * - Qualquer visitante anônimo ou paciente logado recebe HTTP 404 real (`notFound()`),
 *   ocultando a existência da rota administrativa.
 */
export default async function AdminPage() {
  const ctx = await requireAdminApiContext();

  if (ctx.status !== "ok" && ctx.status !== "preview") {
    notFound();
  }

  return <AdminContent />;
}
