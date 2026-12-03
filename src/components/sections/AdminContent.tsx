"use client";

import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { getDictionary } from "@/lib/i18n/translations";

export function AdminContent() {
  const { locale } = useLanguage();
  const t = getDictionary(locale).admin;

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
          <div className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-3.5 py-1 font-sans text-[10px] font-semibold tracking-[0.14em] text-cream-50 uppercase">
            <Lock className="h-3.5 w-3.5" />
            {t.badge}
          </div>
          <h1 className="mt-4 font-display text-4xl font-medium text-wine-900">
            {t.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-700">{t.body}</p>
        </div>
      </div>
    </section>
  );
}
