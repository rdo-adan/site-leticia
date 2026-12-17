import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface SectionEyebrowProps {
  label: string;
  align?: "left" | "center";
  tone?: "wine" | "light";
  className?: string;
}

/**
 * Eyebrow minimalista com linha horizontal fina de 1px logo abaixo,
 * assinatura visual inspirada na referência editorial.
 */
export function SectionEyebrow({
  label,
  align = "left",
  tone = "wine",
  className,
}: SectionEyebrowProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2.5",
        align === "center" ? "items-center text-center" : "items-start",
        className
      )}
    >
      <span
        className={cn(
          "font-sans text-xs font-medium tracking-[0.14em]",
          tone === "light" ? "text-cream-200/90" : "text-ink-500"
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          "fx-line block h-px w-12",
          align === "center" && "fx-line--center",
          tone === "light" ? "bg-cream-200/50" : "bg-wine-900/35"
        )}
        aria-hidden="true"
      />
    </div>
  );
}

interface PillCtaProps {
  href: string;
  children: React.ReactNode;
  variant?: "wine" | "cream" | "outline";
  external?: boolean;
  className?: string;
}

/**
 * Botão pílula (rounded-full) com círculo contrastante e seta à direita.
 */
export function PillCta({
  href,
  children,
  variant = "wine",
  external = false,
  className,
}: PillCtaProps) {
  const styles = {
    wine: "bg-wine-900 text-cream-50 hover:bg-wine-800 shadow-soft",
    cream: "bg-cream-200 text-wine-900 hover:bg-cream-50 shadow-soft",
    outline:
      "fx-glass border border-wine-900/25 text-wine-900 hover:border-wine-900 hover:bg-wine-900 hover:text-cream-50",
  }[variant];

  const circleStyles = {
    wine: "bg-cream-50 text-wine-900",
    cream: "bg-wine-900 text-cream-50",
    outline:
      "bg-wine-900 text-cream-50 group-hover:bg-cream-50 group-hover:text-wine-900",
  }[variant];

  const content = (
    <>
      <span>{children}</span>
      <span
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:translate-x-0.5",
          circleStyles
        )}
      >
        <ArrowRight className="h-3.5 w-3.5" />
      </span>
    </>
  );

  const sharedClasses = cn(
    "fx-shine fx-tremble-hover group relative inline-flex items-center justify-between gap-4 overflow-hidden rounded-full py-2.5 pl-6 pr-2.5 font-sans text-[11px] font-semibold tracking-[0.14em] uppercase transition duration-300 hover:-translate-y-0.5 active:scale-[0.98] sm:text-xs",
    styles,
    className
  );

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={sharedClasses}
      >
        {content}
      </a>
    );
  }

  return (
    <Link href={href} className={sharedClasses}>
      {content}
    </Link>
  );
}

interface SplitWordsProps {
  text: string;
  /** "rise": cada palavra sobe ao carregar. "ink": palavras acendem com a rolagem. */
  effect: "rise" | "ink";
}

/**
 * Divide um texto em palavras para animá-las em sequência (só CSS).
 * Os espaços continuam no texto, então leitores de tela leem a frase normal.
 * Um trecho entre asteriscos (*assim*) vira destaque em itálico com degradê.
 */
export function SplitWords({ text, effect }: SplitWordsProps) {
  let accent = false;
  const words = text
    .split(/\s+/)
    .filter(Boolean)
    .map((raw) => {
      let word = raw;
      const starts = word.startsWith("*");
      if (starts) word = word.slice(1);
      const ends = word.endsWith("*");
      if (ends) word = word.slice(0, -1);
      if (starts) accent = true;
      const isAccent = accent;
      if (ends) accent = false;
      return { word, isAccent };
    });
  return (
    <>
      {words.map(({ word, isAccent }, i) => {
        const content = isAccent ? <span className="fx-accent">{word}</span> : word;
        return (
          // --i é herdado pelos filhos e define o atraso/posição de cada palavra.
          <span key={`${word}-${i}`} style={{ "--i": i } as React.CSSProperties}>
            {effect === "rise" ? (
              <span className="fx-word">
                <span>{content}</span>
              </span>
            ) : (
              content
            )}
            {i < words.length - 1 ? " " : null}
          </span>
        );
      })}
    </>
  );
}
