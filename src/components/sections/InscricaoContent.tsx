"use client";

import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Tag } from "lucide-react";
import {
  PillCta,
  SectionEyebrow,
} from "@/components/ui/EditorialElements";
import { InscricaoPlanPicker } from "@/components/ui/InscricaoPlanPicker";
import { useLanguage } from "@/lib/i18n/context";
import { getDictionary } from "@/lib/i18n/translations";
import { type PlanRecord } from "@/lib/plans-data";
import { buildWhatsAppUrl } from "@/lib/utils";

export function InscricaoContent({ plans }: { plans: PlanRecord[] }) {
  const { locale } = useLanguage();
  const dict = getDictionary(locale);
  const t = dict.enroll;
  const whatsappUrl = buildWhatsAppUrl(t.whatsappMessage);

  const localizedPlans = plans.map((plan) => {
    const override = dict.plansSection.planOverrides[plan.slug];
    if (!override || locale === "pt-BR") return plan;
    return {
      ...plan,
      badge: override.badge,
      subtitle: override.subtitle,
    };
  });

  return (
    <section className="bg-cream-editorial py-12 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold tracking-[0.12em] text-wine-900 uppercase hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.backHome}
        </Link>

        <div className="mt-7 rounded-[30px] bg-white p-7 shadow-card sm:p-11">
          <SectionEyebrow label={t.eyebrow} />
          <h1 className="mt-4 font-display text-4xl font-medium text-wine-900 sm:text-5xl">
            {t.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-700">{t.body}</p>

          <Suspense
            fallback={
              <div className="mt-7 grid gap-3.5 sm:grid-cols-3">
                {localizedPlans.map((p) => (
                  <div
                    key={p.slug}
                    className="h-28 rounded-[22px] bg-cream-100"
                  />
                ))}
              </div>
            }
          >
            <InscricaoPlanPicker plans={localizedPlans} />
          </Suspense>

          <div className="mt-7 rounded-[22px] border border-wine-900/15 bg-cream-50 p-5 text-sm text-ink-700">
            <div className="flex items-start gap-3">
              <Tag className="mt-0.5 h-5 w-5 shrink-0 text-wine-900" />
              <div>
                <p className="font-semibold text-wine-900">{t.phaseTitle}</p>
                <p className="mt-1 leading-relaxed">{t.phaseBody}</p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-[22px] bg-cream-200/75 p-5 sm:flex-row sm:items-center">
            <p className="text-xs font-medium text-wine-900 sm:text-sm">
              {t.whatsappHelper}
            </p>
            <PillCta href={whatsappUrl} variant="wine" external>
              {t.whatsappCta}
            </PillCta>
          </div>

          <div className="mt-5 flex items-center gap-2 text-xs text-ink-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-wine-900" />
            <span>{t.lgpdNote}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
