import { NextResponse } from "next/server";
import { addDays, isRealDay, patientView } from "@/lib/progress";
import { checkInSchema, loadProgress, progressFailure, saveEntry } from "@/lib/progress-server";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

/** Paciente logado; ele só lê e grava os próprios registros (id vem da sessão). */
async function requirePatient() {
  const supabase = await createServerSupabase();
  if (!supabase) return { reply: NextResponse.json({ ok: true, mode: "preview" }) };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { reply: NextResponse.json({ ok: false, code: "auth" }, { status: 401 }) };
  }
  const admin = createAdminSupabase();
  if (!admin) return { reply: progressFailure({ code: "service-role" }) };
  return { admin, userId: user.id };
}

export async function GET() {
  const ctx = await requirePatient();
  if (ctx.reply) return ctx.reply;
  const result = await loadProgress(ctx.admin, ctx.userId);
  if ("error" in result) return progressFailure(result.error);
  return NextResponse.json({ ok: true, mode: "live", progress: patientView(result.data) });
}

export async function POST(request: Request) {
  const rl = checkRateLimit("patient-progress", getClientIp(request), 12, 60_000);
  if (!rl.allowed) return NextResponse.json({ ok: false, code: "rate" }, { status: 429 });

  const ctx = await requirePatient();
  if (ctx.reply) return ctx.reply;

  const parsed = checkInSchema.safeParse(await request.json().catch(() => null));
  // O dia vem do fuso do paciente: aceita a diferença de um dia para o servidor.
  const today = new Date().toISOString().slice(0, 10);
  if (
    !parsed.success ||
    !isRealDay(parsed.data.date) ||
    parsed.data.date < addDays(today, -1) ||
    parsed.data.date > addDays(today, 1)
  ) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const before = await loadProgress(ctx.admin, ctx.userId);
  if ("error" in before) return progressFailure(before.error);
  const entry = before.data.hideWeight ? { ...parsed.data, weightKg: null } : parsed.data;

  const { error } = await saveEntry(ctx.admin, ctx.userId, entry);
  if (error) return progressFailure(error);
  const after = await loadProgress(ctx.admin, ctx.userId);
  if ("error" in after) return progressFailure(after.error);
  return NextResponse.json({ ok: true, mode: "live", progress: patientView(after.data) });
}
