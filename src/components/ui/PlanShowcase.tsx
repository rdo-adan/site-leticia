import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { LCMonogram } from "@/components/brand/LCMonogram";
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
} from "@/components/ui/MotionPrimitives";
import { type PlanRecord } from "@/lib/plans-data";
import { cn, formatBRL } from "@/lib/utils";

interface PlanShowcaseProps {
  plan: PlanRecord;
  imageSrc: string;
  imageAlt: string;
}

export function PlanShowcase({
  plan,
  imageSrc,
  imageAlt,
}: PlanShowcaseProps) {
  const isWineTop = plan.theme === "wine";
  const isFeatured = plan.slug === "lc60";

  return (
    <section id={plan.slug} className="scroll-mt-16">
      {/* Bloco Principal do Plano */}
      <div
        className={cn(
          "relative overflow-hidden py-16 sm:py-24",
          isWineTop
            ? "bg-wine-editorial text-cream-50"
            : "bg-cream-editorial text-wine-900"
        )}
      >
        {/* Monograma decorativo no canto inferior esquerdo, fiel ao PDF */}
        <LCMonogram
          tone={isWineTop ? "cream" : "wine"}
          className="pointer-events-none absolute -bottom-2 left-4 hidden h-28 w-44 opacity-20 lg:block"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          {/* Coluna Esquerda: Título, subtítulo, preço e CTA */}
          <FadeIn className="text-center lg:col-span-5 lg:text-left">
            {isFeatured && (
              <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-cream-200/30 bg-cream-50/10 px-3.5 py-1 font-sans text-[10px] font-semibold tracking-[0.18em] text-cream-200 uppercase">
                <Sparkles className="h-3 w-3" />
                Acompanhamento mais completo
              </div>
            )}

            <h2
              className={cn(
                "font-display text-5xl font-bold leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl",
                isWineTop ? "text-cream-200" : "text-wine-900"
              )}
            >
              {plan.slug === "start-nutri" ? (
                <>
                  START
                  <br />
                  NUTRI
                </>
              ) : (
                plan.name
              )}
            </h2>

            <p
              className={cn(
                "mt-4 font-editorial text-2xl sm:mt-5 sm:text-3xl",
                isWineTop ? "text-cream-50" : "text-wine-900"
              )}
            >
              {plan.badge}
            </p>
            <p
              className={cn(
                "mt-1.5 font-sans text-xs font-bold tracking-[0.22em] uppercase",
                isWineTop ? "text-cream-200/90" : "text-wine-900/80"
              )}
            >
              {plan.subtitle}
            </p>

            <div className="mt-6 flex flex-col items-center gap-1 lg:items-start">
              <span
                className={cn(
                  "font-serif text-4xl font-semibold sm:text-5xl",
                  isWineTop ? "text-cream-50" : "text-wine-900"
                )}
              >
                {formatBRL(plan.priceCents)}
              </span>
              <span
                className={cn(
                  "font-sans text-[11px] tracking-wide",
                  isWineTop ? "text-cream-200/75" : "text-ink-500"
                )}
              >
                Pix ou cartão via Asaas · Aceita cupom de desconto
              </span>
            </div>

            <p
              className={cn(
                "mx-auto mt-5 max-w-md text-sm leading-relaxed sm:text-[15px] lg:mx-0",
                isWineTop ? "text-cream-100/85" : "text-ink-700"
              )}
            >
              {plan.shortDescription}
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Link
                href={`/inscricao?plano=${plan.slug}`}
                className={cn(
                  "group inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 font-sans text-xs font-bold tracking-[0.14em] uppercase transition-all duration-200 hover:-translate-y-0.5",
                  isWineTop
                    ? "bg-cream-200 text-wine-900 shadow-lg hover:bg-cream-50"
                    : "bg-wine-900 text-cream-50 shadow-lg hover:bg-wine-800"
                )}
              >
                Quero contratar {plan.name}
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </FadeIn>

          {/* Coluna Direita: Foto editorial com proporção segura + Pílulas fiéis ao PDF */}
          <div className="lg:col-span-7">
            <div className="grid items-stretch gap-5 sm:grid-cols-12">
              {/* Foto vertical: aspect-[4/5] no mobile para nunca esmagar nem cortar o rosto */}
              <FadeIn
                delay={0.08}
                className="mx-auto w-full max-w-sm sm:col-span-5 sm:max-w-none"
              >
                <div className="relative aspect-[4/5] h-full w-full overflow-hidden rounded-[28px] shadow-card sm:aspect-auto sm:min-h-[380px]">
                  <Image
                    src={imageSrc}
                    alt={imageAlt}
                    fill
                    sizes="(max-width: 640px) 384px, 32vw"
                    className="object-cover object-[center_14%] transition-transform duration-700 hover:scale-[1.03]"
                  />
                </div>
              </FadeIn>

              {/* Cartão com pílulas alternadas creme/bordô */}
              <StaggerContainer
                className={cn(
                  "flex flex-col justify-center gap-3.5 rounded-[28px] p-5 sm:col-span-7 sm:p-6",
                  isWineTop
                    ? "bg-cream-200 shadow-card"
                    : "bg-transparent p-0 sm:p-1"
                )}
              >
                {plan.highlights.map((text, idx) => {
                  const darkPill = idx % 2 === 1;
                  return (
                    <StaggerItem key={text}>
                      <div
                        className={cn(
                          "rounded-2xl px-5 py-4 text-center font-serif text-[15px] leading-snug transition-transform duration-200 hover:-translate-y-0.5",
                          darkPill
                            ? "bg-wine-900 text-cream-50 shadow-pill"
                            : isWineTop
                              ? "border border-wine-900/15 bg-cream-50 text-wine-900 shadow-pill-light"
                              : "border border-wine-900/20 bg-cream-200 text-wine-900 shadow-pill-light"
                        )}
                      >
                        {text}
                      </div>
                    </StaggerItem>
                  );
                })}
              </StaggerContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Bloco "Para quem é o [Plano]?" — alternando cor exatamente como no PDF */}
      <div
        className={cn(
          "relative py-14 sm:py-16",
          isWineTop
            ? "bg-cream-50 text-wine-900"
            : "bg-wine-editorial text-cream-50"
        )}
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <h3
              className={cn(
                "text-center font-editorial text-3xl font-normal sm:text-4xl",
                isWineTop ? "text-wine-900" : "text-cream-50"
              )}
            >
              Para quem é o {plan.name}?
            </h3>
          </FadeIn>

          <FadeIn
            delay={0.08}
            className={cn(
              "mt-8 rounded-[28px] p-6 sm:p-9",
              isWineTop
                ? "border border-cream-300/70 bg-cream-200/75 text-ink-900"
                : "bg-cream-200 text-ink-900 shadow-card"
            )}
          >
            <StaggerContainer className="grid gap-5 sm:grid-cols-2">
              {plan.audiencePoints.map((point) => (
                <StaggerItem key={point.title}>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-wine-900" />
                    <p className="text-[15px] leading-relaxed text-ink-900">
                      <strong className="font-semibold text-wine-900">
                        {point.title}:
                      </strong>{" "}
                      {point.description}
                    </p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}
