"use client";

import { trackEvent } from "@/lib/tracking";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { SectionEyebrow } from "@/components/ui/EditorialElements";
import type { CouponValidationResult } from "@/lib/coupons-service";
import { formatCpf, formatPhoneBR, isValidCpf, stripDigits } from "@/lib/cpf";
import { useLanguage, type Locale } from "@/lib/i18n/context";
import { getDictionary } from "@/lib/i18n/translations";
import { type PlanRecord } from "@/lib/plans-data";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { buildWhatsAppUrl, cn, formatBRL } from "@/lib/utils";

export const DEMO_ORDER_STORAGE_KEY = "dra-leticia-demo-order";

interface CheckoutResult {
  mode: "live" | "preview";
  isSandbox?: boolean;
  orderId: string;
  planSlug: "start-nutri" | "lc30" | "lc60";
  planName: string;
  billingType: "PIX" | "CREDIT_CARD";
  originalAmountCents: number;
  discountAmountCents: number;
  finalAmountCents: number;
  couponCode: string | null;
  customerName: string;
  customerEmail: string;
  invoiceUrl?: string;
  pix?: {
    encodedImage: string;
    payload: string;
    expirationDate: string;
  } | null;
}

const COPY: Record<
  Locale,
  {
    step1Title: string;
    step2Title: string;
    step3Title: string;
    emailLabel: string;
    fullNameLabel: string;
    cpfLabel: string;
    cpfInvalid: string;
    birthDateLabel: string;
    whatsappLabel: string;
    cityStateLabel: string;
    cityStatePlaceholder: string;
    countryLabel: string;
    countryPlaceholder: string;
    sandboxPixNote: string;
    genderLabel: string;
    genders: { female: string; male: string; other: string };
    genderOtherPlaceholder: string;
    pixTitle: string;
    pixSub: string;
    cardTitle: string;
    cardSub: string;
    lgpdTitle: string;
    lgpdText: string;
    summaryTitle: string;
    couponLabel: string;
    couponPlaceholder: string;
    applyCoupon: string;
    removeCoupon: string;
    couponApplied: (code: string) => string;
    couponInvalid: string;
    couponPlanMismatch: string;
    couponUnavailable: string;
    subtotal: string;
    discount: string;
    total: string;
    submitBtn: string;
    submittingBtn: string;
    validationError: string;
    afterFormTitle: string;
    afterFormItems: string[];
    successBadgeLive: string;
    successBadgePreview: string;
    successTitle: string;
    successPreviewNote: string;
    copyPixBtn: string;
    copiedPixBtn: string;
    openInvoiceBtn: string;
    goPatientBtn: string;
    whatsappFinishBtn: string;
    newEnrollmentBtn: string;
  }
