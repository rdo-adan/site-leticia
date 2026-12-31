import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiContext } from "@/lib/admin-auth-server";
import {
  advanceOrderAfterBooking,
  reopenDeliveryAfterFollowUp,
} from "@/lib/appointments-server";
import { sendTransactionalEmail } from "@/lib/email-resend";
import { formatConsultationDate, safeExternalUrl } from "@/lib/extra-consultations";
import { escapeHtml } from "@/lib/security";
import { absoluteUrl } from "@/lib/site-config";
import type { AdminAppointment } from "@/lib/portal-store";

/**
 * Agenda do painel: a mesma tabela `appointments` que a paciente vê e que o Cal.com
 * preenche, mais as consultas avulsas já marcadas (só leitura aqui).
 * GET lista; PUT marca ou remarca; PATCH conclui ou cancela.
 */

const TIME_ZONE = "America/Sao_Paulo";

const scheduleSchema = z.object({
  orderId: z.string().uuid(),
  consultationNumber: z.number().int().min(1).max(10),
  scheduledAt: z.string().datetime({ offset: true }),
  meetingUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v ? safeExternalUrl(v) : null)),
});

const actionSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(["complete", "cancel"]),
});

const COLUMNS =
  "id, order_id, consultation_number, status, scheduled_at, meeting_url, cal_booking_uid, orders(plans(name)), profiles(full_name, email, whatsapp)";

function one<T>(value: T | T[] | null | undefined): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}

function denied(status: string) {
  if (status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview", appointments: [] });
  }
  return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
}

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

export async function GET() {
  const ctx = await requireAdminApiContext();
  if (ctx.status !== "ok") return denied(ctx.status);

  const [planned, extra] = await Promise.all([
    ctx.admin
      .from("appointments")
      .select(COLUMNS)
      .in("status", ["scheduled", "completed", "rescheduled"])
      .not("scheduled_at", "is", null)
      .order("scheduled_at", { ascending: false })
      .limit(300),
    ctx.admin
      .from("extra_consultations")
      .select("id, order_id, status, scheduled_at, meeting_url, profiles(full_name, email, whatsapp)")
      .in("status", ["scheduled", "completed"])
      .not("scheduled_at", "is", null)
      .order("scheduled_at", { ascending: false })
      .limit(100),
  ]);
  if (planned.error || extra.error) {
    console.error("[admin-appointments]", planned.error ?? extra.error);
    return fail("Erro ao carregar as consultas.", 500);
  }

  const appointments: AdminAppointment[] = [
    ...(planned.data ?? []).map((row) => {
      const profile = one(row.profiles);
      return {
        id: row.id,
        orderId: row.order_id,
        source: row.cal_booking_uid ? ("calcom" as const) : ("panel" as const),
        patientName: profile?.full_name || profile?.email || "Paciente",
        patientEmail: profile?.email ?? "",
        patientWhatsapp: profile?.whatsapp ?? "",
        planName: one(one(row.orders)?.plans)?.name ?? "Plano",
        consultationNumber: row.consultation_number,
        scheduledAt: row.scheduled_at as string,
        meetingUrl: row.meeting_url,
        status: row.status === "completed" ? ("completed" as const) : ("scheduled" as const),
      };
    }),
    ...(extra.data ?? []).map((row) => {
      const profile = one(row.profiles);
      return {
        id: row.id,
        orderId: row.order_id ?? "",
        source: "extra" as const,
        patientName: profile?.full_name || profile?.email || "Paciente",
        patientEmail: profile?.email ?? "",
        patientWhatsapp: profile?.whatsapp ?? "",
        planName: "Consulta avulsa",
        consultationNumber: null,
        scheduledAt: row.scheduled_at as string,
        meetingUrl: row.meeting_url,
        status: row.status === "completed" ? ("completed" as const) : ("scheduled" as const),
      };
    }),
  ];

  return NextResponse.json({ ok: true, mode: "live", appointments });
}

