import { NextResponse } from "next/server";
import { z } from "zod";
import { sendTransactionalEmail } from "@/lib/email-resend";
import { checkRateLimit, escapeHtml, getClientIp } from "@/lib/security";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

const commentSchema = z.object({
  mealPlanId: z.string().min(1),
  mealId: z.string().nullable().optional(),
  tag: z.enum(["liked", "swap_request", "question"]),
  message: z.string().trim().min(2).max(1500),
});

export async function GET(request: Request) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ ok: true, mode: "preview", mealPlan: null, comments: [] });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Autenticação necessária." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get("orderId");

  const query = supabase
    .from("meal_plans")
    .select("*")
    .eq("user_id", user.id)
    .eq("is_published", true);

  const { data: planRow } = orderId
    ? await query.eq("order_id", orderId).maybeSingle()
    : await query.order("updated_at", { ascending: false }).limit(1).maybeSingle();

  if (!planRow) {
    return NextResponse.json({ ok: true, mode: "live", mealPlan: null, comments: [] });
  }

  const { data: commentRows } = await supabase
    .from("meal_plan_comments")
    .select("id, meal_id, author_role, author_name, tag, message, resolved, created_at")
    .eq("meal_plan_id", planRow.id)
    .order("created_at", { ascending: true });

  return NextResponse.json({
    ok: true,
    mode: "live",
    mealPlan: {
      id: planRow.id,
      orderId: planRow.order_id,
      title: planRow.title,
      subtitle: planRow.subtitle ?? "",
      dailyKcalTarget: planRow.daily_kcal_target ?? 0,
      proteinTargetG: planRow.protein_target_g ?? 0,
      carbsTargetG: planRow.carbs_target_g ?? 0,
      fatTargetG: planRow.fat_target_g ?? 0,
      waterTargetLiters: Number(planRow.water_target_liters ?? 2),
      generalNotes: planRow.general_notes ?? "",
      meals: planRow.meals ?? [],
      shoppingList: planRow.shopping_list ?? [],
      version: planRow.version ?? 1,
      updatedAt: planRow.updated_at,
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

export async function POST(request: Request) {
  const rl = checkRateLimit("patient-comment", getClientIp(request), 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Muitos comentários em sequência. Aguarde instantes." },
      { status: 429 }
    );
  }
  const supabase = await createServerSupabase();
  const admin = createAdminSupabase();
  if (!supabase || !admin) {
    return NextResponse.json({ ok: true, mode: "preview" });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Autenticação necessária." }, { status: 401 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = commentSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Comentário inválido." }, { status: 400 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const authorName = profile?.full_name || user.email || "Paciente";

  const { data: inserted, error } = await supabase
    .from("meal_plan_comments")
    .insert({
      meal_plan_id: parsed.data.mealPlanId,
      user_id: user.id,
      author_role: "patient",
      author_name: authorName,
      meal_id: parsed.data.mealId ?? null,
      tag: parsed.data.tag,
      message: parsed.data.message,
    })
    .select("id, meal_id, author_role, author_name, tag, message, resolved, created_at")
    .single();

  if (error || !inserted) {
    return NextResponse.json({ ok: false, error: "Erro ao enviar comentário." }, { status: 500 });
  }

  const adminNotify = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
  if (adminNotify) {
    const safeAuthor = escapeHtml(authorName);
    const safeTag = escapeHtml(parsed.data.tag);
    const safeMsg = escapeHtml(parsed.data.message);
    await sendTransactionalEmail({
      to: adminNotify,
      subject: `Novo comentário na dieta — ${authorName}`,
      html: `<p><strong>${safeAuthor}</strong> deixou um comentário (${safeTag}):</p><blockquote>${safeMsg}</blockquote><p>Responda e ajuste a dieta em tempo real no Consultório Digital.</p>`,
    });
  }

  return NextResponse.json({
    ok: true,
    mode: "live",
    comment: {
      id: inserted.id,
      mealId: inserted.meal_id,
      authorRole: inserted.author_role,
      authorName: inserted.author_name,
      tag: inserted.tag,
      message: inserted.message,
      resolved: inserted.resolved,
      createdAt: inserted.created_at,
    },
  });
}
