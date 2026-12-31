import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiContext } from "@/lib/admin-auth-server";
import { sendTransactionalEmail } from "@/lib/email-resend";
import { escapeHtml } from "@/lib/security";
import { absoluteUrl } from "@/lib/site-config";
import type { createAdminSupabase } from "@/lib/supabase/admin";

const upsertMealPlanSchema = z.object({
  orderId: z.string().min(1),
  title: z.string().min(2).max(160),
  subtitle: z.string().max(300).optional().default(""),
  dailyKcalTarget: z.number().int().min(800).max(6000),
  proteinTargetG: z.number().int().min(20).max(400),
  carbsTargetG: z.number().int().min(20).max(800),
  fatTargetG: z.number().int().min(15).max(300),
  waterTargetLiters: z.number().min(0.5).max(10),
  generalNotes: z.string().max(2500).optional().default(""),
  meals: z
    .array(z.object({ items: z.array(z.object({ food: z.string() }).passthrough()) }).passthrough())
    .refine((meals) => meals.some((m) => m.items.some((i) => i.food.trim())), "Dieta sem alimentos"),
  shoppingList: z.array(z.unknown()),
});

const replySchema = z.object({
  mealPlanId: z.string().min(1).optional(),
  orderId: z.string().min(1).optional(),
  mealId: z.string().nullable().optional(),
  message: z.string().trim().min(2).max(1500),
});

/**
 * Alergias e aversões do questionário deste pedido. Se ele ainda não respondeu
 * (renovação de plano, por exemplo), vale o último questionário da mesma pessoa.
 * null = não há resposta para conferir.
 */
async function loadRestrictions(
  admin: NonNullable<ReturnType<typeof createAdminSupabase>>,
  orderId: string
): Promise<{ allergies: string; dislikes: string } | null | "error"> {
  const { data: order, error: orderError } = await admin
    .from("orders")
    .select("user_id")
    .eq("id", orderId)
    .maybeSingle();
  if (orderError) return "error";
  if (!order) return null;
  const { data: forms, error: formsError } = await admin
    .from("anamnesis_forms")
    .select("order_id, answers")
    .eq("user_id", order.user_id)
    .order("updated_at", { ascending: false });

  if (formsError) return "error";

  const answered = (forms ?? [])
    .map((f) => {
      const a = (f.answers ?? {}) as Record<string, unknown>;
      const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
      return {
        orderId: f.order_id,
        allergies: text(a.allergiesIntolerances),
        dislikes: text(a.dislikedFoods),
      };
    })
    .filter((f) => f.allergies);
  const form = answered.find((f) => f.orderId === orderId) ?? answered[0];
  return form ? { allergies: form.allergies, dislikes: form.dislikes } : null;
}

/**
 * GET /api/admin/meal-plan?orderId=...
 * Carrega o plano alimentar e comentários em tempo real de um paciente específico.
 */
export async function GET(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview", mealPlan: null, comments: [] });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get("orderId")?.trim();
  if (!orderId) {
    return NextResponse.json({ ok: false, error: "orderId obrigatório." }, { status: 400 });
  }

  const [{ data: plan, error: planError }, restrictions] = await Promise.all([
    ctx.admin.from("meal_plans").select("*").eq("order_id", orderId).maybeSingle(),
    loadRestrictions(ctx.admin, orderId),
  ]);
  // Sem isto, uma falha do banco pareceria "paciente sem dieta" e a próxima
  // publicação apagaria a dieta existente.
  if (planError || restrictions === "error") {
    return NextResponse.json({ ok: false, error: "Erro ao carregar a dieta." }, { status: 500 });
  }

  if (!plan) {
    return NextResponse.json({ ok: true, mode: "live", mealPlan: null, comments: [], restrictions });
  }

  const { data: commentRows } = await ctx.admin
    .from("meal_plan_comments")
    .select("id, meal_id, author_role, author_name, tag, message, resolved, created_at")
    .eq("meal_plan_id", plan.id)
    .order("created_at", { ascending: true });

  return NextResponse.json({
    ok: true,
    mode: "live",
    restrictions,
    mealPlan: {
      id: plan.id,
      orderId: plan.order_id,
      title: plan.title,
      subtitle: plan.subtitle ?? "",
      dailyKcalTarget: plan.daily_kcal_target ?? 1800,
      proteinTargetG: plan.protein_target_g ?? 120,
      carbsTargetG: plan.carbs_target_g ?? 180,
      fatTargetG: plan.fat_target_g ?? 60,
      waterTargetLiters: Number(plan.water_target_liters ?? 2.2),
      generalNotes: plan.general_notes ?? "",
      meals: Array.isArray(plan.meals) ? plan.meals : [],
      shoppingList: Array.isArray(plan.shopping_list) ? plan.shopping_list : [],
      version: plan.version ?? 1,
      updatedAt: plan.updated_at,
    },
    comments: (commentRows ?? []).map((c) => ({
      id: c.id,
      mealId: c.meal_id,
      authorRole: c.author_role,
      authorName: c.author_name,
      tag: c.tag,
      message: c.message,
      resolved: c.resolved,
      createdAt: c.created_at,
    })),
  });
}

