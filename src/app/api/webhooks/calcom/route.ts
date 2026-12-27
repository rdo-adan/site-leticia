import { createHmac, timingSafeEqual } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import {
  advanceOrderAfterBooking,
  reopenDeliveryAfterFollowUp,
} from "@/lib/appointments-server";
import {
  assertNoDbError,
  markWebhookProcessed,
  wasWebhookProcessed,
} from "@/lib/webhook-events";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface CalWebhookPayload {
  triggerEvent?: string;
  createdAt?: string;
  payload?: {
    uid?: string;
    bookingId?: number | string;
    startTime?: string;
    endTime?: string;
    rescheduleUid?: string;
    cancellationReason?: string;
    location?: string;
    metadata?: Record<string, unknown>;
    videoCallData?: { url?: string };
    attendees?: Array<{
      email?: string;
      name?: string;
      timeZone?: string;
    }>;
  };
}

function verifyCalSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.CAL_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;

  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const normalized = signatureHeader.replace(/^sha256=/i, "").trim();

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(normalized, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function extractMeetingUrl(p: NonNullable<CalWebhookPayload["payload"]>): string | null {
  if (p.videoCallData?.url) return p.videoCallData.url;
  const metaUrl = p.metadata?.videoCallUrl;
  if (typeof metaUrl === "string" && metaUrl.startsWith("http")) {
    return metaUrl;
  }
  if (typeof p.location === "string" && p.location.startsWith("http")) {
    return p.location;
  }
  return null;
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-cal-signature-256");

  if (!verifyCalSignature(rawBody, signature)) {
    return NextResponse.json(
      { ok: false, error: "Assinatura Cal.com inválida." },
      { status: 401 }
    );
  }

  let body: CalWebhookPayload;
  try {
    body = JSON.parse(rawBody) as CalWebhookPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: "JSON inválido." },
      { status: 400 }
    );
  }

  const triggerEvent = body.triggerEvent ?? "UNKNOWN";
  // MEETING_ENDED chega "achatado": os dados da reserva vêm na raiz, sem `payload`.
  const booking = body.payload ?? (body as Booking);
  const bookingUid = booking.uid || String(booking.bookingId || "");

  if (!bookingUid) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const admin = createAdminSupabase();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Supabase admin não configurado." },
      { status: 503 }
    );
  }

  const eventId = `${triggerEvent}:${bookingUid}:${body.createdAt ?? ""}`;
  try {
    if (await wasWebhookProcessed(admin, "calcom", eventId)) {
      return NextResponse.json({ ok: true, duplicate: true });
    }
    const appointmentId = await applyBooking(admin, triggerEvent, booking, bookingUid);
    // Só marca como processado depois de tudo gravado: se algo falhar antes, o
    // Cal.com reenvia e a consulta não se perde.
    await markWebhookProcessed(admin, {
      provider: "calcom",
      event_id: eventId,
      event_type: triggerEvent,
      payload: body,
    });
    return NextResponse.json({
      ok: true,
      matched: Boolean(appointmentId),
      appointmentId,
      event: triggerEvent,
    });
  } catch (err) {
    console.error("[calcom-webhook] falha ao processar", err);
    return NextResponse.json({ ok: false, error: "Erro interno." }, { status: 500 });
  }
}

type Booking = NonNullable<CalWebhookPayload["payload"]>;
interface Target {
  id: string;
  order_id: string;
  consultation_number: number;
}
const TARGET_COLUMNS = "id, order_id, consultation_number, user_id";

/** Consulta do site ligada a esta reserva: pelo código da reserva, pelo pedido ou pelo e-mail. */
async function findTarget(
  admin: SupabaseClient,
  booking: Booking,
  bookingUid: string
): Promise<Target | null> {
  const { data: byUid, error: uidErr } = await admin
    .from("appointments")
    .select(TARGET_COLUMNS)
    .in("cal_booking_uid", [booking.rescheduleUid, bookingUid].filter(Boolean))
    .limit(1)
    .maybeSingle();
  assertNoDbError(uidErr, "buscar reserva");
  if (byUid) return byUid;

  const attendeeEmail = booking.attendees?.[0]?.email?.trim().toLowerCase();
  if (!attendeeEmail) return null;

  const metadata = booking.metadata ?? {};
  if (typeof metadata.orderId === "string" && metadata.orderId) {
    // Segurança: o orderId vem da URL de agendamento (editável por qualquer pessoa).
    // Só vincula se o e-mail de quem agendou for o mesmo do dono do pedido.
    if (!UUID_RE.test(metadata.orderId)) return null;
    const { data: byOrder, error: orderErr } = await admin
      .from("appointments")
      .select(TARGET_COLUMNS)
      .eq("order_id", metadata.orderId)
      .eq("consultation_number", Number(metadata.consultationNumber ?? 1) || 1)
      .maybeSingle();
    assertNoDbError(orderErr, "buscar consulta do pedido");
    if (!byOrder) return null;
    const { data: owner, error: ownerErr } = await admin
      .from("profiles")
      .select("email")
      .eq("id", byOrder.user_id)
      .maybeSingle();
    assertNoDbError(ownerErr, "conferir paciente");
    return owner?.email?.trim().toLowerCase() === attendeeEmail ? byOrder : null;
  }

  const { data: profile, error: profileErr } = await admin
    .from("profiles")
    .select("id")
    .eq("email", attendeeEmail)
    .maybeSingle();
  assertNoDbError(profileErr, "buscar paciente");
  if (!profile) return null;

  const { data: pending, error: pendingErr } = await admin
    .from("appointments")
    .select(TARGET_COLUMNS)
    .eq("user_id", profile.id)
    .eq("status", "pending_schedule")
    .order("consultation_number", { ascending: true })
    .limit(1)
    .maybeSingle();
  assertNoDbError(pendingErr, "buscar consulta pendente");
  return pending;
}

async function applyBooking(
  admin: SupabaseClient,
  triggerEvent: string,
  booking: Booking,
  bookingUid: string
): Promise<string | null> {
  const target = await findTarget(admin, booking, bookingUid);
  if (!target) return null;

  const update = async (values: Record<string, unknown>) => {
    const { error } = await admin.from("appointments").update(values).eq("id", target.id);
    assertNoDbError(error, "atualizar consulta");
  };

  if (triggerEvent === "BOOKING_CREATED" || triggerEvent === "BOOKING_RESCHEDULED") {
    await update({
      cal_booking_uid: bookingUid,
      scheduled_at: booking.startTime ?? null,
      meeting_url: extractMeetingUrl(booking),
      attendee_timezone: booking.attendees?.[0]?.timeZone ?? null,
      rescheduled_from_uid:
        triggerEvent === "BOOKING_RESCHEDULED" ? (booking.rescheduleUid ?? null) : null,
      status: "scheduled",
    });
    await advanceOrderAfterBooking(admin, target.order_id);
  } else if (triggerEvent === "BOOKING_CANCELLED") {
    await update({
      status: "pending_schedule",
      scheduled_at: null,
      meeting_url: null,
      cal_booking_uid: null,
      cancelled_reason: booking.cancellationReason ?? null,
    });
  } else if (triggerEvent === "MEETING_ENDED") {
    await update({ status: "completed" });
    await reopenDeliveryAfterFollowUp(admin, target.order_id, target.consultation_number);
  }
  return target.id;
}
