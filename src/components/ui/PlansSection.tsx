"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Sparkles } from "lucide-react";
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
import { type PlanRecord } from "@/lib/plans-data";
import { assetPath, cn, formatBRL } from "@/lib/utils";

const PLAN_IMAGES: Record<string, { src: string; alt: string }> = {
  "start-nutri": {
    src: "/images/studio/start-nutri.webp",
    alt: "Dra. Letícia Cabeça — Start Nutri",
  },
  lc30: {
    src: "/images/studio/lc30-plano.webp",
    alt: "Dra. Letícia Cabeça — LC30",
  },
  lc60: {
    src: "/images/studio/lc60-acompanhamento.webp",
    alt: "Dra. Letícia Cabeça — LC60",
  },
};

export function PlansSection({ plans }: { plans: PlanRecord[] }) {
  const { locale } = useLanguage();
  const t = getDictionary(locale).plansSection;

  const localizedPlans = plans.map((plan) => {
    const override = t.planOverrides[plan.slug];
    if (!override || locale === "pt-BR") return plan;
    return {
      ...plan,
      badge: override.badge,
      subtitle: override.subtitle,
      shortDescription: override.shortDescription,
      deliverySlaText: override.deliverySlaText,
      highlights: override.highlights,
      audiencePoints: override.audiencePoints,
      includedItems: override.includedItems,
    };
  });

  const [selectedSlug, setSelectedSlug] = useState<PlanRecord["slug"]>(
    plans[0]?.slug ?? "start-nutri"
  );

  const activePlan =
    localizedPlans.find((p) => p.slug === selectedSlug) ?? localizedPlans[0];

  return (
    <section
      id="planos"
      className="relative scroll-mt-16 overflow-hidden bg-gradient-to-b from-white via-cream-50/70 to-white py-20 sm:py-28"
    >
      <div className="fx-orb fx-orb--gold -left-20 top-24 h-96 w-96" aria-hidden="true" />
      <div className="fx-orb fx-orb--wine -right-24 bottom-24 h-96 w-96" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <SectionEyebrow label={t.eyebrow} align="center" />
          <h2 className="mt-5 font-display text-4xl font-medium leading-[1.1] text-wine-900 sm:text-5xl">
            {t.title}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-ink-500 sm:text-[15px]">
            {t.subtitle}
          </p>
        </FadeIn>

        {/* Grid 3 colunas comparativo */}
        <StaggerContainer className="mt-14 grid items-stretch gap-6 lg:grid-cols-3 lg:gap-7">
          {localizedPlans.map((plan) => {
            const isFeatured = plan.slug === "lc60";
            const img = PLAN_IMAGES[plan.slug] ?? PLAN_IMAGES["start-nutri"];

            return (
              <StaggerItem key={plan.slug} className="flex">
                <article
                  id={plan.slug}
                  className={cn(
                    "fx-spotlight fx-tilt scroll-mt-24 flex w-full flex-col overflow-hidden rounded-[26px] transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-2 hover:shadow-card",
                    isFeatured
                      ? "card-wine-sheen fx-sheen text-cream-50 shadow-card"
                      : "fx-glass-card fx-spotlight--light text-ink-900"
                  )}
                >
                  <div className="relative aspect-[4/3.6] w-full overflow-hidden">
                    <Image
                      src={assetPath(img.src)}
                      alt={img.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 360px"
                      className="object-cover object-[center_14%] transition-transform duration-700 hover:scale-[1.03]"
                    />
                    {isFeatured && (
                      <span className="fx-nudge-periodic absolute right-4 top-4 inline-flex items-center gap-1.5 fx-glass rounded-full px-3.5 py-1 font-sans text-[10px] font-semibold tracking-[0.14em] text-wine-900 uppercase">
                        <Sparkles className="h-3 w-3" />
                        {t.mostCompleteBadge}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-6 sm:p-7">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p
                          className={cn(
                            "font-sans text-[10px] font-semibold tracking-[0.18em] uppercase",
                            isFeatured ? "text-cream-300" : "text-wine-700"
                          )}
                        >
                          {plan.subtitle}
                        </p>
                        <h3
                          className={cn(
                            "mt-1 font-display text-3xl font-semibold leading-none",
                            isFeatured ? "text-cream-50" : "text-wine-900"
                          )}
                        >
                          {plan.name}
                        </h3>
                        <p
                          className={cn(
                            "mt-1 text-xs font-medium",
                            isFeatured ? "text-cream-200/85" : "text-ink-500"
                          )}
                        >
                          {plan.badge}
                        </p>
                      </div>

                      <div className="text-right">
                        <p
                          className={cn(
                            "font-display text-3xl font-semibold leading-none",
                            isFeatured ? "text-cream-50" : "text-wine-900"
                          )}
                        >
                          {formatBRL(plan.priceCents)}
                        </p>
                        <p
                          className={cn(
                            "mt-1 text-[10px]",
                            isFeatured ? "text-cream-200/75" : "text-ink-500"
                          )}
                        >
                          {t.paymentHint}
                        </p>
                      </div>
                    </div>

                    <div
                      className={cn(
                        "my-5 h-px w-full",
                        isFeatured ? "bg-cream-200/15" : "bg-wine-900/10"
                      )}
                    />

                    <ul className="flex-1 space-y-3">
                      {plan.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-[13px] leading-relaxed"
                        >
                          <span
                            className={cn(
                              "mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full",
                              isFeatured
                                ? "bg-cream-200/20 text-cream-100"
                                : "bg-wine-900/10 text-wine-900"
                            )}
                          >
                            <Check className="h-3 w-3" />
                          </span>
                          <span
                            className={
                              isFeatured ? "text-cream-100/90" : "text-ink-700"
                            }
                          >
                            {item}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-7 flex flex-col gap-2.5">
                      <PillCta
                        href={`/inscricao?plano=${plan.slug}`}
                        variant={isFeatured ? "cream" : "wine"}
                        className="w-full"
                      >
                        {t.contractPrefix} {plan.name}
                      </PillCta>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSlug(plan.slug);
                          document
                            .getElementById("para-quem-e")
                            ?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className={cn(
                          "py-1.5 font-sans text-[11px] font-medium tracking-[0.1em] uppercase transition-colors",
                          isFeatured
                            ? "text-cream-200/80 hover:text-white"
                            : "text-ink-500 hover:text-wine-900"
                        )}
                      >
                        {t.seeForWhom(plan.name)}
                      </button>
                    </div>
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerContainer>

        {/* Bloco interativo "Para quem é cada plano?" */}
        {activePlan && (
          <FadeIn
            delay={0.1}
            className="mt-16 scroll-mt-24 rounded-[30px] bg-cream-200/80 p-6 sm:p-10"
          >
            <div
              id="para-quem-e"
              className="flex flex-col items-center justify-between gap-6 border-b border-wine-900/10 pb-7 md:flex-row"
            >
              <div>
                <SectionEyebrow label={t.detailsEyebrow} />
                <h3 className="mt-3 font-display text-3xl font-medium text-wine-900 sm:text-4xl">
                  {t.forWhomTitle(activePlan.name)}
                </h3>
              </div>

              <div
                role="tablist"
                aria-label={t.detailsEyebrow}
                className="inline-flex flex-wrap justify-center gap-2 rounded-full bg-cream-50/90 p-1.5 shadow-xs"
              >
                {localizedPlans.map((p) => {
                  const isActive = p.slug === activePlan.slug;
                  return (
                    <button
                      key={p.slug}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedSlug(p.slug)}
                      className={cn(
                        "rounded-full px-5 py-2 font-sans text-xs font-semibold tracking-[0.12em] uppercase transition",
                        isActive
                          ? "bg-wine-900 text-cream-50 shadow-xs"
                          : "text-ink-700 hover:text-wine-900"
                      )}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
            </div>

              <div
                key={`${activePlan.slug}-${locale}`}
                className="fx-fade-up mt-8 grid gap-8 lg:grid-cols-12"
              >
                <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
                  {activePlan.audiencePoints.map((point, index) => (
                    <div
                      key={point.title}
                      className="rounded-[22px] bg-white/85 p-5 shadow-xs"
                    >
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-wine-900 font-display text-base font-semibold text-cream-50">
                        {index + 1}
                      </span>
                      <h4 className="mt-3 font-display text-2xl font-semibold text-wine-900">
                        {point.title}
                      </h4>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-ink-700">
                        {point.description}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="card-wine-sheen flex flex-col justify-between rounded-[24px] p-6 text-cream-50 lg:col-span-4">
                  <div>
                    <p className="font-sans text-[10px] font-semibold tracking-[0.18em] text-cream-300 uppercase">
                      {t.includedLabel}
                    </p>
                    <p className="mt-1.5 font-display text-2xl font-semibold text-cream-50">
                      {activePlan.name} · {formatBRL(activePlan.priceCents)}
                    </p>
                    <ul className="mt-5 space-y-3 text-xs leading-relaxed text-cream-100/90">
                      {activePlan.includedItems.map((inc) => (
                        <li key={inc} className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-cream-200" />
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7">
                    <PillCta
                      href={`/inscricao?plano=${activePlan.slug}`}
                      variant="cream"
                      className="w-full"
                    >
                      {t.wantPlan(activePlan.name)}
                    </PillCta>
                  </div>
                </div>
              </div>
          </FadeIn>
        )}
      </div>
    </section>
  );
}
