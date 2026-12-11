import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiContext } from "@/lib/admin-auth-server";
import { sendTransactionalEmail } from "@/lib/email-resend";
import {
  EXTRA_CONSULTATION_COLUMNS,
  EXTRA_MESSAGE_COLUMNS,
  formatConsultationDate,
  mapExtraConsultationRows,
  safeExternalUrl,
} from "@/lib/extra-consultations";
import { escapeHtml } from "@/lib/security";
import { absoluteUrl } from "@/lib/site-config";
import { formatBRL } from "@/lib/utils";

/**
 * Consulta avulsa — painel da Dra. Letícia.
 * GET: todos os chamados com dados de contato do paciente.
 * PATCH: aprovar com valor, recusar, registrar horário, marcar pago/realizada, cancelar.
 * POST: responder na conversa do chamado.
 * Cada mudança avisa o paciente por e-mail (Resend), quando configurado.
 */

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((v) => (v ? safeExternalUrl(v) : null));

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("approve"),
    id: z.string().uuid(),
    priceCents: z.number().int().min(0).max(10_000_000),
    adminMessage: z.string().trim().max(1500).optional().default(""),
    paymentUrl: optionalUrl,
  }),
  z.object({
    action: z.literal("decline"),
    id: z.string().uuid(),
    adminMessage: z.string().trim().max(1500).optional().default(""),
  }),
  z.object({
    action: z.literal("schedule"),
    id: z.string().uuid(),
    scheduledAt: z.string().datetime({ offset: true }),
    durationMin: z.number().int().min(15).max(240).default(60),
    modality: z.enum(["online", "presencial"]),
    meetingUrl: optionalUrl,
    location: z.string().trim().max(300).optional().default(""),
    priceCents: z.number().int().min(0).max(10_000_000).optional(),
    adminMessage: z.string().trim().max(1500).optional().default(""),
  }),
  z.object({
    action: z.literal("payment"),
    id: z.string().uuid(),
    paymentStatus: z.enum(["pending", "paid", "waived"]),
  }),
  z.object({ action: z.literal("complete"), id: z.string().uuid() }),
  z.object({
    action: z.literal("cancel"),
    id: z.string().uuid(),
    adminMessage: z.string().trim().max(1500).optional().default(""),
  }),
]);

const messageSchema = z.object({
  consultationId: z.string().uuid(),
  message: z.string().trim().min(1).max(1500),
});

function denied(status: string) {
  if (status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview", consultations: [] });
  }
  return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
}

export async function GET() {
  const ctx = await requireAdminApiContext();
  if (ctx.status !== "ok") return denied(ctx.status);

  const { data: rows, error } = await ctx.admin
    .from("extra_consultations")
    .select(EXTRA_CONSULTATION_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) {
    return NextResponse.json({ ok: false, error: "Erro ao carregar." }, { status: 500 });
  }

  const list = rows ?? [];
  const ids = list.map((r) => r.id);
  const userIds = Array.from(new Set(list.map((r) => r.user_id)));

  const [{ data: messageRows }, { data: profiles }] = await Promise.all([
    ids.length
      ? ctx.admin
          .from("extra_consultation_messages")
          .select(EXTRA_MESSAGE_COLUMNS)
          .in("consultation_id", ids)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] }),
    userIds.length
      ? ctx.admin.from("profiles").select("id, full_name, email, whatsapp").in("id", userIds)
      : Promise.resolve({ data: [] }),
  ]);

  const profileById = new Map(
    (profiles ?? []).map((p: { id: string; full_name: string | null; email: string; whatsapp: string | null }) => [
      p.id,
      p,
    ])
  );

  const consultations = mapExtraConsultationRows(list, messageRows ?? []).map((c) => {
    const p = profileById.get(c.userId);
    return {
      ...c,
      patient: {
        fullName: p?.full_name || p?.email || "Paciente",
        email: p?.email ?? "",
        whatsapp: p?.whatsapp ?? null,
      },
    };
  });

  return NextResponse.json({ ok: true, mode: "live", consultations });
}

async function notifyPatient(
  admin: NonNullable<Awaited<ReturnType<typeof requireAdminApiContext>>["admin"]>,
  userId: string,
  subject: string,
  bodyHtml: string
) {
  const { data: profile } = await admin
    .from("profiles")
    .select("email, full_name")
    .eq("id", userId)
    .maybeSingle();
  if (!profile?.email) return;
  const firstName = escapeHtml((profile.full_name || "").split(" ")[0] || "");
  await sendTransactionalEmail({
    to: profile.email,
    subject,
    html: `<p>Olá${firstName ? `, ${firstName}` : ""}!</p>${bodyHtml}<p>Veja os detalhes na sua <a href="${absoluteUrl(
      "/paciente"
    )}">Área do Paciente</a>, na aba Consulta avulsa.</p><p>Dra. Letícia Cabeça</p>`,
  });
}

