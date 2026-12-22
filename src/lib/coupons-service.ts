import { isDemoModeEnabled } from "@/lib/demo-auth";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { getDefaultPlanBySlug } from "@/lib/plans-data";

export interface CouponValidationResult {
  valid: boolean;
  code: string;
  couponId?: string;
  description?: string;
  discountType?: "percent" | "fixed_cents";
  discountValue?: number;
  originalAmountCents: number;
  discountAmountCents: number;
  finalAmountCents: number;
  reason?:
    | "empty"
    | "not_found"
    | "inactive"
    | "expired"
    | "limit_reached"
    | "plan_not_eligible"
    | "unavailable";
}

interface FallbackCoupon {
  code: string;
  description: string;
  discountType: "percent" | "fixed_cents";
  discountValue: number;
  applicablePlanSlugs: string[] | null;
}

/**
 * Cupons fictícios, só do Modo Demonstração. Os de verdade são criados e
 * administrados pela Dra. Letícia em /admin -> Cupons e ficam apenas no banco:
 * nunca escreva um código real aqui nem nos textos do site.
 */
const DEMO_COUPONS: FallbackCoupon[] = [
  {
    code: "TESTE10",
    description: "Demonstração: 10% de desconto em todos os planos",
    discountType: "percent",
    discountValue: 10,
    applicablePlanSlugs: null,
  },
  {
    code: "TESTESTART",
    description: "Demonstração: 10% de desconto no Start Nutri",
    discountType: "percent",
    discountValue: 10,
    applicablePlanSlugs: ["start-nutri"],
  },
];

export function computeDiscountCents(
  originalCents: number,
  discountType: "percent" | "fixed_cents",
  discountValue: number
): number {
  if (discountType === "percent") {
    return Math.min(
      originalCents,
      Math.round((originalCents * discountValue) / 100)
    );
  }
  return Math.min(originalCents, Math.max(0, discountValue));
}

/** Validação do Modo Demonstração, no servidor. */
function validateDemoCoupon(
  rawCode: string,
  planSlug: string,
  originalAmountCents: number
): CouponValidationResult {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return {
      valid: false,
      code: "",
      originalAmountCents,
      discountAmountCents: 0,
      finalAmountCents: originalAmountCents,
      reason: "empty",
    };
  }

  const found = isDemoModeEnabled()
    ? DEMO_COUPONS.find((c) => c.code === code)
    : undefined;
  if (!found) {
    return {
      valid: false,
      code,
      originalAmountCents,
      discountAmountCents: 0,
      finalAmountCents: originalAmountCents,
      reason: "not_found",
    };
  }

  if (
    found.applicablePlanSlugs &&
    !found.applicablePlanSlugs.includes(planSlug)
  ) {
    return {
      valid: false,
      code,
      originalAmountCents,
      discountAmountCents: 0,
      finalAmountCents: originalAmountCents,
      reason: "plan_not_eligible",
    };
  }

  const discountAmountCents = computeDiscountCents(
    originalAmountCents,
    found.discountType,
    found.discountValue
  );

  return {
    valid: true,
    code: found.code,
    description: found.description,
    discountType: found.discountType,
    discountValue: found.discountValue,
    originalAmountCents,
    discountAmountCents,
    finalAmountCents: Math.max(0, originalAmountCents - discountAmountCents),
  };
}

/**
 * Validação oficial server-side (consulta Supabase `public.coupons` com service_role;
 * sem Supabase, só aceita os cupons fictícios do Modo Demonstração).
 */
export async function validateCouponServer(
  rawCode: string,
  planSlug: string
): Promise<CouponValidationResult> {
  const code = rawCode.trim().toUpperCase();
  const fallbackPlan = getDefaultPlanBySlug(planSlug);
  const admin = createAdminSupabase();

  let originalAmountCents = fallbackPlan?.priceCents ?? 10000;

  if (!admin) {
    return validateDemoCoupon(code, planSlug, originalAmountCents);
  }

  const { data: planRow } = await admin
    .from("plans")
    .select("price_cents")
    .eq("slug", planSlug)
    .eq("is_active", true)
    .maybeSingle();

  if (planRow?.price_cents) {
    originalAmountCents = planRow.price_cents;
  }

  if (!code) {
    return {
      valid: false,
      code: "",
      originalAmountCents,
      discountAmountCents: 0,
      finalAmountCents: originalAmountCents,
      reason: "empty",
    };
  }

  const { data: coupon } = await admin
    .from("coupons")
    .select(
      "id, code, description, discount_type, discount_value, applicable_plan_slugs, max_uses, current_uses, expires_at, is_active"
    )
    .eq("code", code)
    .maybeSingle();

  if (!coupon) {
    return {
      valid: false,
      code,
      originalAmountCents,
      discountAmountCents: 0,
      finalAmountCents: originalAmountCents,
      reason: "not_found",
    };
  }

  if (!coupon.is_active) {
    return {
      valid: false,
      code,
      originalAmountCents,
      discountAmountCents: 0,
      finalAmountCents: originalAmountCents,
      reason: "inactive",
    };
  }

  if (coupon.expires_at && new Date(coupon.expires_at) <= new Date()) {
    return {
      valid: false,
      code,
      originalAmountCents,
      discountAmountCents: 0,
      finalAmountCents: originalAmountCents,
      reason: "expired",
    };
  }

  if (
    coupon.max_uses !== null &&
    coupon.current_uses >= coupon.max_uses
  ) {
    return {
      valid: false,
      code,
      originalAmountCents,
      discountAmountCents: 0,
      finalAmountCents: originalAmountCents,
      reason: "limit_reached",
    };
  }

  const slugs = coupon.applicable_plan_slugs as string[] | null;
  if (slugs && slugs.length > 0 && !slugs.includes(planSlug)) {
    return {
      valid: false,
      code,
      originalAmountCents,
      discountAmountCents: 0,
      finalAmountCents: originalAmountCents,
      reason: "plan_not_eligible",
    };
  }

  const discountType = coupon.discount_type as "percent" | "fixed_cents";
  const discountAmountCents = computeDiscountCents(
    originalAmountCents,
    discountType,
    coupon.discount_value
  );

  return {
    valid: true,
    code: coupon.code,
    couponId: coupon.id,
    description: coupon.description ?? undefined,
    discountType,
    discountValue: coupon.discount_value,
    originalAmountCents,
    discountAmountCents,
    finalAmountCents: Math.max(0, originalAmountCents - discountAmountCents),
  };
}
