import { NextResponse } from "next/server";
import { z } from "zod";
import { notifyAdmin } from "@/lib/admin-notify";
import {
  anamnesisDraftSchema,
  anamnesisSubmitSchema,
  EMPTY_ANAMNESIS_ANSWERS,
  type AiBodyAnalysisResult,
  type AnamnesisAnswers,
} from "@/lib/anamnesis-schema";
import { buildClinicalNutritionReport } from "@/lib/nutrition-calculations";
import { checkRateLimit, escapeHtml, getClientIp } from "@/lib/security";
import { absoluteUrl } from "@/lib/site-config";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

const postBodySchema = z.object({
  orderId: z.string().min(1),
  action: z.enum(["draft", "submit"]),
  answers: z.record(z.string(), z.unknown()),
  aiAnalysis: z.unknown().nullable().optional(),
});

// Formato esperado da análise de fotos. O navegador envia esse objeto, então
// ele é validado e limitado em tamanho antes de ir para o prontuário.
const aiAnalysisSchema = z.object({
  mode: z.enum(["gemini-vision", "anthropometric-fallback"]),
  analyzedAt: z.string().max(40),
  photosAnalyzedCount: z.number().int().min(0).max(3),
  estimatedBodyFatMin: z.number().min(0).max(80),
  estimatedBodyFatMax: z.number().min(0).max(80),
  estimatedBodyFatMid: z.number().min(0).max(80),
  fatDistributionPattern: z.string().max(300),
  estimatedWaistCm: z.number().min(0).max(300).nullable(),
  estimatedHipCm: z.number().min(0).max(300).nullable(),
  postureAndSymmetryNotes: z.string().max(1500),
  clinicalObservations: z.array(z.string().max(600)).max(6),
  confidenceLevel: z.enum(["alta", "moderada", "preliminar"]),
  disclaimer: z.string().max(600),
  method: z.string().max(40).optional(),
  methodLabel: z.string().max(200).optional(),
  photoQuality: z
    .array(
      z.object({
        angle: z.enum(["photo_front", "photo_side", "photo_back"]),
        usable: z.boolean(),
        issues: z.array(z.string().max(200)).max(5),
      })
    )
    .max(3)
    .optional(),
  photoMeasurement: z
    .object({
      waistCm: z.number().min(0).max(300).nullable(),
      hipCm: z.number().min(0).max(300).nullable(),
      warnings: z.array(z.string().max(300)).max(8),
    })
    .nullable()
    .optional(),
});

export async function GET(request: Request) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      mode: "preview",
      anamnesis: null,
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Autenticação necessária." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get("orderId");

  const query = supabase
    .from("anamnesis_forms")
    .select(
      "id, order_id, status, answers, clinical_report, ai_body_analysis, submitted_at, updated_at"
    )
    .eq("user_id", user.id);

  const { data, error } = orderId
    ? await query.eq("order_id", orderId).maybeSingle()
    : await query.order("updated_at", { ascending: false }).limit(1).maybeSingle();

  if (error) {
    return NextResponse.json(
      { ok: false, error: "Erro ao carregar questionário." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "live",
    anamnesis: data ?? null,
  });
}