> = {
  "pt-BR": {
    step1Title: "1. Escolha o seu plano",
    step2Title: "2. Seus dados pessoais",
    step3Title: "3. Forma de pagamento (Asaas)",
    emailLabel: "E-mail *",
    fullNameLabel: "Nome completo *",
    cpfLabel: "CPF *",
    cpfInvalid: "CPF inválido — verifique os 11 dígitos.",
    birthDateLabel: "Data de nascimento *",
    whatsappLabel: "WhatsApp com DDD *",
    cityStateLabel: "Cidade / Estado *",
    cityStatePlaceholder: "Ex.: Belém - PA",
    countryLabel: "País *",
    countryPlaceholder: "Ex.: Brasil",
    sandboxPixNote:
      "Ambiente de teste (Asaas Sandbox): este QR Code é fictício e não é aceito por bancos reais. Para simular a aprovação, confirme o recebimento no painel do Asaas Sandbox.",
    genderLabel: "Gênero *",
    genders: { female: "Feminino", male: "Masculino", other: "Outro" },
    genderOtherPlaceholder: "Como prefere informar?",
    pixTitle: "Pix (Aprovação imediata)",
    pixSub: "QR Code + Copia e Cola gerado na hora pelo Asaas",
    cardTitle: "Cartão de Crédito",
    cardSub: "Link seguro de pagamento Asaas com cartão",
    lgpdTitle: "Li e aceito o tratamento dos meus dados (LGPD) *",
    lgpdText:
      "Autorizo o uso das minhas informações para a elaboração do meu plano alimentar. Os dados são sigilosos e não serão compartilhados.",
    summaryTitle: "Resumo da inscrição",
    couponLabel: "Tem cupom de desconto?",
    couponPlaceholder: "Digite seu cupom",
    applyCoupon: "Aplicar",
    removeCoupon: "Remover",
    couponApplied: (code) => `Cupom ${code} aplicado!`,
    couponInvalid: "Cupom não encontrado ou expirado.",
    couponPlanMismatch:
      "Este cupom não vale para o plano selecionado.",
    couponUnavailable: "Não foi possível conferir o cupom agora. Tente de novo em instantes.",
    subtotal: "Valor do plano",
    discount: "Desconto do cupom",
    total: "Total a pagar",
    submitBtn: "Finalizar inscrição e gerar pagamento",
    submittingBtn: "Gerando inscrição...",
    validationError:
      "Revise os campos obrigatórios (CPF válido, WhatsApp, data de nascimento e aceite LGPD).",
    afterFormTitle: "Após a confirmação do pagamento, você receberá:",
    afterFormItems: [
      "Acesso imediato ao Questionário de Saúde na Área do Paciente",
      "Agendamento da videochamada (LC30 e LC60)",
      "Acesso ao plano e substituições no aplicativo DietSystem",
    ],
    successBadgeLive: "Cobrança Asaas gerada",
    successBadgePreview: "Inscrição registrada · Modo Preview",
    successTitle: "Tudo pronto para concluir o seu pagamento!",
    successPreviewNote:
      "As chaves de produção do Asaas ainda estão em configuração neste preview. Seu pedido já foi simulado com o valor exato (e salvo na Área do Paciente para teste) — você também pode finalizar agora pelo WhatsApp Business.",
    copyPixBtn: "Copiar código Pix (Copia e Cola)",
    copiedPixBtn: "Código Pix copiado!",
    openInvoiceBtn: "Abrir fatura segura Asaas",
    goPatientBtn: "Acessar Área do Paciente",
    whatsappFinishBtn: "Enviar inscrição pelo WhatsApp Business",
    newEnrollmentBtn: "Fazer outra simulação / editar",
  },
  "en-US": {
    step1Title: "1. Select your plan",
    step2Title: "2. Personal details",
    step3Title: "3. Payment method (Asaas · BRL)",
    emailLabel: "Email *",
    fullNameLabel: "Full name *",
    cpfLabel: "Brazilian CPF *",
    cpfInvalid: "Invalid CPF — please verify the 11 digits.",
    birthDateLabel: "Date of birth *",
    whatsappLabel: "WhatsApp (with area/country code) *",
    cityStateLabel: "City / State *",
    cityStatePlaceholder: "e.g., São Paulo - SP / New York, NY",
    countryLabel: "Country *",
    countryPlaceholder: "e.g., Brazil / United States",
    sandboxPixNote:
      "Test environment (Asaas Sandbox): this QR Code is simulated and cannot be scanned by real banking apps. Confirm the payment inside the Asaas Sandbox dashboard.",
    genderLabel: "Gender *",
    genders: { female: "Female", male: "Male", other: "Other" },
    genderOtherPlaceholder: "Please specify",
    pixTitle: "Pix (Instant confirmation)",
    pixSub: "Instant QR Code generated via Asaas",
    cardTitle: "Credit Card",
    cardSub: "Secure Asaas card invoice link",
    lgpdTitle: "I accept the privacy & LGPD data terms *",
    lgpdText:
      "I authorize the use of my information to create my personalized nutrition plan. All data remain strictly confidential and will never be shared.",
    summaryTitle: "Order summary",
    couponLabel: "Have a promo code?",
    couponPlaceholder: "Enter your code",
    applyCoupon: "Apply",
    removeCoupon: "Remove",
    couponApplied: (code) => `Code ${code} applied!`,
    couponInvalid: "Promo code not found or expired.",
    couponPlanMismatch:
      "This promo code does not apply to the selected plan.",
    couponUnavailable: "We could not check this code right now. Please try again shortly.",
    subtotal: "Plan rate",
    discount: "Coupon discount",
    total: "Total due",
    submitBtn: "Complete registration & generate payment",
    submittingBtn: "Processing...",
    validationError:
      "Please check required fields (valid CPF, WhatsApp, birth date, and LGPD consent).",
    afterFormTitle: "Once payment is confirmed, you unlock:",
    afterFormItems: [
      "Immediate access to the Health Questionnaire in the Patient Portal",
      "Online video-call scheduling (LC30 & LC60)",
      "Access to your individualized plan in the DietSystem app",
    ],
    successBadgeLive: "Asaas invoice ready",
    successBadgePreview: "Registration created · Preview Mode",
    successTitle: "You are ready to complete payment!",
    successPreviewNote:
      "Live Asaas keys are not active in this preview environment yet. Your order has been saved to the Patient Portal demo so you can test the timeline — or finish right now on WhatsApp Business.",
    copyPixBtn: "Copy Pix code",
    copiedPixBtn: "Pix code copied!",
    openInvoiceBtn: "Open secure Asaas invoice",
    goPatientBtn: "Open Patient Portal",
    whatsappFinishBtn: "Send enrollment via WhatsApp Business",
    newEnrollmentBtn: "Start a new simulation",
  },
  "es-ES": {
    step1Title: "1. Elige tu plan",
    step2Title: "2. Datos personales",
    step3Title: "3. Forma de pago (Asaas · BRL)",
    emailLabel: "Correo electrónico *",
    fullNameLabel: "Nombre completo *",
    cpfLabel: "CPF brasileño *",
    cpfInvalid: "CPF no válido — revisa los 11 dígitos.",
    birthDateLabel: "Fecha de nacimiento *",
    whatsappLabel: "WhatsApp (con prefijo) *",
    cityStateLabel: "Ciudad / Estado o Provincia *",
    cityStatePlaceholder: "Ej.: Madrid / Belém - PA",
    countryLabel: "País *",
    countryPlaceholder: "Ej.: Brasil / España",
    sandboxPixNote:
      "Entorno de prueba (Asaas Sandbox): este código QR es simulado y los bancos reales no lo reconocen. Simula el pago desde el panel de Asaas Sandbox.",
    genderLabel: "Género *",
    genders: { female: "Femenino", male: "Masculino", other: "Otro" },
    genderOtherPlaceholder: "¿Cómo prefieres indicarlo?",
    pixTitle: "Pix (Confirmación inmediata)",
    pixSub: "Código QR instantáneo generado por Asaas",
    cardTitle: "Tarjeta de Crédito",
    cardSub: "Enlace seguro de pago con tarjeta en Asaas",
    lgpdTitle: "He leído y acepto el tratamiento de datos (LGPD) *",
    lgpdText:
      "Autorizo el uso de mis datos para la elaboración de mi plan nutricional. La información es estrictamente confidencial y no será compartida.",
    summaryTitle: "Resumen de inscripción",
    couponLabel: "¿Tienes cupón de descuento?",
    couponPlaceholder: "Escribe tu cupón",
    applyCoupon: "Aplicar",
    removeCoupon: "Quitar",
    couponApplied: (code) => `¡Cupón ${code} aplicado!`,
    couponInvalid: "Cupón no encontrado o caducado.",
    couponPlanMismatch:
      "Este cupón no se aplica al plan seleccionado.",
    couponUnavailable: "No pudimos comprobar el cupón ahora. Inténtalo de nuevo en unos instantes.",
    subtotal: "Tarifa del plan",
    discount: "Descuento cupón",
    total: "Total a pagar",
    submitBtn: "Finalizar inscripción y generar pago",
    submittingBtn: "Generando inscripción...",
    validationError:
      "Revisa los campos obligatorios (CPF válido, WhatsApp, fecha de nacimiento y consentimiento LGPD).",
    afterFormTitle: "Al confirmarse el pago recibirás:",
    afterFormItems: [
      "Acceso inmediato al Cuestionario de Salud en el Área de Paciente",
      "Reserva de videollamada (LC30 y LC60)",
      "Acceso al plan y equivalencias en la app DietSystem",
    ],
    successBadgeLive: "Cobro Asaas generado",
    successBadgePreview: "Inscripción registrada · Modo Preview",
    successTitle: "¡Todo listo para completar tu pago!",
    successPreviewNote:
      "Las claves de producción de Asaas aún no están activas en este entorno preview. Hemos guardado tu simulación en el Área de Paciente para pruebas, y también puedes finalizar por WhatsApp Business.",
    copyPixBtn: "Copiar código Pix",
    copiedPixBtn: "¡Código Pix copiado!",
    openInvoiceBtn: "Abrir factura segura Asaas",
    goPatientBtn: "Ir al Área de Paciente",
    whatsappFinishBtn: "Enviar inscripción por WhatsApp Business",
    newEnrollmentBtn: "Hacer otra simulación",
  },
};