export async function PUT(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status !== "ok") return denied(ctx.status);

  const parsed = scheduleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Confira a paciente, o dia e o horário.", 400);
  const input = parsed.data;

  const { data: order, error: orderErr } = await ctx.admin
    .from("orders")
    .select("id, user_id, payment_status, plans(name, consultations_count), profiles(full_name, email)")
    .eq("id", input.orderId)
    .maybeSingle();
  if (orderErr) return fail("Erro ao consultar a paciente.", 500);
  if (!order) return fail("Paciente não encontrada.", 404);
  if (order.payment_status !== "confirmed" && order.payment_status !== "received") {
    return fail("Este pedido ainda não foi pago.", 409);
  }

  const plan = one(order.plans);
  const included = plan?.consultations_count ?? 0;
  if (input.consultationNumber > included) {
    return fail(
      included === 0
        ? "Este plano não inclui consulta. Use a seção Consultas avulsas."
        : `Este plano inclui ${included} consulta(s). Para outra, use Consultas avulsas.`,
      409
    );
  }

  const { data: current, error: currentErr } = await ctx.admin
    .from("appointments")
    .select("id, status, scheduled_at, cal_booking_uid")
    .eq("order_id", order.id)
    .eq("consultation_number", input.consultationNumber)
    .maybeSingle();
  if (currentErr) return fail("Erro ao consultar a agenda.", 500);
  if (current?.status === "completed") return fail("Esta consulta já foi realizada.", 409);
  if (current?.cal_booking_uid) {
    return fail("Esta consulta foi marcada pelo Cal.com. Remarque por lá para não ficar com dois horários.", 409);
  }

  const scheduledAt = new Date(input.scheduledAt).toISOString();
  const [samePlan, sameExtra] = await Promise.all([
    ctx.admin
      .from("appointments")
      .select("id, order_id, consultation_number")
      .eq("status", "scheduled")
      .eq("scheduled_at", scheduledAt),
    ctx.admin
      .from("extra_consultations")
      .select("id")
      .eq("status", "scheduled")
      .eq("scheduled_at", scheduledAt),
  ]);
  if (samePlan.error || sameExtra.error) return fail("Erro ao consultar a agenda.", 500);
  if ((samePlan.data ?? []).some((a) => a.id !== current?.id) || sameExtra.data?.length) {
    return fail("Já existe uma consulta neste mesmo horário.", 409);
  }

  const { error } = await ctx.admin.from("appointments").upsert(
    {
      order_id: order.id,
      user_id: order.user_id,
      consultation_number: input.consultationNumber,
      scheduled_at: scheduledAt,
      meeting_url: input.meetingUrl,
      status: "scheduled",
      cancelled_reason: null,
    },
    { onConflict: "order_id,consultation_number" }
  );
  if (error) {
    console.error("[admin-appointments] falha ao marcar", error);
    return fail("Não foi possível marcar a consulta.", 500);
  }
  await advanceOrderAfterBooking(ctx.admin, order.id).catch((err) =>
    console.error("[admin-appointments]", err)
  );

  const profile = one(order.profiles);
  if (profile?.email) {
    const link = absoluteUrl("/paciente#agenda");
    await sendTransactionalEmail({
      to: profile.email,
      subject: `${current?.scheduled_at ? "Consulta remarcada" : "Consulta marcada"} — Dra. Letícia Cabeça`,
      html: `<p>Olá, ${escapeHtml(profile.full_name || "paciente")}!</p><p>Sua consulta do plano ${escapeHtml(plan?.name ?? "")} ficou para <strong>${formatConsultationDate(scheduledAt, TIME_ZONE)}</strong> (horário de Brasília).</p>${
        input.meetingUrl
          ? `<p>Sala da videochamada: <a href="${escapeHtml(input.meetingUrl)}">${escapeHtml(input.meetingUrl)}</a></p>`
          : ""
      }<p>Os detalhes ficam na sua Área do Paciente: <a href="${link}">${link}</a></p>`,
    });
  }

  return NextResponse.json({ ok: true, mode: "live" });
}

export async function PATCH(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status !== "ok") return denied(ctx.status);

  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Pedido inválido.", 400);

  const { data: row, error: rowErr } = await ctx.admin
    .from("appointments")
    .select(COLUMNS)
    .eq("id", parsed.data.id)
    .maybeSingle();
  if (rowErr) return fail("Erro ao consultar a agenda.", 500);
  if (!row) return fail("Consulta não encontrada.", 404);

  if (parsed.data.action === "complete") {
    const { error } = await ctx.admin
      .from("appointments")
      .update({ status: "completed" })
      .eq("id", row.id);
    if (error) return fail("Não foi possível concluir a consulta.", 500);
    await reopenDeliveryAfterFollowUp(ctx.admin, row.order_id, row.consultation_number).catch(
      (err) => console.error("[admin-appointments]", err)
    );
    return NextResponse.json({ ok: true, mode: "live" });
  }

  if (row.cal_booking_uid) {
    return fail("Esta consulta foi marcada pelo Cal.com. Cancele por lá: o site se atualiza sozinho.", 409);
  }
  // A vaga volta a ficar livre para a paciente escolher outro horário.
  const { error } = await ctx.admin
    .from("appointments")
    .update({ status: "pending_schedule", scheduled_at: null, meeting_url: null })
    .eq("id", row.id);
  if (error) return fail("Não foi possível cancelar a consulta.", 500);

  const profile = one(row.profiles);
  if (profile?.email && row.scheduled_at && row.status !== "completed") {
    await sendTransactionalEmail({
      to: profile.email,
      subject: "Consulta cancelada — Dra. Letícia Cabeça",
      html: `<p>Olá, ${escapeHtml(profile.full_name || "paciente")}!</p><p>A consulta de <strong>${formatConsultationDate(row.scheduled_at, TIME_ZONE)}</strong> (horário de Brasília) foi cancelada. Ela continua disponível no seu plano: combine um novo horário pela Área do Paciente.</p><p><a href="${absoluteUrl("/paciente#agenda")}">${absoluteUrl("/paciente")}</a></p>`,
    });
  }
  return NextResponse.json({ ok: true, mode: "live" });
}
