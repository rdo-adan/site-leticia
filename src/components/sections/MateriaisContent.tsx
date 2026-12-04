"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BookOpen, Lock } from "lucide-react";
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
import { assetPath } from "@/lib/utils";

export function MateriaisContent() {
  const { locale } = useLanguage();
  const t = getDictionary(locale).materials;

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
            className="mt-8 grid items-center gap-10 lg:grid-cols-12 lg:gap-12"
          >
            <div className="lg:col-span-6">
              <SectionEyebrow label={t.eyebrow} />
              <h1 className="mt-5 font-display text-4xl font-medium leading-[1.08] text-wine-900 sm:text-5xl">
                {t.title}
              </h1>
              <p className="mt-5 text-sm leading-relaxed text-ink-700 sm:text-[15px]">
                {t.body}
              </p>
              <div className="mt-8">
                <PillCta href="/#planos" variant="wine">
                  {t.ctaPlans}
                </PillCta>
              </div>
            </div>

            <div className="mx-auto w-full max-w-md lg:col-span-6 lg:ml-auto lg:mr-0">
              <div className="relative overflow-hidden rounded-[28px] border-4 border-cream-50 shadow-[var(--shadow-portrait)]">
                <div className="relative aspect-[4/4.8] w-full overflow-hidden">
                  <Image
                    src={assetPath("/images/studio/materiais-tablet.webp")}
                    alt="Dra. Letícia Cabeça"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 460px"
                    className="object-cover object-[center_12%] transition-transform duration-700 hover:scale-[1.03]"
                  />
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      <section className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <StaggerContainer className="grid gap-6 md:grid-cols-2">
            <StaggerItem>
              <div className="flex h-full flex-col rounded-[26px] bg-cream-200/80 p-8 shadow-soft transition-all duration-300 hover:-translate-y-1">
                <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-1.5 font-sans text-[10px] font-semibold tracking-[0.14em] text-wine-900 uppercase">
                  <BookOpen className="h-3.5 w-3.5" />
                  {t.freeBadge}
                </div>
                <h2 className="mt-5 font-display text-3xl font-medium text-wine-900">
                  {t.freeTitle}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-700">
                  {t.freeBody}
                </p>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="card-wine-sheen flex h-full flex-col rounded-[26px] p-8 text-cream-50 shadow-card transition-all duration-300 hover:-translate-y-1">
                <div className="inline-flex w-fit items-center gap-2 rounded-full border border-cream-200/25 bg-white/10 px-4 py-1.5 font-sans text-[10px] font-semibold tracking-[0.14em] text-cream-100 uppercase">
                  <Lock className="h-3.5 w-3.5" />
                  {t.exclusiveBadge}
                </div>
                <h2 className="mt-5 font-display text-3xl font-medium text-cream-50">
                  {t.exclusiveTitle}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-cream-200/85">
                  {t.exclusiveBodyPrefix}
                  <Link
                    href="/paciente"
                    className="font-semibold text-white underline underline-offset-4"
                  >
                    {t.exclusiveLinkLabel}
                  </Link>
                  {t.exclusiveBodySuffix}
                </p>
              </div>
            </StaggerItem>
          </StaggerContainer>
        </div>
      </section>
    </>
  );
}
