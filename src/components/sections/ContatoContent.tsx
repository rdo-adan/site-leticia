"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  GraduationCap,
  Mail,
  MessageCircle,
  Microscope,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Instagram, Linkedin } from "@/components/ui/BrandIcons";
import {
  PillCta,
  SectionEyebrow,
} from "@/components/ui/EditorialElements";
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
} from "@/components/ui/MotionPrimitives";
import { useLanguage, type Locale } from "@/lib/i18n/context";
import { getDictionary } from "@/lib/i18n/translations";
import { SITE_CONFIG } from "@/lib/site-config";
import { assetPath, buildWhatsAppUrl } from "@/lib/utils";

const FORM_COPY: Record<
  Locale,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    whatsappLabel: string;
    whatsappPlaceholder: string;
    topicLabel: string;
    topics: string[];
    messageLabel: string;
    messagePlaceholder: string;
    lgpdLabel: string;
    submitBtn: string;
    submittingBtn: string;
    errorInvalid: string;
    errorServer: string;
    successTitle: string;
    successBody: string;
    sendWhatsappBtn: string;
    sendAnotherBtn: string;
  }
> = {
  "pt-BR": {
    eyebrow: "Envie sua mensagem",
    title: "Formulário de contato",
    subtitle:
      "Conte brevemente seu objetivo ou dúvida — respondo por e-mail ou pelo WhatsApp Business.",
    nameLabel: "Nome completo *",
    namePlaceholder: "Como prefere ser chamada(o)?",
    emailLabel: "E-mail *",
    emailPlaceholder: "voce@email.com",
    whatsappLabel: "WhatsApp com DDD",
    whatsappPlaceholder: "(91) 99999-9999",
    topicLabel: "Assunto / Plano de interesse",
    topics: [
      "Dúvida geral sobre atendimento",
      "Start Nutri — Consultoria Assíncrona (R$ 100)",
      "LC30 — Acompanhamento Mensal (R$ 200)",
      "LC60 — Acompanhamento Bimestral (R$ 360)",
      "Dúvida sobre exames, sintomas ou objetivo clínico",
      "Atendimento Internacional / Outro fuso horário",
      "Cupom de desconto / Parceria corporativa",
      "Plataforma Nutrilha (Sou nutricionista / interesse)",
      "Palestras, convites acadêmicos ou imprensa",
    ],
    messageLabel: "Mensagem *",
    messagePlaceholder: "Escreva sua dúvida ou objetivo nutricional...",
    lgpdLabel:
      "Autorizo o uso destes dados para retorno do meu contato conforme a LGPD.",
    submitBtn: "Enviar mensagem",
    submittingBtn: "Enviando...",
    errorInvalid:
      "Preencha nome, e-mail válido, sua mensagem e aceite o consentimento LGPD.",
    errorServer:
      "Sua mensagem não foi enviada. Confira a conexão e tente de novo, ou fale pelo WhatsApp.",
    successTitle: "Mensagem registrada com sucesso!",
    successBody:
      "Obrigada pelo contato! Se quiser agilizar o atendimento agora mesmo, você também pode enviar esse resumo direto para o meu WhatsApp Business.",
    sendWhatsappBtn: "Enviar também pelo WhatsApp Business",
    sendAnotherBtn: "Enviar outra mensagem",
  },
  "en-US": {
    eyebrow: "Send a message",
    title: "Contact form",
    subtitle:
      "Briefly share your goal or question — I reply via email or WhatsApp Business.",
    nameLabel: "Full name *",
    namePlaceholder: "Your name",
    emailLabel: "Email *",
    emailPlaceholder: "you@email.com",
    whatsappLabel: "WhatsApp (with country code)",
    whatsappPlaceholder: "+1 / +55 ...",
    topicLabel: "Topic / Plan of interest",
    topics: [
      "General question about online care",
      "Start Nutri — Async Consulting (R$ 100)",
      "LC30 — Monthly Care (R$ 200)",
      "LC60 — Bimonthly Care (R$ 360)",
      "Questions about lab work or clinical goals",
      "International care / Time zone coordination",
      "Promo codes / Corporate partnerships",
      "Nutrilha Platform (I am a dietitian / early access)",
      "Speaking, academic invitations or press",
    ],
    messageLabel: "Message *",
    messagePlaceholder: "Share your question or nutrition goal...",
    lgpdLabel:
      "I consent to my details being used to reply to this inquiry under LGPD.",
    submitBtn: "Send message",
    submittingBtn: "Sending...",
    errorInvalid:
      "Please enter your name, a valid email, a message, and accept the privacy consent.",
    errorServer:
      "Your message wasn't sent. Check your connection and try again, or reach us on WhatsApp.",
    successTitle: "Message received!",
    successBody:
      "Thank you for reaching out! If you’d like a faster response right now, you can also send this summary directly to my WhatsApp Business.",
    sendWhatsappBtn: "Also send via WhatsApp Business",
    sendAnotherBtn: "Send another message",
  },
  "es-ES": {
    eyebrow: "Envía tu mensaje",
    title: "Formulario de contacto",
    subtitle:
      "Cuéntame brevemente tu objetivo o consulta — te responderé por correo o WhatsApp Business.",
    nameLabel: "Nombre completo *",
    namePlaceholder: "Tu nombre",
    emailLabel: "Correo electrónico *",
    emailPlaceholder: "tu@correo.com",
    whatsappLabel: "WhatsApp (con prefijo)",
    whatsappPlaceholder: "+34 / +55 ...",
    topicLabel: "Asunto / Plan de interés",
    topics: [
      "Consulta general sobre el servicio",
      "Start Nutri — Asesoría Asíncrona (R$ 100)",
      "LC30 — Seguimiento Mensual (R$ 200)",
      "LC60 — Seguimiento Bimestral (R$ 360)",
      "Dudas sobre analíticas u objetivo clínico",
      "Atención desde España / Otro huso horario",
      "Cupones de descuento / Acuerdos de empresa",
      "Plataforma Nutrilha (Soy nutricionista / novedades)",
      "Conferencias, docencia o prensa",
    ],
    messageLabel: "Mensaje *",
    messagePlaceholder: "Escribe tu consulta u objetivo nutricional...",
    lgpdLabel:
      "Autorizo el uso de estos datos para responder a mi consulta conforme a la LGPD.",
    submitBtn: "Enviar mensaje",
    submittingBtn: "Enviando...",
    errorInvalid:
      "Completa tu nombre, un correo válido, el mensaje y acepta el consentimiento de privacidad.",
    errorServer:
      "Tu mensaje no se envió. Revisa tu conexión e inténtalo de nuevo, o escríbenos por WhatsApp.",
    successTitle: "¡Mensaje registrado con éxito!",
    successBody:
      "¡Gracias por escribir! Si deseas agilizar la respuesta ahora mismo, también puedes enviar este resumen directo a mi WhatsApp Business.",
    sendWhatsappBtn: "Enviar también por WhatsApp Business",
    sendAnotherBtn: "Enviar otro mensaje",
  },
};

