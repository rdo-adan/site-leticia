import { NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { checkRateLimit, getClientIp } from "@/lib/security";

/**
 * Retorna APENAS timestamps ISO de horários ocupados na agenda da Dra. Letícia.
 * Privacidade absoluta: NUNCA retorna nomes, e-mails, IDs ou planos de outros pacientes!
 */
export async function GET(request: Request) {
  const rl = checkRateLimit("busy-slots", getClientIp(request), 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Muitas requisições. Aguarde instantes." },
      { status: 429 }
    );
  }

  const admin = createAdminSupabase();
  if (!admin) {
    // Modo Demonstração: retorna alguns horários simulados como "Indisponíveis"
    // (sem expor nenhum dado pessoal!) para demonstrar o bloqueio visual no calendário.
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const busyDemo: string[] = [];

    for (let offset = 1; offset <= 10; offset += 1) {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      if (d.getDay() === 0) continue;
      // Bloqueia 10:00 nos dias pares e 15:30 nos dias ímpares como exemplo visual
      const slot = new Date(d);
      slot.setHours(offset % 2 === 0 ? 10 : 15, offset % 2 === 0 ? 0 : 30, 0, 0);
      busyDemo.push(slot.toISOString());
    }

    return NextResponse.json({
      ok: true,
      mode: "preview",
      busySlots: busyDemo,
    });
  }

  const now = new Date();
  const in60Days = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);

  const { data, error } = await admin.rpc("get_busy_calendar_slots", {
    p_start: now.toISOString(),
    p_end: in60Days.toISOString(),
  });

  if (error) {
    return NextResponse.json({
      ok: true,
      mode: "live",
      busySlots: [],
    });
  }

  const busySlots = ((data as Array<{ slot_start: string }>) ?? []).map(
    (row) => row.slot_start
  );

  return NextResponse.json({
    ok: true,
    mode: "live",
    busySlots,
  });
}
