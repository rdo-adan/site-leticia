import { createHmac, timingSafeEqual } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireAdminApiContext } from "@/lib/admin-auth-server";
import { getAsaasPayment } from "@/lib/asaas";
import { absoluteUrl } from "@/lib/site-config";
import type { RichCustomMaterial } from "@/lib/studio-store";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * Quem pode abrir cada material (server-only). Usado pelo download do PDF e pela
 * leitura do conteúdo, para as duas portas terem sempre a mesma regra.
 */

const PURCHASE_PREFIX = "material:";
const PAID_STATUSES = ["CONFIRMED", "RECEIVED", "RECEIVED_IN_CASH"];

/** Referência gravada na cobrança do Asaas; diz qual material foi comprado. */
export function buildMaterialReference(materialId: string): string {
  return `${PURCHASE_PREFIX}${materialId}`;
}

export function parseMaterialReference(reference: string | null | undefined): string | null {
  return reference?.startsWith(PURCHASE_PREFIX)
    ? reference.slice(PURCHASE_PREFIX.length) || null
    : null;
}

/** Assinatura do link de compra: sem ela, conhecer o número da cobrança não basta. */
function signPurchase(materialId: string, paymentId: string): string | null {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) return null;
  return createHmac("sha256", secret)
    .update(`material-access:${materialId}:${paymentId}`)
    .digest("hex");
}

export function buildMaterialAccessUrl(materialId: string, paymentId: string): string | null {
  const signature = signPurchase(materialId, paymentId);
  if (!signature) return null;
  const params = new URLSearchParams({
    material: materialId,
    compra: paymentId,
    chave: signature,
  });
  return absoluteUrl(`/materiais?${params}`);
}

export async function listStudioMaterials(admin: SupabaseClient): Promise<{
  items: RichCustomMaterial[];
  hiddenDefaultSlugs: string[];
}> {
  const { data, error } = await admin
    .from("site_settings")
    .select("value")
    .eq("key", "custom_materials_studio")
    .maybeSingle();
  if (error) throw new Error(`carregar materiais: ${error.message}`);
  const value = data?.value as {
    items?: RichCustomMaterial[];
    hiddenDefaultSlugs?: string[];
  } | null;
  return { items: value?.items ?? [], hiddenDefaultSlugs: value?.hiddenDefaultSlugs ?? [] };
}

export async function findStudioMaterial(
  admin: SupabaseClient,
  idOrSlug: string
): Promise<RichCustomMaterial | null> {
  const { items } = await listStudioMaterials(admin);
  return items.find((m) => m.id === idOrSlug || m.slug === idOrSlug) ?? null;
}

/** Planos pagos da conta logada (vazio sem login). */
export async function getPaidPlanSlugs(
  admin: SupabaseClient
): Promise<{ loggedIn: boolean; slugs: string[] }> {
  const supabase = await createServerSupabase();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!user) return { loggedIn: false, slugs: [] };

  const { data, error } = await admin
    .from("orders")
    .select("plans(slug)")
    .eq("user_id", user.id)
    .in("payment_status", ["confirmed", "received"]);
  if (error) throw new Error(`consultar planos: ${error.message}`);
  const slugs = (data ?? []).flatMap((o) => {
    const plan = Array.isArray(o.plans) ? o.plans[0] : (o.plans as { slug?: string } | null);
    return plan?.slug ? [plan.slug as string] : [];
  });
  return { loggedIn: true, slugs };
}

async function hasValidPurchase(material: RichCustomMaterial, params: URLSearchParams) {
  const paymentId = params.get("compra") ?? "";
  const received = Buffer.from(params.get("chave") ?? "", "utf8");
  if (!paymentId) return false;
  const expected = Buffer.from(signPurchase(material.id, paymentId) ?? "", "utf8");
  if (!expected.length || expected.length !== received.length) return false;
  if (!timingSafeEqual(expected, received)) return false;

  const payment = await getAsaasPayment(paymentId);
  return (
    PAID_STATUSES.includes(payment.status) &&
    parseMaterialReference(payment.externalReference) === material.id
  );
}

/** null = liberado; caso contrário, o motivo para mostrar a quem pediu. */
export async function checkMaterialAccess(
  admin: SupabaseClient,
  material: RichCustomMaterial,
  params: URLSearchParams
): Promise<{ status: number; error: string } | null> {
  if (material.pricingMode === "free") return null;
  if ((await requireAdminApiContext()).status === "ok") return null;

  if (material.pricingMode === "paid_store") {
    if (await hasValidPurchase(material, params)) return null;
    return {
      status: 403,
      error:
        "Ainda não encontramos a confirmação do pagamento deste material. No Pix ela leva alguns instantes; tente de novo em seguida.",
    };
  }

  const { loggedIn, slugs } = await getPaidPlanSlugs(admin);
  if (!loggedIn) {
    return { status: 401, error: "Faça login como paciente para abrir este material." };
  }
  if (material.allowedPlans.some((slug) => slugs.includes(slug))) return null;
  return { status: 403, error: "Material exclusivo para pacientes com plano elegível ativo." };
}
