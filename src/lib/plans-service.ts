import { createServerSupabase } from "@/lib/supabase/server";
import {
  DEFAULT_PLANS,
  type AudiencePoint,
  type PlanRecord,
} from "@/lib/plans-data";

interface DbPlanRow {
  slug: string;
  name: string;
  badge: string;
  subtitle: string;
  short_description: string;
  price_cents: number;
  consultations_count: number;
  whatsapp_support_days: number;
  delivery_sla_text: string;
  highlights: unknown;
  audience_points: unknown;
  included_items: unknown;
}

const SLUG_THEME: Record<string, "wine" | "cream"> = {
  "start-nutri": "wine",
  lc30: "cream",
  lc60: "wine",
};

function mapRowToPlan(row: DbPlanRow): PlanRecord | null {
  if (
    row.slug !== "start-nutri" &&
    row.slug !== "lc30" &&
    row.slug !== "lc60"
  ) {
    return null;
  }

  return {
    slug: row.slug,
    name: row.name,
    badge: row.badge,
    subtitle: row.subtitle,
    shortDescription: row.short_description,
    priceCents: row.price_cents,
    consultationsCount: row.consultations_count,
    whatsappSupportDays: row.whatsapp_support_days,
    deliverySlaText: row.delivery_sla_text,
    highlights: Array.isArray(row.highlights)
      ? (row.highlights as string[])
      : [],
    audiencePoints: Array.isArray(row.audience_points)
      ? (row.audience_points as AudiencePoint[])
      : [],
    includedItems: Array.isArray(row.included_items)
      ? (row.included_items as string[])
      : [],
    theme: SLUG_THEME[row.slug] ?? "wine",
  };
}

/**
 * Busca planos ativos no Supabase; se ainda não houver credenciais configuradas
 * ou o banco estiver vazio, retorna o catálogo padrão fiel aos PDFs.
 */
export async function getActivePlans(): Promise<PlanRecord[]> {
  if (process.env.GITHUB_PAGES === "true") {
    return DEFAULT_PLANS;
  }

  try {
    const supabase = await createServerSupabase();
    if (!supabase) {
      return DEFAULT_PLANS;
    }

    const { data, error } = await supabase
      .from("plans")
      .select(
        "slug, name, badge, subtitle, short_description, price_cents, consultations_count, whatsapp_support_days, delivery_sla_text, highlights, audience_points, included_items"
      )
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error || !data || data.length === 0) {
      return DEFAULT_PLANS;
    }

    const mapped = (data as DbPlanRow[])
      .map(mapRowToPlan)
      .filter((p): p is PlanRecord => p !== null);

    return mapped.length > 0 ? mapped : DEFAULT_PLANS;
  } catch {
    return DEFAULT_PLANS;
  }
}
