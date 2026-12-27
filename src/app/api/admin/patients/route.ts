import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiContext } from "@/lib/admin-auth-server";
import { resolveDeliveryDue } from "@/lib/delivery-due";
import { provisionPaidOrder } from "@/lib/order-provisioning";

const createPatientSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  whatsapp: z.string().trim().max(30).optional().default(""),
  planSlug: z.enum(["start-nutri", "lc30", "lc60"]),
  amountCents: z.number().int().min(0).max(500_000),
  notes: z.string().max(600).optional().default(""),
});

export async function GET() {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview", patients: [] });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const { data, error } = await ctx.admin
    .from("orders")
    .select(
      "id, user_id, final_amount_cents, clinical_status, created_at, admin_notes, delivery_due_at, profiles(full_name, email, whatsapp), plans(slug, name), appointments(status, scheduled_at)"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ ok: false, error: "Erro ao listar pacientes." }, { status: 500 });
  }

  const patients = (data ?? []).map(({ appointments, ...row }) => ({
    ...row,
    delivery_due_at: resolveDeliveryDue({
      clinicalStatus: row.clinical_status,
      storedDueAt: row.delivery_due_at,
      appointments: appointments ?? [],
    }),
  }));

  return NextResponse.json({ ok: true, mode: "live", patients });
}

export async function POST(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = createPatientSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Dados do paciente inválidos." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const email = input.email.toLowerCase();
  const rawWa = input.whatsapp.replace(/\D/g, "");
  const normalizedWa =
    rawWa.length === 10 || rawWa.length === 11 ? `55${rawWa}` : rawWa;

  const { data: existing } = await ctx.admin
    .from("profiles")
    .select("id, role")
    .eq("email", email)
    .maybeSingle();

  if (existing?.role === "admin") {
    return NextResponse.json(
      { ok: false, error: "Este e-mail pertence à conta da administradora." },
      { status: 400 }
    );
  }

  // Garante unicidade do WhatsApp entre pacientes diferentes
  if (normalizedWa) {
    const waVariants = Array.from(new Set([normalizedWa, rawWa].filter(Boolean)));
    const { data: waOwners } = await ctx.admin
      .from("profiles")
      .select("id")
      .in("whatsapp", waVariants)
      .limit(2);
    const conflict = (waOwners ?? []).find((row) => row.id !== existing?.id);
    if (conflict) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Este número de WhatsApp já está cadastrado em outro paciente. Cada cliente precisa ter telefone único.",
        },
        { status: 409 }
      );
    }
  }

  let userId: string;
  if (existing?.id) {
    userId = existing.id;
  } else {
    const { data: created, error: authErr } = await ctx.admin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { full_name: input.fullName },
    });
    if (authErr || !created.user) {
      return NextResponse.json(
        { ok: false, error: "Não foi possível criar o acesso do paciente." },
        { status: 500 }
      );
    }
    userId = created.user.id;
  }

  await ctx.admin
    .from("profiles")
    .update({
      full_name: input.fullName,
      whatsapp: normalizedWa || null,
    })
    .eq("id", userId);

  const { data: planRow } = await ctx.admin
    .from("plans")
    .select("id, name, consultations_count")
    .eq("slug", input.planSlug)
    .single();

  if (!planRow) {
    return NextResponse.json({ ok: false, error: "Plano não encontrado." }, { status: 404 });
  }

  const { data: order, error: orderErr } = await ctx.admin
    .from("orders")
    .insert({
      user_id: userId,
      plan_id: planRow.id,
      original_amount_cents: input.amountCents,
      discount_amount_cents: 0,
      final_amount_cents: input.amountCents,
      payment_status: "confirmed",
      clinical_status: "awaiting_anamnesis",
      admin_notes: input.notes || null,
    })
    .select("id")
    .single();

  if (orderErr || !order) {
    return NextResponse.json({ ok: false, error: "Erro ao criar pedido do paciente." }, { status: 500 });
  }

  // Mesmo que o webhook do Asaas faz num pagamento pelo site: libera anamnese,
  // vagas de consulta (sem elas o agendamento não se liga ao pedido) e fatura.
  try {
    await provisionPaidOrder(ctx.admin, {
      orderId: order.id,
      userId,
      planName: planRow.name,
      consultationsCount: planRow.consultations_count ?? 0,
      amountCents: input.amountCents,
      verifiedByNutritionist: true,
    });
  } catch (err) {
    // Desfaz o pedido para não sobrar um cadastro sem anamnese ou consultas.
    console.error("[admin-patients] falha ao liberar o pedido", err);
    await ctx.admin.from("orders").delete().eq("id", order.id);
    return NextResponse.json(
      { ok: false, error: "Não foi possível concluir o cadastro. Tente de novo." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, mode: "live", orderId: order.id, userId });
}

export async function DELETE(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get("orderId")?.trim();
  if (!orderId) {
    return NextResponse.json({ ok: false, error: "Informe o orderId." }, { status: 400 });
  }

  const { error } = await ctx.admin.from("orders").delete().eq("id", orderId);
  if (error) {
    return NextResponse.json({ ok: false, error: "Erro ao excluir registro." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, mode: "live" });
}

const updatePatientSchema = z.object({
  orderId: z.string().uuid(),
  clinicalStatus: z
    .enum([
      "awaiting_payment",
      "awaiting_anamnesis",
      "awaiting_schedule",
      "in_preparation",
      "delivered_dietsystem",
      "completed",
      "cancelled",
    ])
    .optional(),
  notes: z.string().max(600).optional(),
});

/** PATCH /api/admin/patients — atualiza status clínico e/ou anotações do pedido. */
export async function PATCH(request: Request) {
  const ctx = await requireAdminApiContext();
  if (ctx.status === "preview") {
    return NextResponse.json({ ok: true, mode: "preview" });
  }
  if (ctx.status !== "ok") {
    return NextResponse.json({ ok: false, error: "Acesso restrito." }, { status: 403 });
  }

  const parsed = updatePatientSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || (!parsed.data.clinicalStatus && parsed.data.notes === undefined)) {
    return NextResponse.json({ ok: false, error: "Dados inválidos." }, { status: 400 });
  }

  const update: Record<string, unknown> = {};
  if (parsed.data.clinicalStatus) update.clinical_status = parsed.data.clinicalStatus;
  if (parsed.data.notes !== undefined) update.admin_notes = parsed.data.notes;

  const { data, error } = await ctx.admin
    .from("orders")
    .update(update)
    .eq("id", parsed.data.orderId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ ok: false, error: "Erro ao atualizar paciente." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, mode: "live" });
}
