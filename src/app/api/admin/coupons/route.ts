import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiContext } from "@/lib/admin-auth-server";

const couponCreateSchema = z.object({
  code: z.string().trim().min(2).max(32),
  discountPercent: z.number().int().min(1).max(90),
  appliesTo: z.enum(["all", "start-nutri", "lc30", "lc60"]),
});

const couponToggleSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean(),
});

export async function GET() {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview", coupons: [] });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const { data } = await ctx.admin
    .from("coupons")
    .select("id, code, discount_value, applicable_plan_slugs, current_uses, is_active")
    .order("created_at", { ascending: false });

  const coupons = (data ?? []).map((c) => {
    const slugs = (c.applicable_plan_slugs as string[] | null) ?? [];
    const appliesTo =
      slugs.length === 1 &&
      (slugs[0] === "start-nutri" || slugs[0] === "lc30" || slugs[0] === "lc60")
        ? slugs[0]
        : "all";
    return {
      id: c.id,
      code: c.code,
      discountPercent: Number(c.discount_value),
      appliesTo,
      currentUses: c.current_uses ?? 0,
      isActive: c.is_active,
    };
  });

  return NextResponse.json({ ok: true, mode: "live", coupons });
}

export async function POST(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const parsed = couponCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Dados do cupom inválidos." }, { status: 400 });
  }

  const code = parsed.data.code.toUpperCase().replace(/\s+/g, "");
  const applicable =
    parsed.data.appliesTo === "all" ? null : [parsed.data.appliesTo];

  const { data, error } = await ctx.admin
    .from("coupons")
    .insert({
      code,
      discount_type: "percent",
      discount_value: parsed.data.discountPercent,
      applicable_plan_slugs: applicable,
      is_active: true,
    })
    .select("id, code")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: "Cupom já existe ou erro ao salvar." }, { status: 409 });
  }

  return NextResponse.json({ ok: true, mode: "live", coupon: data });
}

export async function PATCH(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const parsed = couponToggleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Payload inválido." }, { status: 400 });
  }

  await ctx.admin
    .from("coupons")
    .update({ is_active: parsed.data.isActive })
    .eq("id", parsed.data.id);

  return NextResponse.json({ ok: true, mode: "live" });
}

export async function DELETE(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const id = new URL(request.url).searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ ok: false, error: "ID obrigatório." }, { status: 400 });
  }

  await ctx.admin.from("coupons").delete().eq("id", id);
  return NextResponse.json({ ok: true, mode: "live" });
}
