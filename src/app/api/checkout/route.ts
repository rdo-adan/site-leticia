import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createAsaasPayment,
  findOrCreateAsaasCustomer,
  getAsaasPixQrCode,
  isAsaasConfigured,
} from "@/lib/asaas";
import { validateCouponServer } from "@/lib/coupons-service";
import { isValidCpf, stripDigits } from "@/lib/cpf";
import { getDefaultPlanBySlug } from "@/lib/plans-data";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

const checkoutSchema = z.object({
  planSlug: z.enum(["start-nutri", "lc30", "lc60"]),
  billingType: z.enum(["PIX", "CREDIT_CARD"]),
  couponCode: z.string().trim().max(40).optional().default(""),
  fullName: z.string().trim().min(3).max(120),
  email: z.string().trim().email().max(160),
  cpf: z.string().refine(isValidCpf, "CPF inválido"),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida"),
  whatsapp: z.string().refine((v) => stripDigits(v).length >= 10, "WhatsApp inválido"),
  cityState: z.string().trim().min(2).max(120),
  gender: z.string().trim().min(1).max(60),
  lgpdConsent: z.literal(true),
});

function getDueDateIso(daysFromNow = 2): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date.toISOString().slice(0, 10);
}

export async function POST(request: Request) {
  const rl = checkRateLimit("checkout", getClientIp(request), 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Muitas tentativas de inscrição. Aguarde um minuto." },
      { status: 429 }
    );
  }
  try {
    const json = await request.json().catch(() => null);
    const parsed = checkoutSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: "Dados inválidos. Verifique os campos obrigatórios e o CPF.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const cpfDigits = stripDigits(input.cpf);
    const phoneDigits = stripDigits(input.whatsapp);
    const normalizedEmail = input.email.toLowerCase();

    const fallbackPlan = getDefaultPlanBySlug(input.planSlug);
    let originalAmountCents = fallbackPlan?.priceCents ?? 10000;
    let discountAmountCents = 0;
    let finalAmountCents = originalAmountCents;
    let couponId: string | null = null;
    let appliedCouponCode: string | null = null;

    if (input.couponCode) {
      const couponRes = await validateCouponServer(
        input.couponCode,
        input.planSlug
      );
      if (!couponRes.valid) {
        return NextResponse.json(
          {
            ok: false,
            error: "Cupom inválido ou não elegível para este plano.",
            couponReason: couponRes.reason,
          },
          { status: 400 }
        );
      }
      originalAmountCents = couponRes.originalAmountCents;
      discountAmountCents = couponRes.discountAmountCents;
      finalAmountCents = couponRes.finalAmountCents;
      couponId = couponRes.couponId ?? null;
      appliedCouponCode = couponRes.code;
    }

    const admin = createAdminSupabase();
    const asaasReady = isAsaasConfigured();

    // Modo preview/sandbox local quando Supabase ou Asaas ainda não foram preenchidos no .env.local
    if (!admin || !asaasReady) {
      return NextResponse.json(
        {
          ok: true,
          mode: "preview",
          orderId: `PREVIEW-${Date.now().toString(36).toUpperCase()}`,
          planSlug: input.planSlug,
          planName: fallbackPlan?.name ?? input.planSlug,
          billingType: input.billingType,
          originalAmountCents,
          discountAmountCents,
          finalAmountCents,
          couponCode: appliedCouponCode,
        },
        { status: 200 }
      );
    }

    // 1. Carrega o plano real do Supabase (nunca confia no preço do cliente)
    const { data: planRow, error: planErr } = await admin
      .from("plans")
      .select("id, slug, name, price_cents")
      .eq("slug", input.planSlug)
      .eq("is_active", true)
      .single();

    if (planErr || !planRow) {
      return NextResponse.json(
        { ok: false, error: "Plano não encontrado ou indisponível." },
        { status: 404 }
      );
    }

    originalAmountCents = planRow.price_cents;
    if (appliedCouponCode) {
      const recheck = await validateCouponServer(
        appliedCouponCode,
        planRow.slug
      );
      if (recheck.valid) {
        discountAmountCents = recheck.discountAmountCents;
        finalAmountCents = recheck.finalAmountCents;
        couponId = recheck.couponId ?? null;
      }
    } else {
      finalAmountCents = originalAmountCents;
    }

    // 2. Localiza ou cria usuário no Supabase Auth + atualiza perfil e consentimento LGPD
    const clientIp =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";

    let userId: string;
    const { data: existingProfile } = await admin
      .from("profiles")
      .select("id, asaas_customer_id")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (existingProfile?.id) {
      userId = existingProfile.id;
    } else {
      const { data: createdUser, error: createErr } =
        await admin.auth.admin.createUser({
          email: normalizedEmail,
          email_confirm: true,
          user_metadata: { full_name: input.fullName },
        });

      if (createErr || !createdUser.user) {
        return NextResponse.json(
          {
            ok: false,
            error: "Não foi possível preparar sua conta de paciente.",
          },
          { status: 500 }
        );
      }
      userId = createdUser.user.id;
    }

    // 3. Cria ou recupera cliente no Asaas
    const asaasCustomerId =
      existingProfile?.asaas_customer_id ||
      (await findOrCreateAsaasCustomer({
        name: input.fullName,
        email: normalizedEmail,
        cpfCnpj: cpfDigits,
        mobilePhone: phoneDigits,
        externalReference: userId,
      }));

    const profileUpdate = {
      full_name: input.fullName,
      cpf: cpfDigits,
      birth_date: input.birthDate,
      whatsapp: phoneDigits,
      city_state: input.cityState,
      gender: input.gender,
      lgpd_consent_at: new Date().toISOString(),
      lgpd_consent_version: "v1.0",
      lgpd_consent_ip: clientIp,
      asaas_customer_id: asaasCustomerId,
    };

    // Segurança: o checkout é público. Só sobrescreve os dados pessoais de um
    // perfil que JÁ existia se quem está comprando estiver logado como esse
    // paciente; caso contrário, apenas preenche os campos ainda vazios, para
    // que ninguém altere CPF, nascimento ou WhatsApp de outra pessoa só por
    // saber o e-mail dela.
    let isSameLoggedUser = false;
    if (existingProfile?.id) {
      const sessionClient = await createServerSupabase();
      const sessionUser = sessionClient
        ? (await sessionClient.auth.getUser()).data.user
        : null;
      isSameLoggedUser = sessionUser?.id === existingProfile.id;
    }

    if (!existingProfile?.id || isSameLoggedUser) {
      await admin.from("profiles").update(profileUpdate).eq("id", userId);
    } else {
      const { data: currentProfile } = await admin
        .from("profiles")
        .select(
          "full_name, cpf, birth_date, whatsapp, city_state, gender, lgpd_consent_at, asaas_customer_id"
        )
        .eq("id", userId)
        .maybeSingle();
      const current = (currentProfile ?? {}) as Record<string, unknown>;
      const fillEmpty = Object.fromEntries(
        Object.entries(profileUpdate).filter(([key]) => {
          if (key === "lgpd_consent_version" || key === "lgpd_consent_ip") {
            return !current.lgpd_consent_at;
          }
          const value = current[key];
          return value === null || value === undefined || value === "";
        })
      );
      if (Object.keys(fillEmpty).length > 0) {
        await admin.from("profiles").update(fillEmpty).eq("id", userId);
      }
    }

    // 4. Registra pedido inicial em `public.orders`
    const { data: orderRow, error: orderErr } = await admin
      .from("orders")
      .insert({
        user_id: userId,
        plan_id: planRow.id,
        coupon_id: couponId,
        coupon_code_snapshot: appliedCouponCode,
        original_amount_cents: originalAmountCents,
        discount_amount_cents: discountAmountCents,
        final_amount_cents: finalAmountCents,
        payment_provider: "asaas",
        payment_method: input.billingType,
        payment_status: "pending",
        clinical_status: "awaiting_payment",
      })
      .select("id")
      .single();

    if (orderErr || !orderRow) {
      return NextResponse.json(
        { ok: false, error: "Erro ao registrar o pedido no banco." },
        { status: 500 }
      );
    }

    // 5. Cria cobrança na API v3 do Asaas
    const payment = await createAsaasPayment({
      customerId: asaasCustomerId,
      billingType: input.billingType,
      valueReais: finalAmountCents / 100,
      description: `Dra. Letícia Cabeça — ${planRow.name}${
        appliedCouponCode ? ` (Cupom ${appliedCouponCode})` : ""
      }`,
      externalReference: orderRow.id,
      dueDateIso: getDueDateIso(2),
    });

    await admin
      .from("orders")
      .update({
        asaas_payment_id: payment.id,
        asaas_invoice_url: payment.invoiceUrl,
      })
      .eq("id", orderRow.id);

    let pix: { encodedImage: string; payload: string; expirationDate: string } | null =
      null;
    if (input.billingType === "PIX") {
      pix = await getAsaasPixQrCode(payment.id).catch(() => null);
    }

    return NextResponse.json(
      {
        ok: true,
        mode: "live",
        orderId: orderRow.id,
        planSlug: planRow.slug,
        planName: planRow.name,
        billingType: input.billingType,
        originalAmountCents,
        discountAmountCents,
        finalAmountCents,
        couponCode: appliedCouponCode,
        asaasPaymentId: payment.id,
        invoiceUrl: payment.invoiceUrl,
        pix,
      },
      { status: 200 }
    );
  } catch (err) {
    // Não devolve a mensagem interna (Supabase/Asaas) ao visitante; registra só no servidor.
    console.error("[checkout] erro inesperado", err);
    return NextResponse.json(
      { ok: false, error: "Erro inesperado ao iniciar o checkout." },
      { status: 500 }
    );
  }
}
