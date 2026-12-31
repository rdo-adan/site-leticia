import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createAsaasPayment,
  findOrCreateAsaasCustomer,
  getAsaasPixQrCode,
  isAsaasConfigured,
  isAsaasSandbox,
} from "@/lib/asaas";
import { isValidCpf, stripDigits } from "@/lib/cpf";
import { buildMaterialAccessUrl, buildMaterialReference } from "@/lib/material-access";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { type RichCustomMaterial } from "@/lib/studio-store";
import { createAdminSupabase } from "@/lib/supabase/admin";

const materialCheckoutSchema = z.object({
  materialId: z.string().min(1).max(120),
  materialTitle: z.string().trim().min(2).max(200),
  priceCents: z.number().int().min(500).max(500000),
  billingType: z.enum(["PIX", "CREDIT_CARD"]),
  fullName: z.string().trim().min(3).max(120),
  email: z.string().trim().email().max(160),
  cpf: z.string().refine(isValidCpf, "CPF inválido"),
  whatsapp: z.string().refine((v) => stripDigits(v).length >= 10, "WhatsApp inválido"),
  lgpdConsent: z.literal(true),
});

function getDueDateIso(daysFromNow = 2): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date.toISOString().slice(0, 10);
}

/**
 * Checkout avulso de Materiais Pagos criados pela Dra. Letícia (Pix / Cartão via Asaas).
 * Valida o preço no servidor (site_settings.custom_materials_studio) quando disponível.
 */
export async function POST(request: Request) {
  const rl = checkRateLimit("material-checkout", getClientIp(request), 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Muitas tentativas. Aguarde um minuto." },
      { status: 429 }
    );
  }

  try {
    const parsed = materialCheckoutSchema.safeParse(
      await request.json().catch(() => null)
    );
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Revise nome, e-mail, CPF válido e WhatsApp." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const admin = createAdminSupabase();
    const asaasReady = isAsaasConfigured();

    const purchaseCode = `MAT-${Date.now().toString(36).toUpperCase()}${randomBytes(3).toString("hex").toUpperCase()}`;

    // Confere preço oficial no servidor (se material existir em site_settings)
    let officialPriceCents = input.priceCents;
    let officialTitle = input.materialTitle;
    let officialMaterialId = input.materialId;

    if (admin) {
      const { data: settingsRow } = await admin
        .from("site_settings")
        .select("value")
        .eq("key", "custom_materials_studio")
        .maybeSingle();

      const items = (
        settingsRow?.value as { items?: RichCustomMaterial[] } | null
      )?.items;
      const found = items?.find(
        (m) => m.id === input.materialId || m.slug === input.materialId
      );
      // Sem material cadastrado no servidor não há preço oficial: nunca cobra o
      // valor enviado pelo navegador (permitiria pagar R$ 5 por qualquer item).
      if (!found || !found.isPublished) {
        return NextResponse.json(
          { ok: false, error: "Material não encontrado ou indisponível para venda." },
          { status: 404 }
        );
      }
      if (found.pricingMode !== "paid_store") {
        return NextResponse.json(
          { ok: false, error: "Este material não está configurado para venda avulsa." },
          { status: 400 }
        );
      }
      officialTitle = found.title;
      officialMaterialId = found.id;
      officialPriceCents =
        found.promoPriceCents && found.promoPriceCents > 0
          ? found.promoPriceCents
          : found.priceCents;

      // Registra lead da compra em `public.leads`
      await admin.from("leads").insert({
        full_name: input.fullName,
        email: input.email.toLowerCase(),
        whatsapp: stripDigits(input.whatsapp),
        source: "material",
        message: `Compra de material ${purchaseCode}: ${officialTitle} (${input.billingType} · R$ ${(officialPriceCents / 100).toFixed(2)})`,
        lgpd_consent: true,
      });
    }

    if (!admin && asaasReady) {
      // Cobrança real exige preço conferido no banco.
      return NextResponse.json(
        { ok: false, error: "Venda de materiais indisponível no momento." },
        { status: 503 }
      );
    }

    if (!asaasReady) {
      return NextResponse.json({
        ok: true,
        mode: "preview",
        purchaseCode,
        materialTitle: officialTitle,
        amountCents: officialPriceCents,
        billingType: input.billingType,
      });
    }

    const customerId = await findOrCreateAsaasCustomer({
      name: input.fullName,
      email: input.email.toLowerCase(),
      cpfCnpj: stripDigits(input.cpf),
      mobilePhone: stripDigits(input.whatsapp),
      externalReference: `mat:${input.materialId}:${input.email.toLowerCase()}`,
    });

    const payment = await createAsaasPayment({
      customerId,
      billingType: input.billingType,
      valueReais: officialPriceCents / 100,
      description: `Material Dra. Letícia Cabeça — ${officialTitle} (${purchaseCode})`,
      externalReference: buildMaterialReference(officialMaterialId),
      dueDateIso: getDueDateIso(2),
    });

    let pix: {
      encodedImage: string;
      payload: string;
      expirationDate: string;
    } | null = null;
    if (input.billingType === "PIX") {
      pix = await getAsaasPixQrCode(payment.id).catch(() => null);
    }

    return NextResponse.json({
      ok: true,
      mode: "live",
      isSandbox: isAsaasSandbox(),
      purchaseCode,
      asaasPaymentId: payment.id,
      materialTitle: officialTitle,
      amountCents: officialPriceCents,
      billingType: input.billingType,
      invoiceUrl: payment.invoiceUrl,
      accessUrl: buildMaterialAccessUrl(officialMaterialId, payment.id),
      pix,
    });
  } catch (err) {
    console.error("[materials-checkout] erro", err);
    return NextResponse.json(
      { ok: false, error: "Erro ao gerar cobrança do material." },
      { status: 500 }
    );
  }
}
