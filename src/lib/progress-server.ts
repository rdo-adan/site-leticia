import { NextResponse } from "next/server";
import { z } from "zod";
import type { createAdminSupabase } from "@/lib/supabase/admin";
import {
  EMPTY_ENTRY,
  MEASURE_LIMITS,
  mergeEntries,
  NOTE_MAX,
  parseMeasure,
  type MeasureKey,
  type ProgressData,
  type ProgressEntry,
} from "@/lib/progress";

type Admin = NonNullable<ReturnType<typeof createAdminSupabase>>;

const measure = (key: MeasureKey) =>
  z.number().min(MEASURE_LIMITS[key][0]).max(MEASURE_LIMITS[key][1]).nullable();
const rating = z.number().int().min(1).max(5);

export const measuresSchema = z.object({
  date: z.string(),
  weightKg: measure("weightKg"),
  waistCm: measure("waistCm"),
  hipCm: measure("hipCm"),
});
export const checkInSchema = measuresSchema.extend({
  sleep: rating,
  energy: rating,
  adherence: rating,
  note: z.string().max(NOTE_MAX),
});

/** A migration 0016 ainda não foi rodada no banco. */
export const isMissingTable = (error: { code?: string }) =>
  error.code === "42P01" || error.code === "PGRST205";

export function progressFailure(error: { code?: string }) {
  console.error("[progress]", error.code);
  return NextResponse.json(
    {
      ok: false,
      code: isMissingTable(error) ? "unavailable" : "server",
      error: isMissingTable(error)
        ? "Falta rodar a migration 0016 no Supabase para usar o acompanhamento."
        : "Não foi possível acessar o acompanhamento agora.",
    },
    { status: 500 }
  );
}

interface EntryRow {
  recorded_on: string;
  weight_kg: number | string | null;
  waist_cm: number | string | null;
  hip_cm: number | string | null;
  sleep: number | null;
  energy: number | null;
  adherence: number | null;
  note: string | null;
}

const num = (v: number | string | null) => (v === null ? null : Number(v));

/** Registros do paciente, começando pelas medidas que ele informou no questionário. */
export async function loadProgress(
  admin: Admin,
  userId: string
): Promise<{ data: ProgressData } | { error: { code?: string } }> {
  const [entries, settings, forms] = await Promise.all([
    admin
      .from("progress_entries")
      .select("recorded_on, weight_kg, waist_cm, hip_cm, sleep, energy, adherence, note")
      .eq("user_id", userId)
      .order("recorded_on", { ascending: false })
      .limit(400)
      .returns<EntryRow[]>(),
    admin
      .from("progress_settings")
      .select("hide_weight, return_on")
      .eq("user_id", userId)
      .maybeSingle<{ hide_weight: boolean; return_on: string | null }>(),
    admin
      .from("anamnesis_forms")
      .select(
        "submitted_at, weight:answers->>weightKg, waist:answers->>waistCm, hip:answers->>hipCm"
      )
      .eq("user_id", userId)
      .not("submitted_at", "is", null)
      .returns<
        Array<{ submitted_at: string; weight: string | null; waist: string | null; hip: string | null }>
      >(),
  ]);
  const error = entries.error ?? settings.error ?? forms.error;
  if (error) return { error };

  const read = (key: MeasureKey, raw: string | null) => {
    const n = parseMeasure(key, raw ?? "");
    return n === "invalid" ? null : n;
  };
  const baseline = (forms.data ?? [])
    .map(
      (f): ProgressEntry => ({
        ...EMPTY_ENTRY,
        date: f.submitted_at.slice(0, 10),
        weightKg: read("weightKg", f.weight),
        waistCm: read("waistCm", f.waist),
        hipCm: read("hipCm", f.hip),
      })
    )
    .filter((e) => e.weightKg !== null || e.waistCm !== null || e.hipCm !== null);

  return {
    data: {
      hideWeight: settings.data?.hide_weight ?? false,
      returnOn: settings.data?.return_on ?? null,
      entries: mergeEntries([
        ...baseline,
        ...(entries.data ?? []).map((r) => ({
          date: r.recorded_on,
          weightKg: num(r.weight_kg),
          waistCm: num(r.waist_cm),
          hipCm: num(r.hip_cm),
          sleep: r.sleep,
          energy: r.energy,
          adherence: r.adherence,
          note: r.note ?? "",
        })),
      ]),
    },
  };
}

/** Grava só o que veio preenchido: não apaga o que já estava salvo naquele dia. */
export async function saveEntry(admin: Admin, userId: string, entry: ProgressEntry) {
  const values = {
    weight_kg: entry.weightKg,
    waist_cm: entry.waistCm,
    hip_cm: entry.hipCm,
    sleep: entry.sleep,
    energy: entry.energy,
    adherence: entry.adherence,
    note: entry.note.trim() || null,
  };
  return admin.from("progress_entries").upsert(
    {
      user_id: userId,
      recorded_on: entry.date,
      updated_at: new Date().toISOString(),
      ...Object.fromEntries(Object.entries(values).filter(([, v]) => v !== null)),
    },
    { onConflict: "user_id,recorded_on" }
  );
}
