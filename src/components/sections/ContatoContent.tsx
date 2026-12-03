"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  GraduationCap,
  Instagram,
  Linkedin,
  Mail,
  MessageCircle,
  Microscope,
} from "lucide-react";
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

export function ContatoContent() {
  const { locale } = useLanguage();
  const t = getDictionary(locale).contact;
  const whatsappUrl = buildWhatsAppUrl(t.whatsappMessage);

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

      {/* Grid de todos os canais oficiais */}
      <section className="bg-white py-16 sm:py-24">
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
                        ? "card-wine-sheen group flex h-full flex-col justify-between rounded-[24px] p-6 text-cream-50 shadow-card transition-all duration-300 hover:-translate-y-1"
                        : "group flex h-full flex-col justify-between rounded-[24px] border border-cream-300/70 bg-cream-50/75 p-6 text-wine-900 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-wine-900/30 hover:bg-cream-50"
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
