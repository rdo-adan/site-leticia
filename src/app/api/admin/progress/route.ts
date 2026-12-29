import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiContext } from "@/lib/admin-auth-server";
import { addDays, EMPTY_ENTRY, isRealDay, type FollowUpPatient } from "@/lib/progress";
import { loadProgress, measuresSchema, progressFailure, saveEntry } from "@/lib/progress-server";

const uuid = z.string().uuid();
const settingsSchema = z
  .object({
    userId: uuid,
    hideWeight: z.boolean().optional(),
    returnOn: z.string().refine(isRealDay).nullable().optional(),
  })
  .refine((s) => s.hideWeight !== undefined || s.returnOn !== undefined);

const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);
const invalid = () =>
  NextResponse.json({ ok: false, error: "Confira os dados informados." }, { status: 400 });

/** Dia da consulta no horário de Belém. */
const clinicDay = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Belem" }).format(new Date(iso));

type Profile = { full_name: string | null; email: string; whatsapp: string | null };
type Plan = { name: string; consultations_count: number };
interface OrderRow {
  id: string;
  user_id: string;
  profiles: Profile | Profile[] | null;
  plans: Plan | Plan[] | null;
  appointments: Array<{
    consultation_number: number;
    status: string;
    scheduled_at: string | null;
  }> | null;
}

async function guard() {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return { reply: NextResponse.json({ ok: true, mode: "preview", patients: [] }) };
  }
  if (ctx.status !== "ok") {
    return { reply: NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 }) };
  }
  return { admin: ctx.admin };
}

/** Sem userId: lista de acompanhamento. Com userId: evolução de um paciente. */
export async function GET(request: Request) {
  const ctx = await guard();
  if (ctx.reply) return ctx.reply;
  const { admin } = ctx;

  const userId = new URL(request.url).searchParams.get("userId");
  if (userId !== null) {
    if (!uuid.safeParse(userId).success) return invalid();
    const result = await loadProgress(admin, userId);
    if ("error" in result) return progressFailure(result.error);
    return NextResponse.json({ ok: true, mode: "live", progress: result.data });
  }

  const today = clinicDay(new Date().toISOString());
  const [orders, settings, answers] = await Promise.all([
    admin
      .from("orders")
      .select(
        "id, user_id, profiles(full_name, email, whatsapp), plans(name, consultations_count), appointments(consultation_number, status, scheduled_at)"
      )
      .in("payment_status", ["confirmed", "received"])
      .order("created_at", { ascending: false })
      .limit(300)
      .returns<OrderRow[]>(),
    admin
      .from("progress_settings")
      .select("user_id, hide_weight, return_on")
      .returns<Array<{ user_id: string; hide_weight: boolean; return_on: string | null }>>(),
    // Só os últimos 60 dias: basta para saber quem respondeu há pouco.
    admin
      .from("progress_entries")
      .select("user_id, recorded_on")
      .not("adherence", "is", null)
      .gte("recorded_on", addDays(today, -60))
      .order("recorded_on", { ascending: false })
      .returns<Array<{ user_id: string; recorded_on: string }>>(),
  ]);
  const error = orders.error ?? settings.error ?? answers.error;
  if (error) return progressFailure(error);

  const lastAnswer = new Map<string, string>();
  for (const a of answers.data ?? []) {
    if (!lastAnswer.has(a.user_id)) lastAnswer.set(a.user_id, a.recorded_on);
  }
  const settingsByUser = new Map((settings.data ?? []).map((s) => [s.user_id, s]));

  // Um paciente por linha, com o plano mais recente.
  const patients = new Map<string, FollowUpPatient>();
  for (const order of orders.data ?? []) {
    if (patients.has(order.user_id)) continue;
    const profile = one(order.profiles);
    const plan = one(order.plans);
    const booked = (order.appointments ?? [])
      .filter((a) => a.scheduled_at && a.status !== "cancelled" && a.status !== "pending_schedule")
      .map((a) => ({ number: a.consultation_number, day: clinicDay(a.scheduled_at!) }))
      .sort((a, b) => a.day.localeCompare(b.day));
    const first = booked.find((a) => a.number === 1);
    const s = settingsByUser.get(order.user_id);
    patients.set(order.user_id, {
      userId: order.user_id,
      name: profile?.full_name || profile?.email || "Paciente",
      email: profile?.email ?? "",
      whatsapp: profile?.whatsapp ?? "",
      planName: plan?.name ?? "",
      hideWeight: s?.hide_weight ?? false,
      returnOn: s?.return_on ?? null,
      nextAppointment: booked.find((a) => a.day >= today)?.day ?? null,
      suggestedReturn:
        first && first.day < today && booked.length < (plan?.consultations_count ?? 0)
          ? addDays(first.day, 30)
          : null,
      lastAnswer: lastAnswer.get(order.user_id) ?? null,
    });
  }
  return NextResponse.json({ ok: true, mode: "live", patients: [...patients.values()] });
}

/** Medidas tiradas pela Dra. Letícia na consulta. */
export async function POST(request: Request) {
  const ctx = await guard();
  if (ctx.reply) return ctx.reply;
  const parsed = measuresSchema
    .extend({ userId: uuid })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalid();
  const { userId, ...m } = parsed.data;
  const tomorrow = addDays(new Date().toISOString().slice(0, 10), 1);
  if (
    !isRealDay(m.date) ||
    m.date < "2020-01-01" ||
    m.date > tomorrow ||
    (m.weightKg === null && m.waistCm === null && m.hipCm === null)
  ) {
    return invalid();
  }
  const { error } = await saveEntry(ctx.admin, userId, { ...EMPTY_ENTRY, ...m });
  if (error) return progressFailure(error);
  const result = await loadProgress(ctx.admin, userId);
  if ("error" in result) return progressFailure(result.error);
  return NextResponse.json({ ok: true, mode: "live", progress: result.data });
}

/** Modo sem peso e data do retorno. */
export async function PATCH(request: Request) {
  const ctx = await guard();
  if (ctx.reply) return ctx.reply;
  const parsed = settingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalid();
  const { userId, hideWeight, returnOn } = parsed.data;
  const { error } = await ctx.admin.from("progress_settings").upsert(
    {
      user_id: userId,
      updated_at: new Date().toISOString(),
      ...(hideWeight === undefined ? {} : { hide_weight: hideWeight }),
      ...(returnOn === undefined ? {} : { return_on: returnOn }),
    },
    { onConflict: "user_id" }
  );
  if (error) return progressFailure(error);
  return NextResponse.json({ ok: true, mode: "live" });
}
