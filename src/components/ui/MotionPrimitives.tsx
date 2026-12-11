"use client";

import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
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
  y = 20,
  immediate = false,
  className,
}: FadeInProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(false);
  const [transitionReady, setTransitionReady] = useState(false);
  // Desfoque só em aparelhos com mouse: no celular custa quadros e bateria.
  const [softBlur, setSoftBlur] = useState(false);

  useEffect(() => {
    if (immediate) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const el = ref.current;
    if (!el) return;

    // Se o elemento já está dentro (ou acima) da tela atual, mantém visível sem piscar.
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95) return;

    setSoftBlur(window.matchMedia("(hover: hover) and (pointer: fine)").matches);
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
        transitionReady &&
          "transition-[opacity,transform,filter] duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
        className
      )}
      style={
        hidden
          ? {
              opacity: 0,
              transform: `translateY(${y}px) scale(0.985)`,
              filter: softBlur ? "blur(4px)" : undefined,
            }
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

/** Atraso entre um item e o próximo ao aparecerem juntos (máx. 4 passos). */
const STAGGER_STEP = 0.08;
const STAGGER_MAX_STEPS = 4;

export function StaggerContainer({
  children,
  className,
  staggerDelay = STAGGER_STEP,
}: StaggerProps) {
  let index = 0;
  return (
    <div className={className}>
      {Children.map(children, (child) => {
        if (!isValidElement(child) || child.type !== StaggerItem) return child;
        const delay = Math.min(index++, STAGGER_MAX_STEPS) * staggerDelay;
        return cloneElement(child as ReactElement<StaggerItemProps>, { delay });
      })}
    </div>
  );
}

interface StaggerItemProps {
  children: ReactNode;
  className?: string;
  /** Preenchido pelo StaggerContainer. */
  delay?: number;
}

export function StaggerItem({ children, className, delay = 0 }: StaggerItemProps) {
  return (
    <FadeIn y={16} delay={delay} className={className}>
      {children}
    </FadeIn>
  );
}
