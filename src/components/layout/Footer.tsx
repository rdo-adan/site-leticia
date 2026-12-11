"use client";

import Link from "next/link";
import {
  ExternalLink,
  Instagram,
  Linkedin,
  Mail,
  MessageCircle,
} from "lucide-react";
import { LCMonogram } from "@/components/brand/LCMonogram";
import { useLanguage } from "@/lib/i18n/context";
import { getDictionary } from "@/lib/i18n/translations";
import { openCookiePreferences } from "@/lib/consent";
import { trackingEnabled } from "@/lib/tracking";

const LEGAL = {
  "pt-BR": { privacy: "Política de privacidade", cookies: "Preferências de cookies" },
  "en-US": { privacy: "Privacy policy", cookies: "Cookie preferences" },
  "es-ES": { privacy: "Política de privacidad", cookies: "Preferencias de cookies" },
} as const;
import { SITE_CONFIG } from "@/lib/site-config";
import { buildWhatsAppUrl } from "@/lib/utils";

export function Footer() {
  const year = new Date().getFullYear();
  const { locale } = useLanguage();
  const dict = getDictionary(locale);
  const t = dict.footer;
  const whatsappUrl = buildWhatsAppUrl(dict.home.whatsappMessage);

  return (
    <footer className="bg-wine-900 text-cream-100">
      <div className="mx-auto max-w-5xl px-4 py-14 text-center sm:px-6 lg:px-8">
        <div className="flex flex-col items-center">
          <LCMonogram tone="cream" className="h-14 w-24 opacity-90" />
          <p className="mt-3 font-display text-3xl font-medium italic text-cream-50">
            {SITE_CONFIG.brandName}
          </p>
          <p className="mt-1.5 font-sans text-[11px] font-medium tracking-[0.2em] text-cream-200/80 uppercase">
            {t.subtitle}
          </p>
        </div>

        {/* Canais oficiais (WhatsApp, E-mail, Instagram, LinkedIn, ORCID, Lattes) */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-cream-200/20 bg-white/[0.06] px-4 py-2 font-sans text-[11px] font-medium text-cream-50 transition hover:-translate-y-0.5 hover:bg-cream-200 hover:text-wine-900"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </a>
          <a
            href={`mailto:${SITE_CONFIG.email}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-cream-200/20 bg-white/[0.06] px-4 py-2 font-sans text-[11px] font-medium text-cream-50 transition hover:-translate-y-0.5 hover:bg-cream-200 hover:text-wine-900"
          >
            <Mail className="h-3.5 w-3.5" />
            {SITE_CONFIG.email}
          </a>
          <a
            href={SITE_CONFIG.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-cream-200/20 bg-white/[0.06] px-4 py-2 font-sans text-[11px] font-medium text-cream-50 transition hover:-translate-y-0.5 hover:bg-cream-200 hover:text-wine-900"
          >
            <Instagram className="h-3.5 w-3.5" />
            {SITE_CONFIG.instagramHandle}
          </a>
          <a
            href={SITE_CONFIG.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-cream-200/20 bg-white/[0.06] px-4 py-2 font-sans text-[11px] font-medium text-cream-50 transition hover:-translate-y-0.5 hover:bg-cream-200 hover:text-wine-900"
          >
            <Linkedin className="h-3.5 w-3.5" />
            LinkedIn
          </a>
          <a
            href={SITE_CONFIG.orcidUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-cream-200/20 bg-white/[0.06] px-4 py-2 font-sans text-[11px] font-medium text-cream-50 transition hover:-translate-y-0.5 hover:bg-cream-200 hover:text-wine-900"
          >
            ORCID
            <ExternalLink className="h-3 w-3 opacity-80" />
          </a>
          <a
            href={SITE_CONFIG.lattesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-cream-200/20 bg-white/[0.06] px-4 py-2 font-sans text-[11px] font-medium text-cream-50 transition hover:-translate-y-0.5 hover:bg-cream-200 hover:text-wine-900"
          >
            Lattes
            <ExternalLink className="h-3 w-3 opacity-80" />
          </a>
        </div>

        {/* Navegação limpa em linha */}
        <nav
          aria-label="Footer navigation"
          className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 font-sans text-xs font-medium tracking-[0.1em] text-cream-200/85 uppercase"
        >
          <Link href="/quem-sou-eu" className="transition-colors hover:text-white">
            {t.about}
          </Link>
          <Link href="/#planos" className="transition-colors hover:text-white">
            {t.plans}
          </Link>
          <Link href="/materiais" className="transition-colors hover:text-white">
            {t.materials}
          </Link>
          <Link href="/inscricao" className="transition-colors hover:text-white">
            {t.enroll}
          </Link>
          <Link href="/paciente" className="transition-colors hover:text-white">
            {t.patientArea}
          </Link>
          <Link href="/contato" className="transition-colors hover:text-white">
            {t.contact}
          </Link>
        </nav>

        <div className="mx-auto mt-8 h-px max-w-md bg-cream-200/15" />

        <p className="mx-auto mt-6 max-w-xl text-xs leading-relaxed text-cream-200/70">
          {t.lgpd}
        </p>

        <div className="mt-6 flex flex-col items-center justify-center gap-2 text-[11px] text-cream-200/60 sm:flex-row sm:gap-5">
          <span>
            © {year} {t.rights}
          </span>
          <span className="hidden sm:inline">·</span>
          <Link href="/privacidade" className="transition-colors hover:text-cream-100">
            {(LEGAL[locale] ?? LEGAL["pt-BR"]).privacy}
          </Link>
          {trackingEnabled && (
            <>
              <span className="hidden sm:inline">·</span>
              <button
                type="button"
                onClick={openCookiePreferences}
                className="transition-colors hover:text-cream-100"
              >
                {(LEGAL[locale] ?? LEGAL["pt-BR"]).cookies}
              </button>
            </>
          )}
          <span className="hidden sm:inline">·</span>
          <Link
            href="/admin"
            className="transition-colors hover:text-cream-100"
          >
            {t.adminPanel}
          </Link>
        </div>
      </div>
    </footer>
  );
}
