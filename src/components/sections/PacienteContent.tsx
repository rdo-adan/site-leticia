"use client";

import Link from "next/link";
import { ArrowLeft, Calendar, ClipboardCheck, FileDown } from "lucide-react";
import { SectionEyebrow } from "@/components/ui/EditorialElements";
import { useLanguage } from "@/lib/i18n/context";
import { getDictionary } from "@/lib/i18n/translations";

const ICONS = [ClipboardCheck, Calendar, FileDown];

export function PacienteContent() {
  const { locale } = useLanguage();
  const t = getDictionary(locale).patient;

  return (
    <section className="bg-cream-editorial py-12 sm:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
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

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {t.cards.map((card, idx) => {
              const Icon = ICONS[idx % ICONS.length];
              return (
                <div
                  key={card.title}
                  className="rounded-[22px] bg-cream-50 p-5"
                >
                  <Icon className="h-5 w-5 text-wine-900" />
                  <h2 className="mt-3 font-display text-2xl font-medium text-wine-900">
                    {card.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-700">
                    {card.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
