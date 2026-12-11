import { NextResponse } from "next/server";
import { z } from "zod";
import { sendTransactionalEmail } from "@/lib/email-resend";
import {
  EXTRA_CONSULTATION_COLUMNS,
  EXTRA_MESSAGE_COLUMNS,
  isExtraConsultationOpen,
  mapExtraConsultationRows,
} from "@/lib/extra-consultations";
import { checkRateLimit, escapeHtml, getClientIp } from "@/lib/security";
import { absoluteUrl } from "@/lib/site-config";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * Consulta avulsa — lado do paciente.
 * GET: lista só os pedidos do próprio paciente (RLS do Supabase com a sessão dele).
 * POST action=request: abre um chamado novo para a Dra. Letícia.
 * POST action=message: escreve na conversa de um chamado que é dele.
 * O paciente nunca altera status, valor, data ou link: isso só pela rota admin.
 */

const requestSchema = z.object({
  action: z.literal("request"),
  reason: z.string().trim().min(5).max(1500),
  preferredTimes: z.string().trim().max(500).optional().default(""),
  modality: z.enum(["online", "presencial"]).default("online"),
  orderId: z.string().max(80).nullable().optional(),
});

const messageSchema = z.object({
  action: z.literal("message"),
  consultationId: z.string().uuid(),
  message: z.string().trim().min(1).max(1500),
});

const bodySchema = z.discriminatedUnion("action", [requestSchema, messageSchema]);

const MAX_OPEN_REQUESTS = 3;

export async function GET() {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ ok: true, mode: "preview", consultations: [] });
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Autenticação necessária." }, { status: 401 });
  }

  const { data: rows, error } = await supabase
    .from("extra_consultations")
    .select(EXTRA_CONSULTATION_COLUMNS)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    return NextResponse.json({ ok: false, error: "Não foi possível carregar." }, { status: 500 });
  }

  const ids = (rows ?? []).map((r) => r.id);
  const { data: messageRows } = ids.length
    ? await supabase
        .from("extra_consultation_messages")
        .select(EXTRA_MESSAGE_COLUMNS)
        .in("consultation_id", ids)
        .order("created_at", { ascending: true })
    : { data: [] };

  return NextResponse.json({
    ok: true,
    mode: "live",
    consultations: mapExtraConsultationRows(rows ?? [], messageRows ?? []),
  });
}

export async function POST(request: Request) {
  const rl = checkRateLimit("patient-extra-consultation", getClientIp(request), 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Muitas mensagens em sequência. Aguarde instantes." },
      { status: 429 }
    );
  }

  const supabase = await createServerSupabase();
  const admin = createAdminSupabase();
  if (!supabase) {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Serviço indisponível." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Autenticação necessária." }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Dados inválidos." }, { status: 400 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, whatsapp")
    .eq("id", user.id)
    .maybeSingle();
  const patientName = profile?.full_name || user.email || "Paciente";
  const adminNotify = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
  const adminLink = absoluteUrl("/admin");

  if (parsed.data.action === "request") {
    const { count } = await supabase
      .from("extra_consultations")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .in("status", ["requested", "approved"]);
    if ((count ?? 0) >= MAX_OPEN_REQUESTS) {
      return NextResponse.json(
        { ok: false, error: "Você já tem pedidos em aberto. Aguarde a resposta da Dra. Letícia." },
        { status: 409 }
      );
    }

    // Pedido opcionalmente ligado a um plano do próprio paciente (conferido aqui)
    let orderId: string | null = null;
    if (parsed.data.orderId && /^[0-9a-f-]{36}$/i.test(parsed.data.orderId)) {
      const { data: order } = await supabase
        .from("orders")
        .select("id")
        .eq("id", parsed.data.orderId)
        .eq("user_id", user.id)
        .maybeSingle();
      orderId = order?.id ?? null;
    }

    const { data: inserted, error } = await admin
      .from("extra_consultations")
      .insert({
        user_id: user.id,
        order_id: orderId,
        status: "requested",
        reason: parsed.data.reason,
        preferred_times: parsed.data.preferredTimes || null,
        modality: parsed.data.modality,
      })
      .select(EXTRA_CONSULTATION_COLUMNS)
      .single();

    if (error || !inserted) {
      return NextResponse.json({ ok: false, error: "Não foi possível enviar o pedido." }, { status: 500 });
    }

    if (adminNotify) {
      await sendTransactionalEmail({
        to: adminNotify,
        subject: `Novo pedido de consulta avulsa — ${patientName}`,
        html: `<p><strong>${escapeHtml(patientName)}</strong> pediu uma consulta avulsa (${escapeHtml(
          parsed.data.modality
        )}).</p><p><strong>Motivo:</strong></p><blockquote>${escapeHtml(parsed.data.reason)}</blockquote>${
          parsed.data.preferredTimes
            ? `<p><strong>Preferência de horário:</strong> ${escapeHtml(parsed.data.preferredTimes)}</p>`
            : ""
        }${
          profile?.whatsapp ? `<p><strong>WhatsApp:</strong> ${escapeHtml(profile.whatsapp)}</p>` : ""
        }<p>Aprove, informe o valor e combine o horário no <a href="${adminLink}">painel da administradora</a>, aba Consultas avulsas.</p>`,
      });
    }

    return NextResponse.json({
      ok: true,
      mode: "live",
      consultation: mapExtraConsultationRows([inserted], [])[0],
    });
  }

  // action === "message": confere que o chamado é do paciente (RLS com a sessão dele)
  const { data: own } = await supabase
    .from("extra_consultations")
    .select("id, status")
    .eq("id", parsed.data.consultationId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!own) {
    return NextResponse.json({ ok: false, error: "Pedido não encontrado." }, { status: 404 });
  }
  if (!isExtraConsultationOpen(own.status)) {
    return NextResponse.json({ ok: false, error: "Este pedido já foi encerrado." }, { status: 409 });
  }

  const { data: msg, error: msgError } = await admin
    .from("extra_consultation_messages")
    .insert({
      consultation_id: own.id,
      author_role: "patient",
      author_name: patientName.slice(0, 160),
      message: parsed.data.message,
    })
    .select(EXTRA_MESSAGE_COLUMNS)
    .single();

  if (msgError || !msg) {
    return NextResponse.json({ ok: false, error: "Não foi possível enviar a mensagem." }, { status: 500 });
  }

  if (adminNotify) {
    await sendTransactionalEmail({
      to: adminNotify,
      subject: `Mensagem na consulta avulsa — ${patientName}`,
      html: `<p><strong>${escapeHtml(patientName)}</strong> escreveu no chamado da consulta avulsa:</p><blockquote>${escapeHtml(
        parsed.data.message
      )}</blockquote><p>Responda no <a href="${adminLink}">painel da administradora</a>.</p>`,
    });
  }

  return NextResponse.json({
    ok: true,
    mode: "live",
    message: {
      id: msg.id,
      authorRole: msg.author_role,
      authorName: msg.author_name,
      message: msg.message,
      createdAt: msg.created_at,
    },
  });
}