export async function POST(request: Request) {
  const rl = checkRateLimit("anamnesis-post", getClientIp(request), 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Muitas tentativas de salvamento. Aguarde instantes." },
      { status: 429 }
    );
  }
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Corpo JSON inválido." },
      { status: 400 }
    );
  }

  const envelope = postBodySchema.safeParse(raw);
  if (!envelope.success) {
    return NextResponse.json(
      { ok: false, error: "Payload inválido." },
      { status: 400 }
    );
  }

  const { orderId, action, answers, aiAnalysis } = envelope.data;

  // Valida respostas conforme ação (rascunho permissivo vs envio final com obrigatórios)
  const parsedAnswers =
    action === "submit"
      ? anamnesisSubmitSchema.safeParse(answers)
      : anamnesisDraftSchema.safeParse(answers);

  if (!parsedAnswers.success) {
    const firstIssue =
      parsedAnswers.error.issues[0]?.message ||
      "Preencha todos os campos obrigatórios antes de enviar.";
    return NextResponse.json(
      { ok: false, error: firstIssue },
      { status: 400 }
    );
  }

  const mergedAnswers: AnamnesisAnswers = {
    ...EMPTY_ANAMNESIS_ANSWERS,
    ...parsedAnswers.data,
  };
  let typedAi: AiBodyAnalysisResult | null = null;
  if (aiAnalysis !== undefined && aiAnalysis !== null) {
    const parsedAi = aiAnalysisSchema.safeParse(aiAnalysis);
    if (!parsedAi.success) {
      return NextResponse.json(
        { ok: false, error: "Análise de fotos inválida." },
        { status: 400 }
      );
    }
    typedAi = parsedAi.data;
  }
  const clinicalReport = buildClinicalNutritionReport(mergedAnswers, typedAi);

  const supabase = await createServerSupabase();
  const admin = createAdminSupabase();

  // Modo Demonstração (sem Supabase conectado no .env.local)
  if (!supabase || !admin) {
    return NextResponse.json({
      ok: true,
      mode: "preview",
      status: action === "submit" ? "submitted" : "draft",
      submittedAt: action === "submit" ? new Date().toISOString() : null,
      clinicalReport,
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Faça login para salvar seu questionário." },
      { status: 401 }
    );
  }

  // Confirma propriedade do pedido no servidor
  const { data: order, error: orderErr } = await admin
    .from("orders")
    .select(
      "id, user_id, payment_status, clinical_status, plans(slug, name, consultations_count)"
    )
    .eq("id", orderId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (orderErr || !order) {
    return NextResponse.json(
      { ok: false, error: "Pedido não encontrado para esta conta." },
      { status: 404 }
    );
  }

  // Mesma regra do banco (RLS): anamnese só depois do pagamento confirmado.
  if (
    order.payment_status !== "confirmed" &&
    order.payment_status !== "received"
  ) {
    return NextResponse.json(
      { ok: false, error: "O questionário é liberado após a confirmação do pagamento." },
      { status: 403 }
    );
  }

  const { data: existingForm } = await admin
    .from("anamnesis_forms")
    .select("id, status")
    .eq("order_id", order.id)
    .maybeSingle();

  if (existingForm?.status === "reviewed") {
    return NextResponse.json(
      {
        ok: false,
        error: "Este questionário já foi revisado pela Dra. Letícia.",
      },
      { status: 409 }
    );
  }

  // Depois de enviado, o questionário fica travado: um rascunho (ou uma segunda aba
  // aberta) não pode sobrescrever as respostas enquanto a Dra. Letícia monta a dieta.
  if (existingForm?.status === "submitted") {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Seu questionário já foi enviado. Para corrigir alguma resposta, fale com a Dra. Letícia.",
      },
      { status: 409 }
    );
  }

  const nowIso = new Date().toISOString();
  const nextStatus = action === "submit" ? "submitted" : "draft";

  const { error: upsertErr } = await admin.from("anamnesis_forms").upsert(
    {
      order_id: order.id,
      user_id: user.id,
      status: nextStatus,
      answers: mergedAnswers,
      clinical_report: clinicalReport,
      ai_body_analysis: typedAi,
      submitted_at: action === "submit" ? nowIso : null,
    },
    { onConflict: "order_id" }
  );

  if (upsertErr) {
    return NextResponse.json(
      { ok: false, error: "Não foi possível salvar o questionário." },
      { status: 500 }
    );
  }

  let nextClinicalStatus = order.clinical_status;

  if (action === "submit" && order.clinical_status === "awaiting_anamnesis") {
    const plan = Array.isArray(order.plans) ? order.plans[0] : order.plans;
    const consultationsCount = plan?.consultations_count ?? 0;

    if (consultationsCount > 0) {
      nextClinicalStatus = "awaiting_schedule";
      const { error } = await admin
        .from("orders")
        .update({ clinical_status: nextClinicalStatus })
        .eq("id", order.id);
      if (error) console.error("[anamnesis] status do pedido não atualizado", error);
    } else {
      nextClinicalStatus = "in_preparation";
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 7);
      const { error } = await admin
        .from("orders")
        .update({
          clinical_status: nextClinicalStatus,
          delivery_due_at: dueDate.toISOString(),
        })
        .eq("id", order.id);
      if (error) console.error("[anamnesis] prazo de entrega não gravado", error);
    }
  }

  if (action === "submit") {
    const { data: profile } = await admin
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();
    const name = profile?.full_name || user.email || "Paciente";
    const plan = Array.isArray(order.plans) ? order.plans[0] : order.plans;
    const next =
      (plan?.consultations_count ?? 0) > 0
        ? "O próximo passo é a consulta por videochamada."
        : "O prazo para entregar o plano já está contando e aparece na lista de pacientes.";
    // Sem respostas do questionário no e-mail: são dados de saúde e ficam só no painel.
    await notifyAdmin(admin, "onNewAnamnesis", {
      subject: `Questionário recebido — ${name}`,
      html: `<p><strong>${escapeHtml(name)}</strong> (${escapeHtml(plan?.name ?? "plano")}) enviou o questionário de saúde. ${next}</p><p><a href="${absoluteUrl("/admin#pacientes")}">Abrir no Consultório Digital</a></p>`,
    });
  }

  return NextResponse.json({
    ok: true,
    mode: "live",
    status: nextStatus,
    submittedAt: action === "submit" ? nowIso : null,
    clinicalStatus: nextClinicalStatus,
    clinicalReport,
  });
}
