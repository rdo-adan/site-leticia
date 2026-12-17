"use client";

import Image from "next/image";
import {
  Activity,
  BadgeCheck,
  Compass,
  CornerDownRight,
  Dumbbell,
  HeartHandshake,
  HeartPulse,
  Smartphone,
  Sparkles,
  TrendingDown,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { LCMonogram } from "@/components/brand/LCMonogram";
import {
  PillCta,
  SectionEyebrow,
  SplitWords,
} from "@/components/ui/EditorialElements";
import { FaqAccordion } from "@/components/ui/FaqAccordion";
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
} from "@/components/ui/MotionPrimitives";
import { PlansSection } from "@/components/ui/PlansSection";
import {
  GlobalAnnouncementBar,
  NewsShowcaseRollercoaster,
} from "@/components/sections/NewsShowcaseRollercoaster";
import { useLanguage } from "@/lib/i18n/context";
import { getDictionary } from "@/lib/i18n/translations";
import { type PlanRecord } from "@/lib/plans-data";
import { assetPath, buildWhatsAppUrl } from "@/lib/utils";

const OBJECTIVE_ICONS = [
  HeartHandshake,
  Sparkles,
  Activity,
  UtensilsCrossed,
];

// Mesma ordem de t.results: emagrecimento, hipertrofia, saúde da mulher, autonomia.
const RESULT_ICONS = [TrendingDown, Dumbbell, HeartPulse, Compass];