export async function PUT(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const parsed = upsertMealPlanSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Dados da dieta inválidos." }, { status: 400 });
  }

  const p = parsed.data;
  const { data: order } = await ctx.admin
    .from("orders")
    .select("id, user_id, profiles(email, full_name)")
    .eq("id", p.orderId)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ ok: false, error: "Pedido não encontrado." }, { status: 404 });
  }

  const { data: existing, error: existingErr } = await ctx.admin
    .from("meal_plans")
    .select("id, version")
    .eq("order_id", order.id)
    .maybeSingle();
  if (existingErr) {
    return NextResponse.json({ ok: false, error: "Erro ao publicar dieta." }, { status: 500 });
  }

  const nextVersion = (existing?.version ?? 0) + 1;

  const { data: saved, error } = await ctx.admin
    .from("meal_plans")
    .upsert(
      {
        order_id: order.id,
        user_id: order.user_id,
        title: p.title,
        subtitle: p.subtitle,
        daily_kcal_target: p.dailyKcalTarget,
        protein_target_g: p.proteinTargetG,
        carbs_target_g: p.carbsTargetG,
        fat_target_g: p.fatTargetG,
        water_target_liters: p.waterTargetLiters,
        general_notes: p.generalNotes,
        meals: p.meals,
        shopping_list: p.shoppingList,
        version: nextVersion,
        is_published: true,
        updated_by: ctx.userId,
      },
      { onConflict: "order_id" }
    )
    .select("id, version, updated_at")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: "Erro ao publicar dieta." }, { status: 500 });
  }

  const profile = Array.isArray(order.profiles) ? order.profiles[0] : order.profiles;
  if (profile?.email) {
    await sendTransactionalEmail({
      to: profile.email,
      subject: `Seu Plano Alimentar foi atualizado (v${nextVersion}) — Dra. Letícia Cabeça`,
      html: `<p>Olá, ${escapeHtml(profile.full_name || "paciente")}!</p><p>A Dra. Letícia atualizou a sua dieta e lista de compras (versão ${nextVersion}). Acesse sua Área do Paciente para visualizar ou baixar o novo PDF:</p><p><a href="${absoluteUrl("/paciente#dieta")}">${absoluteUrl("/paciente")}</a></p>`,
    });
  }

  return NextResponse.json({ ok: true, mode: "live", mealPlan: saved });
}

export async function POST(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const parsed = replySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || (!parsed.data.mealPlanId && !parsed.data.orderId)) {
    return NextResponse.json({ ok: false, error: "Resposta inválida." }, { status: 400 });
  }

  let resolvedMealPlanId = parsed.data.mealPlanId;
  if (!resolvedMealPlanId && parsed.data.orderId) {
    const { data: planByOrder } = await ctx.admin
      .from("meal_plans")
      .select("id")
      .eq("order_id", parsed.data.orderId)
      .maybeSingle();
    resolvedMealPlanId = planByOrder?.id;
  }

  if (!resolvedMealPlanId) {
    return NextResponse.json(
      { ok: false, error: "Publique a dieta deste paciente antes de responder no chat." },
      { status: 404 }
    );
  }

  const { data: inserted, error } = await ctx.admin
    .from("meal_plan_comments")
    .insert({
      meal_plan_id: resolvedMealPlanId,
      user_id: ctx.userId,
      author_role: "admin",
      author_name: "Dra. Letícia Cabeça",
      meal_id: parsed.data.mealId ?? null,
      tag: "nutritionist_reply",
      message: parsed.data.message,
      resolved: false,
    })
    .select("id, created_at")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: "Erro ao responder comentário." }, { status: 500 });
  }

  await ctx.admin
    .from("meal_plan_comments")
    .update({ resolved: true })
    .eq("meal_plan_id", resolvedMealPlanId)
    .eq("author_role", "patient");

  return NextResponse.json({ ok: true, mode: "live", comment: inserted });
}
