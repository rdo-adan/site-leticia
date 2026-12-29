import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiContext } from "@/lib/admin-auth-server";

const COLUMNS =
  "id, name, swap_group, kcal, protein_g, carbs_g, fat_g, unit_label, unit_grams";

const createSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    group: z
      .enum([
        "cereais",
        "paes",
        "leguminosas",
        "proteinas",
        "laticinios",
        "frutas",
        "vegetais",
        "gorduras",
      ])
      .nullable(),
    kcal: z.number().min(0).max(900),
    proteinG: z.number().min(0).max(100),
    carbsG: z.number().min(0).max(100),
    fatG: z.number().min(0).max(100),
    unitLabel: z.string().trim().min(1).max(30).nullable(),
    unitGrams: z.number().positive().max(2000).nullable(),
  })
  .refine((f) => (f.unitLabel === null) === (f.unitGrams === null));

interface Row {
  id: string;
  name: string;
  swap_group: string | null;
  kcal: number | string;
  protein_g: number | string;
  carbs_g: number | string;
  fat_g: number | string;
  unit_label: string | null;
  unit_grams: number | string | null;
}

const toFood = (r: Row) => ({
  id: r.id,
  name: r.name,
  group: r.swap_group,
  kcal: Number(r.kcal),
  proteinG: Number(r.protein_g),
  carbsG: Number(r.carbs_g),
  fatG: Number(r.fat_g),
  unitLabel: r.unit_label,
  unitGrams: r.unit_grams === null ? null : Number(r.unit_grams),
});

/** A migration 0015 ainda não foi rodada no banco. */
const isMissingTable = (error: { code?: string }) =>
  error.code === "42P01" || error.code === "PGRST205";

const failure = (error: { code?: string }) =>
  NextResponse.json(
    {
      ok: false,
      error: isMissingTable(error)
        ? "Falta rodar a migration 0015 no Supabase para guardar alimentos próprios."
        : "Não foi possível acessar os alimentos próprios.",
    },
    { status: 500 }
  );

/** Alimentos cadastrados pela Dra. Letícia (rótulos, receitas), por 100 g. */
export async function GET() {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview", foods: [] });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }
  const { data, error } = await ctx.admin
    .from("custom_foods")
    .select(COLUMNS)
    .order("name")
    .returns<Row[]>();
  if (error) return failure(error);
  return NextResponse.json({ ok: true, mode: "live", foods: data.map(toFood) });
}

export async function POST(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Confira os valores do alimento." }, { status: 400 });
  }
  const f = parsed.data;
  const { data, error } = await ctx.admin
    .from("custom_foods")
    .insert({
      name: f.name,
      swap_group: f.group,
      kcal: f.kcal,
      protein_g: f.proteinG,
      carbs_g: f.carbsG,
      fat_g: f.fatG,
      unit_label: f.unitLabel,
      unit_grams: f.unitGrams,
    })
    .select(COLUMNS)
    .single<Row>();
  if (error) return failure(error);
  return NextResponse.json({ ok: true, mode: "live", food: toFood(data) });
}

export async function DELETE(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }
  const id = z.string().uuid().safeParse(new URL(request.url).searchParams.get("id"));
  if (!id.success) {
    return NextResponse.json({ ok: false, error: "Alimento inválido." }, { status: 400 });
  }
  const { error } = await ctx.admin.from("custom_foods").delete().eq("id", id.data);
  if (error) return failure(error);
  return NextResponse.json({ ok: true, mode: "live" });
}