export function HomeContent({ plans }: { plans: PlanRecord[] }) {
  const { locale } = useLanguage();
  const t = getDictionary(locale).home;
  const whatsappUrl = buildWhatsAppUrl(t.whatsappMessage);
  const nutrilhaWhatsappUrl = buildWhatsAppUrl(t.nutrilhaWhatsappMessage);

  return (
    <>
      {/* Espaço sob a barra flutuante da home: o topo creme continua atrás do vidro. */}
      <div aria-hidden="true" className="fx-bar-spacer bg-cream-editorial" />
      <GlobalAnnouncementBar />

      {/* 1. HERO */}
      <section
        id="home"
        className="bg-cream-editorial relative overflow-hidden pb-24 pt-10 sm:pb-32 sm:pt-14 lg:pt-16"
      >
        <div className="fx-aurora" aria-hidden="true" />
        <div className="fx-hero-exit relative z-[1] mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <FadeIn immediate className="lg:col-span-7">
            <p className="fx-rise font-sans text-[11px] font-semibold tracking-[0.2em] text-wine-700 uppercase">
              {t.heroEyebrow}
            </p>

            <h1 className="mt-4 font-display text-[38px] font-medium leading-[1.08] tracking-tight text-wine-900 sm:text-5xl lg:text-[52px]">
              <SplitWords text={t.heroTitle} effect="rise" />
            </h1>

            <p className="fx-rise fx-delay-2 mt-6 max-w-xl text-sm leading-relaxed text-ink-700 sm:text-[15.5px]">
              {t.heroSubtitlePrefix}
              <strong className="font-semibold text-wine-900">
                {t.heroSubtitleBold}
              </strong>
              {t.heroSubtitleSuffix}
            </p>

            <div className="fx-rise fx-delay-3 mt-9 flex flex-wrap items-center gap-4">
              <PillCta href="#planos" variant="wine">
                {t.heroCta}
              </PillCta>
              <PillCta href={whatsappUrl} variant="outline" external>
                {t.finalCtaWhatsapp}
              </PillCta>
            </div>

            <ul className="fx-rise fx-delay-3 mt-8 grid max-w-xl grid-cols-1 gap-x-6 gap-y-2.5 border-t border-wine-900/10 pt-6 sm:grid-cols-2">
              {t.heroTrust.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2.5 font-sans text-[13px] font-medium text-ink-700"
                >
                  <BadgeCheck className="h-4 w-4 shrink-0 text-wine-700" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </FadeIn>

          <FadeIn immediate className="relative lg:col-span-5">
            <LCMonogram
              tone="wine"
              className="pointer-events-none absolute -right-8 -top-10 h-64 w-96 opacity-[0.07] sm:-right-10 sm:h-80 sm:w-[440px]"
              aria-hidden="true"
            />

            <div className="fx-tilt relative mx-auto max-w-md lg:ml-auto lg:mr-0">
              <div className="fx-hero-img relative aspect-[4/4.6] w-full overflow-hidden rounded-[32px] border-4 border-cream-50/90 bg-cream-50 shadow-[var(--shadow-portrait)]">
                <Image
                  src={assetPath("/images/studio/hero-leticia.webp")}
                  alt="Dra. Letícia Cabeça"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 460px"
                  className="object-cover object-[center_14%] transition-transform duration-700 hover:scale-[1.02]"
                />
              </div>

              <div className="fx-float fx-tremble-hover absolute -bottom-4 left-4 fx-glass rounded-2xl px-4 py-2.5 sm:-left-5">
                <p className="font-display text-lg font-semibold italic leading-none text-wine-900">
                  Dra. Letícia Cabeça
                </p>
                <p className="mt-1 font-sans text-[10px] font-medium tracking-[0.16em] text-ink-500 uppercase">
                  {t.heroBadgeSub}
                </p>
              </div>

              <div className="fx-float-delayed fx-nudge-periodic absolute -right-3 top-6 hidden fx-glass rounded-2xl px-3.5 py-2 sm:block">
                <p className="flex items-center gap-1.5 font-sans text-[10px] font-bold tracking-[0.14em] text-wine-900 uppercase">
                  <Sparkles className="h-3.5 w-3.5 text-wine-700" />
                  100% Online · CRN-7 20308
                </p>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* 2. OBJETIVOS */}
      <section className="relative z-10 -mt-12 px-4 sm:-mt-16 sm:px-6 lg:px-8">
        <FadeIn
          immediate
          className="fx-grow bg-wine-editorial mx-auto max-w-6xl rounded-[32px] px-6 py-14 text-cream-50 shadow-card sm:px-10 sm:py-16 lg:px-14"
        >
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-medium leading-tight text-cream-50 sm:text-4xl lg:text-[44px]">
              {t.objectivesTitle}
            </h2>
          </div>

          <StaggerContainer className="mt-10 grid gap-4 sm:mt-12 sm:grid-cols-2 lg:gap-5">
            {t.objectives.map((text, idx) => {
              const Icon = OBJECTIVE_ICONS[idx % OBJECTIVE_ICONS.length];
              return (
                <StaggerItem key={text}>
                  <div className="fx-glass-dark fx-spotlight fx-tilt flex h-full items-center gap-5 rounded-[22px] px-6 py-6 transition duration-300 hover:border-cream-200/35 hover:bg-white/[0.13]">
                    <span className="fx-tremble-hover flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-cream-200/25 bg-white/10 text-cream-100">
                      <Icon className="h-5 w-5" strokeWidth={1.6} />
                    </span>
                    <p className="text-sm leading-relaxed text-cream-100/90">
                      {text}
                    </p>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </FadeIn>
      </section>

      {/* 2B. PAINEL ROLLERCOASTER DE NOVIDADES & MATERIAIS (CUSTOMIZÁVEL NO /ADMIN) */}
      <NewsShowcaseRollercoaster />

      {/* 3. NOSSA ABORDAGEM */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-cream-50/40 to-white py-20 sm:py-28">
        <div className="fx-orb fx-orb--gold -left-24 top-16 h-80 w-80" aria-hidden="true" />
        <div className="fx-orb fx-orb--wine -right-24 bottom-12 h-72 w-72" aria-hidden="true" />
        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8">
          <FadeIn direction="left" className="lg:col-span-5">
            <div className="relative mx-auto max-w-sm lg:max-w-none">
              <div
                className="fx-parallax absolute -bottom-4 -left-4 right-6 top-8 rounded-[28px] bg-cream-200"
                aria-hidden="true"
              />
              <div className="fx-photo-settle relative aspect-[4/5] w-full overflow-hidden rounded-[26px] shadow-[var(--shadow-portrait)]">
                <Image
                  src={assetPath("/images/studio/sobre-leticia.webp")}
                  alt="Dra. Letícia Cabeça"
                  fill
                  sizes="(max-width: 1024px) 384px, 440px"
                  className="object-cover object-[center_14%] transition-transform duration-700 hover:scale-[1.03]"
                />
              </div>
            </div>
          </FadeIn>

          <FadeIn direction="right" delay={0.1} className="lg:col-span-7">
            <SectionEyebrow label={t.approachEyebrow} />
            <h2 className="mt-5 font-display text-4xl font-medium leading-[1.1] text-wine-900 sm:text-5xl">
              {t.approachTitle}
            </h2>

            <div className="mt-6 space-y-4 text-sm leading-relaxed text-ink-700 sm:text-[15px]">
              <p>{t.approachP1}</p>
              <p>
                {t.approachP2Prefix}
                <strong className="font-semibold text-wine-900">
                  {t.approachP2Bold}
                </strong>
                {t.approachP2Suffix}
              </p>
              <p>
                {t.approachP3Prefix}
                <strong className="font-semibold text-wine-900">
                  Start Nutri
                </strong>
                {t.approachP3Mid}
                <strong className="font-semibold text-wine-900">
                  LC30 &amp; LC60
                </strong>
                {t.approachP3Suffix}
              </p>
            </div>

            <div className="mt-8">
              <PillCta href="/quem-sou-eu" variant="wine">
                {t.approachCta}
              </PillCta>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* 4. RESULTADOS: lista editorial clara (sem cartões), linhas que se desenham */}
      <section className="bg-pearl pb-20 pt-4 sm:pb-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="max-w-2xl">
            <h2 className="font-display text-4xl font-medium leading-[1.1] text-wine-900 sm:text-5xl">
              {t.resultsTitle}
            </h2>
          </FadeIn>

          <StaggerContainer className="mt-12 grid gap-5 sm:grid-cols-2 lg:gap-6">
            {t.results.map((item) => (
              <StaggerItem key={item.title}>
                <div className="card-wine-sheen fx-sheen fx-spotlight fx-tilt flex h-full items-start gap-5 rounded-[24px] p-7 text-cream-50 shadow-soft sm:p-8">
                  <span className="fx-tremble-hover mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-cream-200/30 bg-white/10 text-cream-200">
                    <CornerDownRight className="h-4 w-4" strokeWidth={1.7} />
                  </span>
                  <div>
                    <h3 className="font-display text-2xl font-medium leading-snug text-cream-50 sm:text-[26px]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-cream-200/85">
                      {item.description}
                    </p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* 5. VANTAGENS */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-cream-50/50 to-white pt-4">
        <div className="fx-orb fx-orb--wine left-1/3 top-12 h-96 w-96" aria-hidden="true" />
        <div className="fx-orb fx-orb--gold right-8 top-40 h-80 w-80" aria-hidden="true" />
        <div className="relative z-10 mx-auto grid max-w-6xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <FadeIn className="lg:sticky lg:top-24 lg:col-span-4">
            <h2 className="font-display text-4xl font-medium leading-[1.08] text-wine-900 sm:text-[44px]">
              {t.advantagesTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-500">
              {t.advantagesSubtitle}
            </p>
            <div className="mt-8">
              <PillCta href="/inscricao" variant="wine">
                {t.advantagesCta}
              </PillCta>
            </div>
          </FadeIn>

          <StaggerContainer className="relative z-10 grid gap-5 sm:grid-cols-2 lg:col-span-8 lg:-mb-16">
            {t.advantages.map((adv) => (
              <StaggerItem key={adv.number}>
                <div className="fx-glass-card fx-spotlight fx-spotlight--light fx-tilt flex h-full flex-col rounded-[24px] p-7 sm:p-8">
                  <span className="fx-tremble-hover flex h-11 w-11 items-center justify-center rounded-full bg-wine-900 font-display text-xl font-medium text-cream-50 shadow-soft">
                    {adv.number}
                  </span>
                  <h3 className="mt-6 font-display text-2xl font-medium leading-snug text-wine-900 sm:text-[26px]">
                    {adv.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-700">
                    {adv.description}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>

        <div className="bg-wine-transition relative mt-12 overflow-hidden px-4 pb-16 pt-16 text-center text-cream-50 sm:px-6 lg:mt-0 lg:pt-28">
          <div className="fx-aurora fx-aurora--dark" aria-hidden="true" />
          <FadeIn className="relative mx-auto max-w-3xl">
            <p className="fx-ink font-display text-3xl font-medium italic leading-snug text-cream-50 sm:text-4xl">
              <SplitWords text={t.quoteText} effect="ink" />
            </p>
            <p className="mt-4 font-sans text-[11px] font-medium tracking-[0.22em] text-cream-300 uppercase">
              {t.quoteAuthor}
            </p>
          </FadeIn>
        </div>
      </section>

      {/* 6. PLANOS */}
      <PlansSection plans={plans} />

      {/* 7. SUA JORNADA */}
      <section className="border-t border-cream-200/70 bg-pearl py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8">
          <div className="lg:col-span-6">
            <FadeIn>
              <h2 className="font-display text-4xl font-medium leading-[1.1] text-wine-900 sm:text-5xl">
                {t.journeyTitle}
              </h2>
            </FadeIn>

            {/* Linha do tempo: o trilho se preenche com a rolagem e cada etapa acende ao chegar. */}
            <div className="fx-timeline mt-8">
              <span className="fx-timeline-fill" aria-hidden="true" />
              <StaggerContainer className="relative space-y-4">
                {t.journeySteps.map((step, index) => (
                  <StaggerItem key={step.title}>
                    <div className="flex items-start gap-4">
                      <span
                        aria-hidden="true"
                        className="fx-step-dot mt-4 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-wine-900/20 bg-pearl font-sans text-sm font-semibold leading-none"
                      >
                        {index + 1}
                      </span>
                      <div className="card-wine-sheen fx-sheen fx-spotlight fx-tilt min-w-0 flex-1 rounded-[22px] p-5 text-cream-50 shadow-soft sm:p-6">
                        <h3 className="font-display text-xl font-medium text-cream-50 sm:text-2xl">
                          {step.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-cream-200/85 sm:text-[13px]">
                          {step.description}
                        </p>
                      </div>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </div>
          </div>

          <FadeIn direction="right" delay={0.12} className="lg:col-span-6">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              <div
                className="fx-parallax absolute -bottom-5 -right-4 left-8 top-8 rounded-[30px] bg-cream-200"
                aria-hidden="true"
              />
              <div className="fx-photo-settle relative aspect-[4/5] w-full overflow-hidden rounded-[28px] shadow-[var(--shadow-portrait)]">
                <Image
                  src={assetPath("/images/studio/jornada-leticia.webp")}
                  alt="Dra. Letícia Cabeça, sua jornada nutricional"
                  fill
                  sizes="(max-width: 1024px) 440px, 500px"
                  className="object-cover object-[center_14%] transition-transform duration-700 hover:scale-[1.03]"
                />
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* 7.5 NUTRILHA — Ecossistema / Cofundadora (Em breve) */}
      <section className="bg-pearl pb-20 pt-2 sm:pb-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="bg-wine-editorial relative overflow-hidden rounded-[32px] p-7 text-cream-50 shadow-card sm:p-11 lg:p-14">
            <LCMonogram
              tone="cream"
              className="pointer-events-none absolute -bottom-6 -right-4 h-40 w-60 opacity-[0.09]"
              aria-hidden="true"
            />

            <div className="relative grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <div className="flex flex-wrap items-center gap-3">
                  <SectionEyebrow
                    label={t.nutrilhaEyebrow}
                    tone="light"
                  />
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-cream-200/25 bg-white/10 px-3.5 py-1 font-sans text-[10px] font-semibold tracking-[0.16em] text-cream-200 uppercase">
                    <Sparkles className="h-3 w-3" />
                    {t.nutrilhaBadge}
                  </span>
                </div>

                <h2 className="mt-5 font-display text-3xl font-medium leading-[1.1] text-cream-50 sm:text-4xl lg:text-[42px]">
                  {t.nutrilhaTitle}
                </h2>
                <p className="mt-2 font-display text-xl italic text-cream-200">
                  {t.nutrilhaSlogan}
                </p>
                <p className="mt-4 text-sm leading-relaxed text-cream-100/85 sm:text-[15px]">
                  {t.nutrilhaIntro}
                </p>

                <div className="mt-7">
                  <PillCta
                    href={nutrilhaWhatsappUrl}
                    variant="cream"
                    external
                  >
                    {t.nutrilhaCta}
                  </PillCta>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6 lg:grid-cols-1">
                <div className="fx-glass-dark fx-spotlight fx-tilt rounded-[24px] p-6">
                  <div className="flex items-center gap-3">
                    <span className="fx-tremble-hover flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-cream-200 text-wine-900">
                      <Smartphone className="h-5 w-5" strokeWidth={1.7} />
                    </span>
                    <h3 className="font-display text-2xl font-medium text-cream-50">
                      {t.nutrilhaForPatientsTitle}
                    </h3>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-cream-200/85 sm:text-[13.5px]">
                    {t.nutrilhaForPatientsBody}
                  </p>
                </div>

                <div className="fx-glass-dark fx-spotlight fx-tilt rounded-[24px] p-6">
                  <div className="flex items-center gap-3">
                    <span className="fx-tremble-hover flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-cream-200 text-wine-900">
                      <Users className="h-5 w-5" strokeWidth={1.7} />
                    </span>
                    <h3 className="font-display text-2xl font-medium text-cream-50">
                      {t.nutrilhaForNutrisTitle}
                    </h3>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-cream-200/85 sm:text-[13.5px]">
                    {t.nutrilhaForNutrisBody}
                  </p>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* 8. FAQ */}
      <section className="bg-cream-editorial py-20 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center">
            <h2 className="font-display text-4xl font-medium text-wine-900 sm:text-5xl">
              {t.faqTitle}
            </h2>
          </FadeIn>

          <FadeIn delay={0.08} className="mt-10">
            <FaqAccordion items={t.faqItems} />
          </FadeIn>
        </div>
      </section>

      {/* 9. CTA FINAL */}
      <section
        id="vamos-comecar"
        className="bg-cream-editorial scroll-mt-16 border-t border-wine-900/10 pb-16 pt-16 sm:pb-24 sm:pt-20"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <FadeIn direction="left" className="lg:col-span-7">
            <SectionEyebrow label={t.finalCtaEyebrow} />
            <h2 className="mt-5 font-display text-4xl font-medium leading-[1.08] text-wine-900 sm:text-5xl">
              {t.finalCtaTitle}
            </h2>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-ink-700 sm:text-[15px]">
              {t.finalCtaBody}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <PillCta href="/inscricao" variant="wine">
                {t.finalCtaEnroll}
              </PillCta>
              <PillCta href={whatsappUrl} variant="outline" external>
                {t.finalCtaWhatsapp}
              </PillCta>
            </div>
          </FadeIn>

          <FadeIn direction="zoom" delay={0.1} className="lg:col-span-5">
            <div className="fx-photo-settle relative mx-auto aspect-[4/4.6] w-full max-w-sm overflow-hidden rounded-[30px] border-4 border-cream-50 shadow-[var(--shadow-portrait)] lg:ml-auto lg:mr-0">
              <Image
                src={assetPath("/images/studio/cta-final-leticia.webp")}
                alt="Dra. Letícia Cabeça"
                fill
                sizes="(max-width: 1024px) 384px, 420px"
                className="object-cover object-[center_14%] transition-transform duration-700 hover:scale-[1.03]"
              />
            </div>
          </FadeIn>
        </div>
      </section>
    </>
  );
}
