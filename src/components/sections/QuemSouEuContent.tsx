"use client";

import Image from "next/image";
import {
  BookOpenCheck,
  Dumbbell,
  ExternalLink,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  Instagram,
  Leaf,
  Linkedin,
  Microscope,
  Scale,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { LCMonogram } from "@/components/brand/LCMonogram";
import {
  PillCta,
  SectionEyebrow,
} from "@/components/ui/EditorialElements";
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
} from "@/components/ui/MotionPrimitives";
import { useLanguage } from "@/lib/i18n/context";
import { getDictionary } from "@/lib/i18n/translations";
import { SITE_CONFIG } from "@/lib/site-config";
import { assetPath, buildWhatsAppUrl } from "@/lib/utils";

const CLINICAL_ICONS = [Scale, Dumbbell, HeartPulse, Stethoscope];
const SCIENCE_ICONS = [Leaf, FlaskConical, Microscope];

export function QuemSouEuContent() {
  const { locale } = useLanguage();
  const t = getDictionary(locale).about;
  const whatsappUrl = buildWhatsAppUrl(t.whatsappMessage);

  return (
    <>
      {/* HERO EDITORIAL */}
      <section className="bg-cream-editorial relative overflow-hidden py-14 sm:py-20">
        <LCMonogram
          tone="wine"
          className="pointer-events-none absolute -right-10 -top-10 h-72 w-96 opacity-[0.06]"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <FadeIn immediate className="lg:col-span-6">
            <div className="flex flex-wrap items-center gap-3">
              <SectionEyebrow label={t.eyebrow} />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/20 bg-white/85 px-3.5 py-1 font-sans text-[10px] font-semibold tracking-[0.14em] text-wine-900 uppercase">
                <Sparkles className="h-3 w-3" />
                {t.cofounderBadge}
              </span>
            </div>
            <h1 className="mt-5 font-display text-4xl font-medium leading-[1.06] text-wine-900 sm:text-5xl lg:text-[54px]">
              {SITE_CONFIG.brandName}
            </h1>
            <p className="mt-2 font-sans text-[11px] font-semibold tracking-[0.18em] text-wine-700 uppercase">
              {t.subtitle}
            </p>

            <p className="mt-6 text-sm leading-relaxed text-ink-700 sm:text-[15.5px]">
              {t.bioPrefix}
              <strong className="font-semibold text-wine-900">
                {t.bioBold1}
              </strong>
              {t.bioMid}
              <strong className="font-semibold text-wine-900">
                {t.bioBold2}
              </strong>
              {t.bioSuffix}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <PillCta href="/inscricao" variant="wine">
                {t.ctaStart}
              </PillCta>
              <PillCta href={SITE_CONFIG.lattesUrl} variant="outline" external>
                {t.ctaLattes}
              </PillCta>
            </div>

            {/* Links científicos e profissionais oficiais */}
            <div className="mt-7 border-t border-wine-900/10 pt-5">
              <p className="font-sans text-[10px] font-semibold tracking-[0.18em] text-ink-500 uppercase">
                {t.credentialsLabel}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={SITE_CONFIG.orcidUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/20 bg-white/85 px-3.5 py-1.5 font-sans text-[11px] font-semibold text-wine-900 transition-all hover:bg-wine-900 hover:text-cream-50"
                >
                  ORCID · {SITE_CONFIG.orcidId}
                  <ExternalLink className="h-3 w-3 opacity-75" />
                </a>
                <a
                  href={SITE_CONFIG.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/20 bg-white/85 px-3.5 py-1.5 font-sans text-[11px] font-semibold text-wine-900 transition-all hover:bg-wine-900 hover:text-cream-50"
                >
                  <Linkedin className="h-3.5 w-3.5" />
                  LinkedIn
                </a>
                <a
                  href={SITE_CONFIG.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/20 bg-white/85 px-3.5 py-1.5 font-sans text-[11px] font-semibold text-wine-900 transition-all hover:bg-wine-900 hover:text-cream-50"
                >
                  <Instagram className="h-3.5 w-3.5" />
                  {SITE_CONFIG.instagramHandle}
                </a>
              </div>
            </div>
          </FadeIn>

          <FadeIn immediate className="lg:col-span-6">
            <div className="relative mx-auto max-w-md overflow-hidden rounded-[30px] border-4 border-cream-50 shadow-[var(--shadow-portrait)] lg:ml-auto lg:mr-0">
              <div className="relative aspect-[4/4.8] w-full overflow-hidden">
                <Image
                  src={assetPath("/images/studio/quem-sou-eu-editorial.webp")}
                  alt="Dra. Letícia Cabeça"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 460px"
                  className="object-cover object-[center_14%] transition-transform duration-700 hover:scale-[1.03]"
                />
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* DIFERENCIAL CLÍNICO */}
      <section className="bg-white py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8">
          <FadeIn className="lg:col-span-5">
            <div className="relative mx-auto max-w-sm lg:max-w-none">
              <div
                className="absolute -bottom-4 -left-4 right-6 top-8 rounded-[28px] bg-cream-200"
                aria-hidden="true"
              />
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[26px] shadow-[var(--shadow-portrait)]">
                <Image
                  src={assetPath("/images/studio/autoridade-bege.webp")}
                  alt="Dra. Letícia Cabeça"
                  fill
                  sizes="(max-width: 1024px) 384px, 440px"
                  className="object-cover object-[center_12%] transition-transform duration-700 hover:scale-[1.03]"
                />
              </div>
            </div>
          </FadeIn>

          <FadeIn delay={0.1} className="lg:col-span-7">
            <SectionEyebrow label={t.diffEyebrow} />
            <h2 className="mt-5 font-display text-4xl font-medium leading-[1.1] text-wine-900 sm:text-5xl">
              {t.diffTitle}
            </h2>

            <div className="mt-6 space-y-4 text-sm leading-relaxed text-ink-700 sm:text-[15px]">
              <p>
                {t.diffP1Prefix}
                <strong className="font-semibold text-wine-900">
                  {t.diffP1Bold}
                </strong>
                {t.diffP1Suffix}
              </p>
              <p>
                {t.diffP2Prefix}
                <strong className="font-semibold text-wine-900">
                  {t.diffP2Bold}
                </strong>
                {t.diffP2Suffix}
              </p>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-cream-300/80 pt-7">
              <div>
                <p className="font-display text-3xl font-semibold text-wine-900">
                  CRN-7
                </p>
                <p className="mt-1 font-sans text-[10px] font-medium tracking-[0.14em] text-ink-500 uppercase">
                  {t.stat1Sub}
                </p>
              </div>
              <div>
                <p className="font-display text-3xl font-semibold text-wine-900">
                  UEM
                </p>
                <p className="mt-1 font-sans text-[10px] font-medium tracking-[0.14em] text-ink-500 uppercase">
                  {t.stat2Sub}
                </p>
              </div>
              <div>
                <p className="font-display text-3xl font-semibold text-wine-900">
                  100%
                </p>
                <p className="mt-1 font-sans text-[10px] font-medium tracking-[0.14em] text-ink-500 uppercase">
                  {t.stat3Sub}
                </p>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ÁREAS DE FOCO CLÍNICO */}
      <section className="bg-white pb-20 pt-4 sm:pb-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="mx-auto max-w-2xl text-center">
            <SectionEyebrow label={t.clinicalEyebrow} align="center" />
            <h2 className="mt-5 font-display text-4xl font-medium text-wine-900 sm:text-5xl">
              {t.clinicalTitle}
            </h2>
          </FadeIn>

          <StaggerContainer className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {t.clinicalAreas.map((area, idx) => {
              const Icon = CLINICAL_ICONS[idx % CLINICAL_ICONS.length];
              return (
                <StaggerItem key={area.title}>
                  <div className="flex h-full flex-col rounded-[24px] bg-cream-200/85 p-6 shadow-soft transition-all duration-300 hover:-translate-y-1">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-wine-900 font-display text-lg font-medium text-cream-50">
                        {area.number}
                      </span>
                      <Icon
                        className="h-5 w-5 text-wine-900/65"
                        strokeWidth={1.6}
                      />
                    </div>
                    <h3 className="mt-5 font-display text-2xl font-medium leading-snug text-wine-900">
                      {area.title}
                    </h3>
                    <p className="mt-2.5 text-xs leading-relaxed text-ink-700 sm:text-[13px]">
                      {area.description}
                    </p>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* PRODUÇÃO CIENTÍFICA */}
      <section className="bg-wine-editorial py-20 text-cream-50 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="mx-auto max-w-3xl text-center">
            <SectionEyebrow
              label={t.scienceEyebrow}
              align="center"
              tone="light"
            />
            <h2 className="mt-5 font-display text-4xl font-medium text-cream-50 sm:text-5xl">
              {t.scienceTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-cream-200/85 sm:text-[15px]">
              {t.scienceSubtitle}
            </p>
          </FadeIn>

          <StaggerContainer className="mt-12 grid gap-6 md:grid-cols-3">
            {t.sciencePillars.map((pillar, idx) => {
              const Icon = SCIENCE_ICONS[idx % SCIENCE_ICONS.length];
              return (
                <StaggerItem key={pillar.title}>
                  <div className="flex h-full flex-col rounded-[26px] border border-cream-200/15 bg-white/[0.06] p-7 backdrop-blur-xs transition-all duration-300 hover:-translate-y-1 hover:border-cream-200/30 hover:bg-white/[0.1]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream-200 text-wine-900">
                        <Icon className="h-5 w-5" strokeWidth={1.7} />
                      </span>
                      <span className="rounded-full border border-cream-200/25 px-3 py-1 font-sans text-[10px] font-semibold tracking-[0.14em] text-cream-200 uppercase">
                        {pillar.badge}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-2xl font-medium text-cream-50">
                      {pillar.title}
                    </h3>
                    <p className="mt-3 text-xs leading-relaxed text-cream-200/85 sm:text-[13.5px]">
                      {pillar.description}
                    </p>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* LINHA DO TEMPO */}
      <section className="bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center">
            <SectionEyebrow label={t.timelineEyebrow} align="center" />
            <h2 className="mt-5 font-display text-4xl font-medium text-wine-900 sm:text-5xl">
              {t.timelineTitle}
            </h2>
          </FadeIn>

          <StaggerContainer className="mt-12 space-y-4">
            {t.timeline.map((item) => (
              <StaggerItem key={item.title}>
                <div className="rounded-[24px] border border-cream-300/70 bg-cream-50/75 p-6 transition-all duration-300 hover:border-wine-900/25 hover:bg-cream-50 sm:p-7">
                  <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                    <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-wine-900 px-3.5 py-1 font-sans text-[10px] font-semibold tracking-[0.14em] text-cream-50 uppercase">
                      <BookOpenCheck className="h-3.5 w-3.5" />
                      {item.period}
                    </span>
                    <span className="font-sans text-xs font-medium text-ink-500">
                      {item.institution}
                    </span>
                  </div>
                  <h3 className="mt-3.5 font-display text-2xl font-medium text-wine-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-700">
                    {item.detail}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>

          <FadeIn
            delay={0.12}
            className="mt-10 flex flex-wrap items-center justify-center gap-3"
          >
            <a
              href={SITE_CONFIG.lattesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-wine-900/25 bg-white px-6 py-3 font-sans text-xs font-semibold tracking-[0.14em] text-wine-900 uppercase transition-all hover:-translate-y-0.5 hover:bg-wine-900 hover:text-cream-50"
            >
              <GraduationCap className="h-4 w-4" />
              {t.ctaLattesFull}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href={SITE_CONFIG.orcidUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-wine-900/25 bg-cream-50 px-6 py-3 font-sans text-xs font-semibold tracking-[0.14em] text-wine-900 uppercase transition-all hover:-translate-y-0.5 hover:bg-wine-900 hover:text-cream-50"
            >
              ORCID ({SITE_CONFIG.orcidId})
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </FadeIn>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="bg-cream-editorial py-16 sm:py-20">
        <FadeIn className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <SectionEyebrow label={t.nextEyebrow} align="center" />
          <h2 className="mt-5 font-display text-3xl font-medium text-wine-900 sm:text-4xl">
            {t.nextTitle}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ink-700">
            {t.nextBody}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3.5">
            <PillCta href="/#planos" variant="wine">
              {t.nextPlans}
            </PillCta>
            <PillCta href={whatsappUrl} variant="outline" external>
              {t.nextWhatsapp}
            </PillCta>
          </div>
        </FadeIn>
      </section>
    </>
  );
}
