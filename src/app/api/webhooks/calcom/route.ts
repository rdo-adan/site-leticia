import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";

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
  const booking = body.payload;
  const bookingUid = booking?.uid || String(booking?.bookingId || "");

  if (!booking || !bookingUid) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const admin = createAdminSupabase();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Supabase admin não configurado." },
      { status: 503 }
    );
  }

  // Idempotência: evita reprocessar o mesmo evento + timestamp
  const eventId = `${triggerEvent}:${bookingUid}:${body.createdAt ?? ""}`;
  const { error: idempotencyErr } = await admin.from("webhook_events").insert({
    provider: "calcom",
    event_id: eventId,
    event_type: triggerEvent,
    payload: body,
  });

  if (idempotencyErr?.code === "23505") {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  const metadata = booking.metadata ?? {};
  const metaOrderId =
    typeof metadata.orderId === "string" ? metadata.orderId : null;
  const metaConsultationNum = Number(metadata.consultationNumber ?? 1) || 1;
  const attendee = booking.attendees?.[0];
  const attendeeEmail = attendee?.email?.trim().toLowerCase() ?? null;
  const attendeeTimezone = attendee?.timeZone ?? null;
  const meetingUrl = extractMeetingUrl(booking);

  // Localiza o appointment alvo: primeiro por cal_booking_uid, depois por orderId + consultationNumber, depois por email do paciente
  let targetAppointmentId: string | null = null;
  let targetOrderId: string | null = metaOrderId;

  const lookupUid = booking.rescheduleUid || bookingUid;
  const { data: byUid } = await admin
    .from("appointments")
    .select("id, order_id")
    .eq("cal_booking_uid", lookupUid)
    .maybeSingle();

  if (byUid) {
    targetAppointmentId = byUid.id;
    targetOrderId = byUid.order_id;
  } else if (metaOrderId) {
    // Segurança: o orderId vem da URL de agendamento (editável por qualquer pessoa).
    // Só vincula se o e-mail de quem agendou for o mesmo do dono do pedido.
    const { data: byOrder } = await admin
      .from("appointments")
      .select("id, order_id, user_id")
      .eq("order_id", metaOrderId)
      .eq("consultation_number", metaConsultationNum)
      .maybeSingle();
    if (byOrder && attendeeEmail) {
      const { data: owner } = await admin
        .from("profiles")
        .select("email")
        .eq("id", byOrder.user_id)
        .maybeSingle();
      if (owner?.email?.trim().toLowerCase() === attendeeEmail) {
        targetAppointmentId = byOrder.id;
        targetOrderId = byOrder.order_id;
      }
    }
  } else if (attendeeEmail) {
    const { data: profile } = await admin
      .from("profiles")
      .select("id")
      .eq("email", attendeeEmail)
      .maybeSingle();

    if (profile?.id) {
      const { data: pendingSlot } = await admin
        .from("appointments")
        .select("id, order_id")
        .eq("user_id", profile.id)
        .eq("status", "pending_schedule")
        .order("consultation_number", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (pendingSlot) {
        targetAppointmentId = pendingSlot.id;
        targetOrderId = pendingSlot.order_id;
      }
    }
  }

  if (!targetAppointmentId) {
    return NextResponse.json({ ok: true, matched: false });
  }

  if (triggerEvent === "BOOKING_CREATED" || triggerEvent === "BOOKING_RESCHEDULED") {
    await admin
      .from("appointments")
      .update({
        cal_booking_uid: bookingUid,
        scheduled_at: booking.startTime ?? null,
        meeting_url: meetingUrl,
        attendee_timezone: attendeeTimezone,
        rescheduled_from_uid:
          triggerEvent === "BOOKING_RESCHEDULED"
            ? booking.rescheduleUid ?? null
            : null,
        status: "scheduled",
      })
      .eq("id", targetAppointmentId);

    // Avança status clínico do pedido para `in_preparation` quando a consulta é agendada
    if (targetOrderId) {
      await admin
        .from("orders")
        .update({ clinical_status: "in_preparation" })
        .eq("id", targetOrderId)
        .in("clinical_status", ["awaiting_schedule", "awaiting_anamnesis"]);
    }
  } else if (triggerEvent === "BOOKING_CANCELLED") {
    await admin
      .from("appointments")
      .update({
        status: "pending_schedule",
        scheduled_at: null,
        meeting_url: null,
        cal_booking_uid: null,
        cancelled_reason: booking.cancellationReason ?? null,
      })
      .eq("id", targetAppointmentId);
  } else if (triggerEvent === "MEETING_ENDED") {
    await admin
      .from("appointments")
      .update({ status: "completed" })
      .eq("id", targetAppointmentId);
  }

  return NextResponse.json({
    ok: true,
    matched: true,
    appointmentId: targetAppointmentId,
    event: triggerEvent,
  });
}