function InscricaoFormInner({ plans }: { plans: PlanRecord[] }) {
  const searchParams = useSearchParams();
  const { locale } = useLanguage();
  const dict = getDictionary(locale);
  const t = dict.enroll;
  const ui = COPY[locale];

  const localizedPlans = plans.map((plan) => {
    const override = dict.plansSection.planOverrides[plan.slug];
    if (!override || locale === "pt-BR") return plan;
    return {
      ...plan,
      badge: override.badge,
      subtitle: override.subtitle,
      highlights: override.highlights,
    };
  });

  const urlPlan = searchParams.get("plano");
  const initialSlug: PlanRecord["slug"] =
    urlPlan === "start-nutri" || urlPlan === "lc30" || urlPlan === "lc60"
      ? urlPlan
      : (plans[0]?.slug ?? "start-nutri");

  const [selectedSlug, setSelectedSlug] =
    useState<PlanRecord["slug"]>(initialSlug);
  const [billingType, setBillingType] = useState<"PIX" | "CREDIT_CARD">("PIX");

  // Campos oficiais do Formulario.pdf
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [cpf, setCpf] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [cityState, setCityState] = useState("");
  const [country, setCountry] = useState("Brasil");
  const [genderChoice, setGenderChoice] = useState<"female" | "male" | "other">(
    "female"
  );
  const [genderOther, setGenderOther] = useState("");
  const [lgpdConsent, setLgpdConsent] = useState(false);

  // Cupom
  const [couponInput, setCouponInput] = useState("");
  const [couponResult, setCouponResult] =
    useState<CouponValidationResult | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Envio & Resultado
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);

  const selectedPlan =
    localizedPlans.find((p) => p.slug === selectedSlug) ?? localizedPlans[0];

  // Revalida automaticamente o cupom caso o usuário troque de plano
  useEffect(() => {
    if (!couponResult?.valid || !couponResult.code) return;
    let cancelled = false;
    const revalidate = async () => {
      const updated = await validateCoupon(
        couponResult.code,
        selectedSlug,
        selectedPlan.priceCents
      );
      if (cancelled) return;
      if (updated.valid) {
        setCouponResult(updated);
        setCouponError(null);
      } else {
        setCouponResult(null);
        setCouponError(
          couponMessage(updated.reason)
        );
      }
    };
    revalidate();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSlug]);

  function couponMessage(reason: CouponValidationResult["reason"]): string {
    if (reason === "plan_not_eligible") return ui.couponPlanMismatch;
    if (reason === "unavailable") return ui.couponUnavailable;
    return ui.couponInvalid;
  }

  async function validateCoupon(
    code: string,
    planSlug: string,
    priceCents: number
  ): Promise<CouponValidationResult> {
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, planSlug }),
      });
      if (res.ok) {
        return (await res.json()) as CouponValidationResult;
      }
    } catch {
      // Sem conexão com o servidor: cai no retorno abaixo.
    }
    // Só o servidor valida cupons: nenhum código fica no JavaScript do site.
    return {
      valid: false,
      code,
      originalAmountCents: priceCents,
      discountAmountCents: 0,
      finalAmountCents: priceCents,
      reason: "unavailable",
    };
  }

  const handleApplyCoupon = async () => {
    const trimmed = couponInput.trim().toUpperCase();
    if (!trimmed) {
      setCouponResult(null);
      setCouponError(null);
      return;
    }

    setCouponLoading(true);
    setCouponError(null);

    const res = await validateCoupon(
      trimmed,
      selectedSlug,
      selectedPlan.priceCents
    );

    setCouponLoading(false);

    if (!res.valid) {
      setCouponResult(null);
      setCouponError(
        couponMessage(res.reason)
      );
      return;
    }

    setCouponResult(res);
  };

  const handleRemoveCoupon = () => {
    setCouponInput("");
    setCouponResult(null);
    setCouponError(null);
  };

  const originalAmountCents = selectedPlan.priceCents;
  const discountAmountCents = couponResult?.valid
    ? couponResult.discountAmountCents
    : 0;
  const finalAmountCents = Math.max(
    0,
    originalAmountCents - discountAmountCents
  );

  const cpfDigits = stripDigits(cpf);
  const cpfTouchedInvalid = cpfDigits.length === 11 && !isValidCpf(cpf);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const resolvedGender =
      genderChoice === "other"
        ? genderOther.trim() || ui.genders.other
        : ui.genders[genderChoice];

    if (
      !email.trim() ||
      fullName.trim().length < 3 ||
      !isValidCpf(cpf) ||
      !birthDate ||
      stripDigits(whatsapp).length < 10 ||
      cityState.trim().length < 2 ||
      country.trim().length < 2 ||
      !lgpdConsent
    ) {
      setFormError(ui.validationError);
      return;
    }

    setSubmitting(true);

    const payload = {
      planSlug: selectedSlug,
      billingType,
      couponCode: couponResult?.valid ? couponResult.code : "",
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      cpf,
      birthDate,
      whatsapp,
      cityState: cityState.trim(),
      country: country.trim(),
      gender: resolvedGender,
      lgpdConsent: true as const,
    };

    trackEvent("begin_checkout", {
      plan: selectedSlug,
      value: Math.round(finalAmountCents) / 100,
    });

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.ok) {
          const checkoutRes: CheckoutResult = {
            mode: data.mode === "live" ? "live" : "preview",
            isSandbox: Boolean(data.isSandbox),
            orderId: data.orderId,
            planSlug: selectedSlug,
            planName: selectedPlan.name,
            billingType,
            originalAmountCents: data.originalAmountCents ?? originalAmountCents,
            discountAmountCents: data.discountAmountCents ?? discountAmountCents,
            finalAmountCents: data.finalAmountCents ?? finalAmountCents,
            couponCode: data.couponCode ?? null,
            customerName: payload.fullName,
            customerEmail: payload.email,
            invoiceUrl: data.invoiceUrl,
            pix: data.pix ?? null,
          };
          saveDemoOrder(checkoutRes);
          setResult(checkoutRes);
          setSubmitting(false);
          return;
        }
        setFormError(data?.error || ui.validationError);
        setSubmitting(false);
        return;
      }

      // 404 em ambiente estático (GitHub Pages, sem Supabase): fallback preview local.
      // No site real, nunca finge que a inscrição deu certo.
      if ((res.status === 404 || res.status === 405) && !isSupabaseConfigured()) {
        const previewRes: CheckoutResult = {
          mode: "preview",
          orderId: `PREVIEW-${Date.now().toString(36).toUpperCase()}`,
          planSlug: selectedSlug,
          planName: selectedPlan.name,
          billingType,
          originalAmountCents,
          discountAmountCents,
          finalAmountCents,
          couponCode: couponResult?.valid ? couponResult.code : null,
          customerName: payload.fullName,
          customerEmail: payload.email,
        };
        saveDemoOrder(previewRes);
        setResult(previewRes);
        setSubmitting(false);
        return;
      }

      const errData = await res.json().catch(() => null);
      setFormError(errData?.error || ui.validationError);
    } catch {
      if (isSupabaseConfigured()) {
        setFormError(
          "Não conseguimos falar com o servidor agora. Confira sua internet e tente de novo, ou finalize pelo WhatsApp."
        );
        return;
      }
      const previewRes: CheckoutResult = {
        mode: "preview",
        orderId: `PREVIEW-${Date.now().toString(36).toUpperCase()}`,
        planSlug: selectedSlug,
        planName: selectedPlan.name,
        billingType,
        originalAmountCents,
        discountAmountCents,
        finalAmountCents,
        couponCode: couponResult?.valid ? couponResult.code : null,
        customerName: payload.fullName,
        customerEmail: payload.email,
      };
      saveDemoOrder(previewRes);
      setResult(previewRes);
    } finally {
      setSubmitting(false);
    }
  };

  function saveDemoOrder(order: CheckoutResult) {
    // Só guarda o pedido no navegador na demonstração (evita deixar nome/e-mail
    // do paciente salvos em computador compartilhado).
    if (order.mode !== "preview") return;
    try {
      window.localStorage.setItem(
        DEMO_ORDER_STORAGE_KEY,
        JSON.stringify({
          ...order,
          createdAt: new Date().toISOString(),
        })
      );
    } catch {
      // noop
    }
  }

  const handleCopyPix = async (payload: string) => {
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 2500);
    } catch {
      // noop
    }
  };

  // =========================================================================
  // TELA DE CONFIRMAÇÃO / PIX QR CODE / LINK ASAAS
  // =========================================================================
  if (result) {
    const whatsappSummary = buildWhatsAppUrl(
      `Olá, Dra. Letícia! Acabei de preencher minha inscrição no site.\n` +
        `• Nome: ${result.customerName}\n` +
        `• E-mail: ${result.customerEmail}\n` +
        `• Plano: ${result.planName}\n` +
        (result.couponCode ? `• Cupom: ${result.couponCode}\n` : "") +
        `• Valor: ${formatBRL(result.finalAmountCents)} (${result.billingType})\n` +
        `• Código: ${result.orderId}`
    );

    return (
      <div className="mx-auto max-w-2xl rounded-[30px] bg-white p-7 shadow-card sm:p-11">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-1.5 font-sans text-[10px] font-semibold tracking-[0.14em] text-emerald-800 uppercase">
          <CheckCircle2 className="h-4 w-4" />
          {result.mode === "live"
            ? ui.successBadgeLive
            : ui.successBadgePreview}
        </div>

        <h2 className="mt-4 font-display text-4xl font-medium text-wine-900">
          {ui.successTitle}
        </h2>

        {/* Resumo do pedido gerado */}
        <div className="mt-6 rounded-[24px] bg-cream-50 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-wine-900/10 pb-4">
            <div>
              <p className="font-sans text-[10px] font-semibold tracking-[0.14em] text-ink-500 uppercase">
                {result.orderId}
              </p>
              <p className="mt-0.5 font-display text-2xl font-semibold text-wine-900">
                {result.planName}
              </p>
            </div>
            <div className="text-right">
              {result.discountAmountCents > 0 && (
                <p className="text-xs text-ink-500 line-through">
                  {formatBRL(result.originalAmountCents)}
                </p>
              )}
              <p className="font-display text-3xl font-semibold text-wine-900">
                {formatBRL(result.finalAmountCents)}
              </p>
              {result.couponCode && (
                <p className="font-sans text-[10px] font-semibold text-emerald-700 uppercase">
                  {ui.couponApplied(result.couponCode)}
                </p>
              )}
            </div>
          </div>

          {result.mode === "live" && result.pix ? (
            <div className="mt-5 flex flex-col items-center text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`data:image/png;base64,${result.pix.encodedImage}`}
                alt="QR Code Pix Asaas"
                width={208}
                height={208}
                className="h-52 w-52 rounded-2xl border border-cream-300 bg-white p-2 shadow-xs"
              />
              <button
                type="button"
                onClick={() => handleCopyPix(result.pix!.payload)}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-wine-900 px-6 py-3 font-sans text-xs font-semibold tracking-[0.12em] text-cream-50 uppercase transition-colors hover:bg-wine-800"
              >
                {copiedPix ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copiedPix ? ui.copiedPixBtn : ui.copyPixBtn}
              </button>
              {result.isSandbox && (
                <p className="mt-4 max-w-md rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-2.5 text-[11px] leading-relaxed text-amber-900">
                  {ui.sandboxPixNote}
                </p>
              )}
            </div>
          ) : result.mode === "preview" ? (
            <p className="mt-4 text-xs leading-relaxed text-ink-700">
              {ui.successPreviewNote}
            </p>
          ) : null}
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {result.invoiceUrl && (
            <a
              href={result.invoiceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-wine-900 px-6 py-3.5 font-sans text-xs font-semibold tracking-[0.12em] text-cream-50 uppercase shadow-soft transition-colors hover:bg-wine-800"
            >
              {ui.openInvoiceBtn}
              <ExternalLink className="h-4 w-4" />
            </a>
          )}

          <Link
            href="/paciente"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-wine-900 px-6 py-3.5 font-sans text-xs font-semibold tracking-[0.12em] text-cream-50 uppercase shadow-soft transition-colors hover:bg-wine-800"
          >
            {ui.goPatientBtn}
            <ArrowRight className="h-4 w-4" />
          </Link>

          <a
            href={whatsappSummary}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-wine-900/25 bg-cream-50 px-6 py-3.5 font-sans text-xs font-semibold tracking-[0.12em] text-wine-900 uppercase transition-colors hover:bg-cream-200"
          >
            <MessageCircle className="h-4 w-4" />
            {ui.whatsappFinishBtn}
          </a>
        </div>

        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => setResult(null)}
            className="font-sans text-xs font-medium text-ink-500 underline-offset-4 hover:text-wine-900 hover:underline"
          >
            {ui.newEnrollmentBtn}
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // FORMULÁRIO COMPLETO + RESUMO & CUPOM LATERAL
  // =========================================================================
  return (
    <form
      onSubmit={handleSubmit}
      className="mt-7 grid grid-cols-1 items-start gap-8 lg:grid-cols-12"
    >
      {/* Coluna principal (8 colunas): Plano + Dados Pessoais + Pagamento + LGPD */}
      <div className="space-y-8 rounded-[30px] bg-white p-6 shadow-card sm:p-10 lg:col-span-8">
        <div>
          <SectionEyebrow label={t.eyebrow} />
          <h1 className="mt-4 font-display text-4xl font-medium text-wine-900 sm:text-5xl">
            {t.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-700">{t.body}</p>
        </div>

        {/* ETAPA 1 — Seleção do Plano */}
        <div>
          <h2 className="font-display text-2xl font-medium text-wine-900">
            {ui.step1Title}
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {localizedPlans.map((p) => {
              const selected = selectedSlug === p.slug;
              return (
                <button
                  key={p.slug}
                  type="button"
                  onClick={() => setSelectedSlug(p.slug)}
                  className={cn(
                    "relative rounded-[22px] p-4.5 text-left transition duration-200",
                    selected
                      ? "card-wine-sheen text-cream-50 shadow-soft"
                      : "border border-cream-300 bg-cream-50 text-wine-900 hover:border-wine-900/40"
                  )}
                >
                  <p className="font-display text-2xl font-medium leading-none">
                    {p.name}
                  </p>
                  <p
                    className={cn(
                      "mt-1 font-sans text-[10px] font-semibold tracking-[0.12em] uppercase",
                      selected ? "text-cream-200" : "text-ink-500"
                    )}
                  >
                    {p.subtitle}
                  </p>
                  <p className="mt-3 font-display text-3xl font-semibold">
                    {formatBRL(p.priceCents)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* ETAPA 2 — Dados Pessoais (exatamente os campos do Formulario.pdf) */}
        <div className="border-t border-cream-200 pt-7">
          <h2 className="font-display text-2xl font-medium text-wine-900">
            {ui.step2Title}
          </h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="inscricao-fullName" className="block font-sans text-xs font-semibold text-wine-900">
                {ui.fullNameLabel}
              </label>
              <input
                id="inscricao-fullName"
                name="name" autoComplete="name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/40 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="inscricao-email" className="block font-sans text-xs font-semibold text-wine-900">
                {ui.emailLabel}
              </label>
              <input
                id="inscricao-email"
                name="email" autoComplete="email" spellCheck={false}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@email.com"
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/40 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="inscricao-cpf" className="block font-sans text-xs font-semibold text-wine-900">
                {ui.cpfLabel}
              </label>
              <input
                id="inscricao-cpf"
                name="cpf" autoComplete="off"
                type="text"
                inputMode="numeric"
                required
                value={cpf}
                onChange={(e) => setCpf(formatCpf(e.target.value))}
                placeholder="000.000.000-00"
                className={cn(
                  "mt-1.5 w-full rounded-2xl border bg-cream-50/40 px-4 py-3 text-sm text-ink-900 focus:bg-white focus:outline-none",
                  cpfTouchedInvalid
                    ? "border-red-400 focus:border-red-600"
                    : "border-cream-300 focus:border-wine-900"
                )}
              />
              {cpfTouchedInvalid && (
                <p className="mt-1 text-[11px] font-medium text-red-700">
                  {ui.cpfInvalid}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="inscricao-birthDate" className="block font-sans text-xs font-semibold text-wine-900">
                {ui.birthDateLabel}
              </label>
              <input
                id="inscricao-birthDate"
                name="bday" autoComplete="bday"
                type="date"
                required
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/40 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="inscricao-whatsapp" className="block font-sans text-xs font-semibold text-wine-900">
                {ui.whatsappLabel}
              </label>
              <input
                id="inscricao-whatsapp"
                name="tel" autoComplete="tel" inputMode="tel"
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(formatPhoneBR(e.target.value))}
                placeholder="(91) 99999-9999"
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/40 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="inscricao-cityState" className="block font-sans text-xs font-semibold text-wine-900">
                {ui.cityStateLabel}
              </label>
              <input
                id="inscricao-cityState"
                name="city" autoComplete="address-level2"
                type="text"
                required
                value={cityState}
                onChange={(e) => setCityState(e.target.value)}
                placeholder={ui.cityStatePlaceholder}
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/40 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="inscricao-country" className="block font-sans text-xs font-semibold text-wine-900">
                {ui.countryLabel}
              </label>
              <input
                id="inscricao-country"
                name="country" autoComplete="country-name"
                list="inscricao-country-list"
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder={ui.countryPlaceholder}
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/40 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
              <datalist id="inscricao-country-list">
                <option value="Brasil" />
                <option value="Portugal" />
                <option value="Estados Unidos" />
                <option value="Espanha" />
                <option value="Reino Unido" />
                <option value="Canadá" />
                <option value="Irlanda" />
                <option value="Alemanha" />
                <option value="França" />
                <option value="Itália" />
                <option value="Suíça" />
                <option value="Japão" />
                <option value="Austrália" />
                <option value="Argentina" />
                <option value="Uruguai" />
                <option value="Chile" />
              </datalist>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-sans text-xs font-semibold text-wine-900">
                {ui.genderLabel}
              </label>
              <div className="mt-2 flex flex-wrap gap-2.5">
                {(["female", "male", "other"] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setGenderChoice(key)}
                    className={cn(
                      "rounded-full border px-4 py-2 font-sans text-xs font-medium transition",
                      genderChoice === key
                        ? "border-wine-900 bg-wine-900 text-cream-50"
                        : "border-cream-300 bg-cream-50/60 text-ink-700 hover:border-wine-900/40"
                    )}
                  >
                    {ui.genders[key]}
                  </button>
                ))}
              </div>
              {genderChoice === "other" && (
                <input
                  type="text"
                  aria-label={ui.genderOtherPlaceholder}
                  value={genderOther}
                  onChange={(e) => setGenderOther(e.target.value)}
                  placeholder={ui.genderOtherPlaceholder}
                  className="mt-3 w-full rounded-2xl border border-cream-300 bg-cream-50/40 px-4 py-2.5 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
                />
              )}
            </div>
          </div>
        </div>

        {/* ETAPA 3 — Forma de Pagamento Asaas */}
        <div className="border-t border-cream-200 pt-7">
          <h2 className="font-display text-2xl font-medium text-wine-900">
            {ui.step3Title}
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setBillingType("PIX")}
              className={cn(
                "flex items-start gap-3.5 rounded-[22px] border p-4 text-left transition",
                billingType === "PIX"
                  ? "border-wine-900 bg-cream-50 ring-1 ring-wine-900"
                  : "border-cream-300 bg-white hover:border-wine-900/40"
              )}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-wine-900 text-cream-50">
                <QrCode className="h-5 w-5" />
              </span>
              <div>
                <p className="font-sans text-xs font-bold text-wine-900">
                  {ui.pixTitle}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-ink-500">
                  {ui.pixSub}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setBillingType("CREDIT_CARD")}
              className={cn(
                "flex items-start gap-3.5 rounded-[22px] border p-4 text-left transition",
                billingType === "CREDIT_CARD"
                  ? "border-wine-900 bg-cream-50 ring-1 ring-wine-900"
                  : "border-cream-300 bg-white hover:border-wine-900/40"
              )}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-wine-900 text-cream-50">
                <CreditCard className="h-5 w-5" />
              </span>
              <div>
                <p className="font-sans text-xs font-bold text-wine-900">
                  {ui.cardTitle}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-ink-500">
                  {ui.cardSub}
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Consentimento LGPD (texto exato do Formulario.pdf) */}
        <div className="rounded-[22px] border border-wine-900/15 bg-cream-50/80 p-5">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              required
              checked={lgpdConsent}
              onChange={(e) => setLgpdConsent(e.target.checked)}
              className="mt-1 h-4.5 w-4.5 shrink-0 rounded border-cream-400 accent-wine-900"
            />
            <div>
              <p className="font-sans text-xs font-bold text-wine-900">
                {ui.lgpdTitle}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-700">
                {ui.lgpdText}
              </p>
            </div>
          </label>
        </div>

        {formError && (
          <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
            {formError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-wine-900 px-7 py-4 font-sans text-xs font-bold tracking-[0.14em] text-cream-50 uppercase shadow-card transition hover:-translate-y-0.5 hover:bg-wine-800 disabled:opacity-60"
        >
          <ShieldCheck className="h-4.5 w-4.5" />
          {submitting ? ui.submittingBtn : ui.submitBtn}
        </button>
      </div>

      {/* Coluna lateral (4 colunas): Resumo + Cupom dinâmico */}
      <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
        <div className="rounded-[28px] bg-white p-6 shadow-card">
          <p className="font-sans text-[10px] font-semibold tracking-[0.18em] text-wine-700 uppercase">
            {ui.summaryTitle}
          </p>
          <h3 className="mt-1.5 font-display text-3xl font-semibold text-wine-900">
            {selectedPlan.name}
          </h3>
          <p className="text-xs text-ink-500">
            {selectedPlan.badge} · {selectedPlan.subtitle}
          </p>

          {/* Campo de Cupom de Desconto */}
          <div className="mt-5 border-t border-cream-200 pt-5">
            <label className="flex items-center gap-1.5 font-sans text-xs font-semibold text-wine-900">
              <Tag className="h-3.5 w-3.5" />
              {ui.couponLabel}
            </label>

            {couponResult?.valid ? (
              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-700" />
                  <span className="font-sans text-xs font-bold text-emerald-900">
                    {ui.couponApplied(couponResult.code)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  aria-label={ui.removeCoupon}
                  className="rounded-full p-1 text-emerald-800 hover:bg-emerald-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  name="coupon"
                  aria-label={ui.couponLabel}
                  autoComplete="off"
                  spellCheck={false}
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder={ui.couponPlaceholder}
                  className="min-w-0 flex-1 rounded-full border border-cream-300 bg-cream-50/60 px-4 py-2 font-sans text-xs font-semibold tracking-wider text-ink-900 uppercase focus:border-wine-900 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={couponLoading}
                  onClick={handleApplyCoupon}
                  className="shrink-0 rounded-full bg-wine-900 px-4 py-2 font-sans text-[11px] font-semibold tracking-[0.1em] text-cream-50 uppercase transition-colors hover:bg-wine-800 disabled:opacity-60"
                >
                  {ui.applyCoupon}
                </button>
              </div>
            )}

            {couponError && (
              <p className="mt-2 text-[11px] leading-snug text-red-700">
                {couponError}
              </p>
            )}
          </div>

          {/* Valores */}
          <div className="mt-5 space-y-2.5 border-t border-cream-200 pt-5 text-sm">
            <div className="flex items-center justify-between text-ink-700">
              <span>{ui.subtotal}</span>
              <span>{formatBRL(originalAmountCents)}</span>
            </div>
            {discountAmountCents > 0 && (
              <div className="flex items-center justify-between font-medium text-emerald-700">
                <span>
                  {ui.discount} ({couponResult?.code})
                </span>
                <span>− {formatBRL(discountAmountCents)}</span>
              </div>
            )}
            <div className="flex items-center justify-between border-t border-cream-200 pt-3">
              <span className="font-sans text-xs font-bold tracking-wider text-wine-900 uppercase">
                {ui.total}
              </span>
              <span className="font-display text-3xl font-semibold text-wine-900">
                {formatBRL(finalAmountCents)}
              </span>
            </div>
          </div>

          {/* O que acontece depois (fiel ao Formulario.pdf) */}
          <div className="mt-6 rounded-[20px] bg-cream-50 p-4">
            <p className="font-sans text-[10px] font-semibold tracking-[0.14em] text-wine-900 uppercase">
              {ui.afterFormTitle}
            </p>
            <ul className="mt-2.5 space-y-2 text-xs leading-snug text-ink-700">
              {ui.afterFormItems.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-wine-900" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
    </form>
  );
}

export function InscricaoContent({ plans }: { plans: PlanRecord[] }) {
  const { locale } = useLanguage();
  const t = getDictionary(locale).enroll;

  return (
    <section className="bg-cream-editorial py-12 sm:py-18">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold tracking-[0.12em] text-wine-900 uppercase hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.backHome}
        </Link>

        <Suspense
          fallback={
            <div className="mt-8 h-96 rounded-[30px] bg-white/80 p-8 shadow-card" />
          }
        >
          <InscricaoFormInner plans={plans} />
        </Suspense>
      </div>
    </section>
  );
}