export function ContatoContent() {
  const { locale } = useLanguage();
  const t = getDictionary(locale).contact;
  const f = FORM_COPY[locale];
  const whatsappUrl = buildWhatsAppUrl(t.whatsappMessage);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [topicIdx, setTopicIdx] = useState(0);
  const [message, setMessage] = useState("");
  // LGPD: o consentimento precisa ser marcado pela pessoa (caixa pré-marcada não vale).
  const [lgpdConsent, setLgpdConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedTopic = f.topics[topicIdx] ?? f.topics[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lgpdConsent || message.trim().length < 5) {
      setErrorMsg(f.errorInvalid);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    // Supabase + zod só são baixados quando a pessoa envia o formulário.
    const { submitLead } = await import("@/lib/leads-service");
    const res = await submitLead({
      fullName,
      email,
      whatsapp,
      source: "contact",
      message: `[${selectedTopic}] ${message.trim()}`,
      lgpdConsent: true,
    });

    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error === "server_error" ? f.errorServer : f.errorInvalid);
      return;
    }

    setSubmitted(true);
  };

  const formattedWhatsappSummary = buildWhatsAppUrl(
    `Olá, Dra. Letícia! Sou ${fullName}. Assunto: ${selectedTopic}. Mensagem: ${message}`
  );

  const channels = [
    {
      icon: MessageCircle,
      label: t.whatsappLabel,
      value: SITE_CONFIG.whatsappDisplay,
      sub: t.whatsappSub,
      href: whatsappUrl,
      featured: true,
    },
    {
      icon: Mail,
      label: t.emailLabel,
      value: SITE_CONFIG.email,
      sub: t.emailSub,
      href: `mailto:${SITE_CONFIG.email}`,
      featured: false,
    },
    {
      icon: Instagram,
      label: t.instagramLabel,
      value: SITE_CONFIG.instagramHandle,
      sub: t.instagramSub,
      href: SITE_CONFIG.instagramUrl,
      featured: false,
    },
    {
      icon: Linkedin,
      label: t.linkedinLabel,
      value: "linkedin.com/in/leticia-cabeca",
      sub: t.linkedinSub,
      href: SITE_CONFIG.linkedinUrl,
      featured: false,
    },
    {
      icon: Microscope,
      label: t.orcidLabel,
      value: SITE_CONFIG.orcidId,
      sub: t.orcidSub,
      href: SITE_CONFIG.orcidUrl,
      featured: false,
    },
    {
      icon: GraduationCap,
      label: t.lattesLabel,
      value: "CNPq · 6167587016731433",
      sub: t.lattesSub,
      href: SITE_CONFIG.lattesUrl,
      featured: false,
    },
  ];

  return (
    <>
      <section className="bg-cream-editorial py-12 sm:py-18">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold tracking-[0.12em] text-wine-900 uppercase hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.backHome}
          </Link>

          <FadeIn
            immediate
            className="mt-8 grid items-center gap-10 rounded-[32px] bg-white p-7 shadow-card sm:p-12 lg:grid-cols-12"
          >
            <div className="lg:col-span-7">
              <SectionEyebrow label={t.eyebrow} />
              <h1 className="mt-5 font-display text-4xl font-medium text-wine-900 sm:text-5xl">
                {t.title}
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-700 sm:text-[15px]">
                {t.body}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <PillCta href={whatsappUrl} variant="wine" external>
                  {t.ctaWhatsapp}
                </PillCta>
                <PillCta href="/inscricao" variant="outline">
                  {t.ctaEnroll}
                </PillCta>
              </div>
            </div>

            <div className="mx-auto w-full max-w-xs lg:col-span-5 lg:max-w-none">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[26px] shadow-[var(--shadow-portrait)]">
                <Image
                  src={assetPath("/images/studio/contato-leticia.webp")}
                  alt="Dra. Letícia Cabeça"
                  fill
                  priority
                  sizes="(max-width: 1024px) 320px, 400px"
                  className="object-cover object-[center_14%] transition-transform duration-700 hover:scale-[1.03]"
                />
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Formulário real de contato (Supabase leads + resumo WhatsApp) */}
      <section className="bg-pearl pb-6 pt-16 sm:pt-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="rounded-[30px] border border-cream-300/80 bg-cream-50/75 p-7 shadow-soft sm:p-10">
            <SectionEyebrow label={f.eyebrow} />
            <h2 className="mt-4 font-display text-3xl font-medium text-wine-900 sm:text-4xl">
              {f.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-700">
              {f.subtitle}
            </p>

            {submitted ? (
              <div className="mt-7 rounded-[24px] border border-emerald-200 bg-white p-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
                <h3 className="mt-3 font-display text-3xl font-medium text-wine-900">
                  {f.successTitle}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-700">
                  {f.successBody}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <PillCta
                    href={formattedWhatsappSummary}
                    variant="wine"
                    external
                  >
                    {f.sendWhatsappBtn}
                  </PillCta>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setMessage("");
                    }}
                    className="rounded-full border border-wine-900/25 px-5 py-2.5 font-sans text-xs font-semibold tracking-[0.1em] text-wine-900 uppercase transition-colors hover:bg-cream-100"
                  >
                    {f.sendAnotherBtn}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-7 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contato-name" className="block font-sans text-xs font-semibold text-wine-900">
                      {f.nameLabel}
                    </label>
                    <input
                      id="contato-name"
                      name="name" autoComplete="name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={f.namePlaceholder}
                      className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-white px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="contato-email" className="block font-sans text-xs font-semibold text-wine-900">
                      {f.emailLabel}
                    </label>
                    <input
                      id="contato-email"
                      name="email" autoComplete="email" spellCheck={false}
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={f.emailPlaceholder}
                      className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-white px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contato-whatsapp" className="block font-sans text-xs font-semibold text-wine-900">
                      {f.whatsappLabel}
                    </label>
                    <input
                      id="contato-whatsapp"
                      name="tel" autoComplete="tel" inputMode="tel"
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder={f.whatsappPlaceholder}
                      className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-white px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="contato-topic" className="block font-sans text-xs font-semibold text-wine-900">
                      {f.topicLabel}
                    </label>
                    <select
                      id="contato-topic"
                      name="topic"
                      value={topicIdx}
                      onChange={(e) => setTopicIdx(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-white px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:outline-none"
                    >
                      {f.topics.map((topic, idx) => (
                        <option key={topic} value={idx}>
                          {topic}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="contato-message" className="block font-sans text-xs font-semibold text-wine-900">
                    {f.messageLabel}
                  </label>
                  <textarea
                    id="contato-message"
                    name="message"
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={f.messagePlaceholder}
                    className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-white px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:outline-none"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-700">
                  <input
                    type="checkbox"
                    checked={lgpdConsent}
                    onChange={(e) => setLgpdConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-cream-400 accent-wine-900"
                  />
                  <span>{f.lgpdLabel}</span>
                </label>

                {errorMsg && (
                  <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800">
                    {errorMsg}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-ink-500">
                    <ShieldCheck className="h-4 w-4 text-wine-900" />
                    LGPD
                  </span>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-7 py-3.5 font-sans text-xs font-semibold tracking-[0.14em] text-cream-50 uppercase shadow-soft transition hover:-translate-y-0.5 hover:bg-wine-800 disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {submitting ? f.submittingBtn : f.submitBtn}
                  </button>
                </div>
              </form>
            )}
          </FadeIn>
        </div>
      </section>

      {/* Grid de todos os canais oficiais */}
      <section className="bg-pearl py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center">
            <SectionEyebrow label={t.directChannelsEyebrow} align="center" />
            <h2 className="mt-5 font-display text-4xl font-medium text-wine-900 sm:text-5xl">
              {t.directChannelsTitle}
            </h2>
          </FadeIn>

          <StaggerContainer className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {channels.map((ch) => {
              const Icon = ch.icon;
              const isMail = ch.href.startsWith("mailto:");
              return (
                <StaggerItem key={ch.label}>
                  <a
                    href={ch.href}
                    target={isMail ? undefined : "_blank"}
                    rel={isMail ? undefined : "noopener noreferrer"}
                    className={
                      ch.featured
                        ? "card-wine-sheen group flex h-full flex-col justify-between rounded-[24px] p-6 text-cream-50 shadow-card transition duration-300 hover:-translate-y-1"
                        : "group flex h-full flex-col justify-between rounded-[24px] border border-cream-300/70 bg-cream-50/75 p-6 text-wine-900 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-wine-900/30 hover:bg-cream-50"
                    }
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={
                          ch.featured
                            ? "flex h-11 w-11 items-center justify-center rounded-2xl bg-cream-200 text-wine-900"
                            : "flex h-11 w-11 items-center justify-center rounded-2xl bg-wine-900 text-cream-50"
                        }
                      >
                        <Icon className="h-5 w-5" strokeWidth={1.7} />
                      </span>
                      <ArrowUpRight
                        className={
                          ch.featured
                            ? "h-5 w-5 text-cream-200/80 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                            : "h-5 w-5 text-wine-900/50 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-wine-900"
                        }
                      />
                    </div>

                    <div className="mt-5">
                      <p
                        className={
                          ch.featured
                            ? "font-sans text-[10px] font-semibold tracking-[0.16em] text-cream-300 uppercase"
                            : "font-sans text-[10px] font-semibold tracking-[0.16em] text-wine-700 uppercase"
                        }
                      >
                        {ch.label}
                      </p>
                      <p
                        className={
                          ch.featured
                            ? "mt-1 break-all font-display text-2xl font-medium text-cream-50"
                            : "mt-1 break-all font-display text-2xl font-medium text-wine-900"
                        }
                      >
                        {ch.value}
                      </p>
                      <p
                        className={
                          ch.featured
                            ? "mt-1.5 text-xs text-cream-200/80"
                            : "mt-1.5 text-xs text-ink-500"
                        }
                      >
                        {ch.sub}
                      </p>
                    </div>
                  </a>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>
    </>
  );
}
