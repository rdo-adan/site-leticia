import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiContext } from "@/lib/admin-auth-server";

const createMaterialSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(800),
  category: z.string().trim().min(2).max(60),
  isFree: z.boolean(),
  allowedPlans: z.array(z.enum(["start-nutri", "lc30", "lc60"])).min(1),
  externalUrl: z.string().url().optional().or(z.literal("")),
});

export async function POST(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = createMaterialSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Dados do material inválidos." }, { status: 400 });
  }

  const m = parsed.data;
  const slug =
    m.title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") +
    "-" +
    Date.now().toString(36).slice(-4);

  const { data, error } = await ctx.admin
    .from("materials")
    .insert({
      slug,
      title: m.title,
      description: m.description,
      category: m.category,
      is_free: m.isFree,
      allowed_plan_slugs: m.allowedPlans,
      external_url: m.externalUrl || null,
      is_published: true,
    })
    .select("id, slug")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: "Erro ao salvar material." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, mode: "live", material: data });
}

export async function DELETE(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ ok: false, error: "ID obrigatório." }, { status: 400 });
  }

  const { error } = await ctx.admin.from("materials").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ ok: false, error: "Erro ao excluir material." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, mode: "live" });
}
