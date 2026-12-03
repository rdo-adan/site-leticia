"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FadeInProps {
  children: ReactNode;
  delay?: number;
  y?: number;
  /** Mantido para compatibilidade semântica; elementos já visíveis na dobra nunca ficam ocultos. */
  immediate?: boolean;
  className?: string;
}

/**
 * Reveal leve, 100% hydration-safe:
 * - SSR e primeiro render no cliente são sempre idênticos e visíveis (zero hydration mismatch).
 * - Após montar no cliente, se o usuário não tiver `prefers-reduced-motion: reduce`
 *   e o bloco estiver abaixo da dobra atual, aplica entrada suave via IntersectionObserver.
 */
export function FadeIn({
  children,
  delay = 0,
  y = 14,
  immediate = false,
  className,
}: FadeInProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(false);
  const [transitionReady, setTransitionReady] = useState(false);

  useEffect(() => {
    if (immediate) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const el = ref.current;
    if (!el) return;

    // Se o elemento já está dentro (ou acima) da tela atual, mantém visível sem piscar.
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95) return;

    setHidden(true);

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setTransitionReady(true);
          setHidden(false);
          observer.disconnect();
        }
      },
      { rootMargin: "80px 0px -20px 0px", threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [immediate]);

  return (
    <div
      ref={ref}
      className={cn(
        transitionReady && "transition-[opacity,transform] duration-500 ease-out",
        className
      )}
      style={
        hidden
          ? { opacity: 0, transform: `translateY(${y}px)` }
          : transitionReady && delay > 0
            ? { transitionDelay: `${Math.round(delay * 1000)}ms` }
            : undefined
      }
    >
      {children}
    </div>
  );
}

interface StaggerProps {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
}

export function StaggerContainer({
  children,
  className,
}: StaggerProps) {
  return <div className={className}>{children}</div>;
}

export function StaggerItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <FadeIn y={12} className={className}>
      {children}
    </FadeIn>
  );
}