export async function PATCH(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status !== "ok") return denied(ctx.status);

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Dados inválidos." }, { status: 400 });
  }
  const input = parsed.data;

  const { data: current } = await ctx.admin
    .from("extra_consultations")
    .select("id, user_id, status, price_cents")
    .eq("id", input.id)
    .maybeSingle();
  if (!current) {
    return NextResponse.json({ ok: false, error: "Pedido não encontrado." }, { status: 404 });
  }

  const now = new Date().toISOString();
  let update: Record<string, unknown> = {};
  let email: { subject: string; html: string } | null = null;

  switch (input.action) {
    case "approve":
      update = {
        status: "approved",
        price_cents: input.priceCents,
        payment_url: input.paymentUrl,
        admin_message: input.adminMessage || null,
        approved_at: now,
      };
      email = {
        subject: "Sua consulta avulsa foi aprovada",
        html: `<p>A Dra. Letícia aprovou o seu pedido de consulta avulsa. Valor: <strong>${escapeHtml(
          formatBRL(input.priceCents)
        )}</strong>.</p>${
          input.adminMessage ? `<blockquote>${escapeHtml(input.adminMessage)}</blockquote>` : ""
        }<p>Agora é só combinar o dia e o horário pela conversa do pedido.</p>`,
      };
      break;
    case "decline":
      update = {
        status: "declined",
        admin_message: input.adminMessage || null,
        closed_at: now,
      };
      email = {
        subject: "Sobre o seu pedido de consulta avulsa",
        html: `<p>A Dra. Letícia respondeu o seu pedido de consulta avulsa.</p>${
          input.adminMessage ? `<blockquote>${escapeHtml(input.adminMessage)}</blockquote>` : ""
        }`,
      };
      break;
    case "schedule": {
      if (current.status === "declined" || current.status === "cancelled") {
        return NextResponse.json({ ok: false, error: "Pedido encerrado." }, { status: 409 });
      }
      const priceCents = input.priceCents ?? current.price_cents;
      update = {
        status: "scheduled",
        scheduled_at: new Date(input.scheduledAt).toISOString(),
        duration_min: input.durationMin,
        modality: input.modality,
        meeting_url: input.modality === "online" ? input.meetingUrl : null,
        location: input.modality === "presencial" ? input.location || null : null,
        scheduled_set_at: now,
        ...(priceCents !== null && priceCents !== undefined ? { price_cents: priceCents } : {}),
        ...(current.status === "requested" ? { approved_at: now } : {}),
        ...(input.adminMessage ? { admin_message: input.adminMessage } : {}),
      };
      email = {
        subject: "Sua consulta avulsa está marcada",
        html: `<p>Sua consulta avulsa com a Dra. Letícia está marcada para <strong>${escapeHtml(
          formatConsultationDate(update.scheduled_at as string, "America/Belem")
        )} (horário de Brasília)</strong> (${input.durationMin} min, ${input.modality}).</p>`,
      };
      break;
    }
    case "payment":
      update = { payment_status: input.paymentStatus };
      break;
    case "complete":
      update = { status: "completed", closed_at: now };
      break;
    case "cancel":
      update = {
        status: "cancelled",
        admin_message: input.adminMessage || null,
        closed_at: now,
      };
      email = {
        subject: "Sua consulta avulsa foi cancelada",
        html: `<p>A consulta avulsa foi cancelada pela Dra. Letícia.</p>${
          input.adminMessage ? `<blockquote>${escapeHtml(input.adminMessage)}</blockquote>` : ""
        }`,
      };
      break;
  }

  const { data: saved, error } = await ctx.admin
    .from("extra_consultations")
    .update(update)
    .eq("id", input.id)
    .select(EXTRA_CONSULTATION_COLUMNS)
    .single();
  if (error || !saved) {
    return NextResponse.json({ ok: false, error: "Não foi possível salvar." }, { status: 500 });
  }

  if (email) await notifyPatient(ctx.admin, current.user_id, email.subject, email.html);

  return NextResponse.json({ ok: true, consultation: mapExtraConsultationRows([saved], [])[0] });
}

export async function POST(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status !== "ok") return denied(ctx.status);

  const parsed = messageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Mensagem inválida." }, { status: 400 });
  }

  const { data: consultation } = await ctx.admin
    .from("extra_consultations")
    .select("id, user_id")
    .eq("id", parsed.data.consultationId)
    .maybeSingle();
  if (!consultation) {
    return NextResponse.json({ ok: false, error: "Pedido não encontrado." }, { status: 404 });
  }

  const { data: msg, error } = await ctx.admin
    .from("extra_consultation_messages")
    .insert({
      consultation_id: consultation.id,
      author_role: "admin",
      author_name: "Dra. Letícia Cabeça",
      message: parsed.data.message,
    })
    .select(EXTRA_MESSAGE_COLUMNS)
    .single();
  if (error || !msg) {
    return NextResponse.json({ ok: false, error: "Não foi possível enviar." }, { status: 500 });
  }

  await notifyPatient(
    ctx.admin,
    consultation.user_id,
    "Nova mensagem da Dra. Letícia sobre a sua consulta avulsa",
    `<blockquote>${escapeHtml(parsed.data.message)}</blockquote>`
  );

  return NextResponse.json({
    ok: true,
    message: {
      id: msg.id,
      authorRole: msg.author_role,
      authorName: msg.author_name,
      message: msg.message,
      createdAt: msg.created_at,
    },
  });
}
