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

export type RevealDirection = "up" | "left" | "right" | "zoom";

interface FadeInProps {
  children: ReactNode;
  delay?: number;
  y?: number;
  direction?: RevealDirection;
  /** Mantido para compatibilidade semântica; elementos já visíveis na dobra nunca ficam ocultos. */
  immediate?: boolean;
  className?: string;
}

/**
 * Reveal direcional com swipe suave, 100% hydration-safe:
 * - SSR e primeiro render no cliente são sempre idênticos e visíveis.
 * - Blocos abaixo da dobra entram com deslizamento direcional (up / left / right / zoom) + desfoque que clareia.
 */
export function FadeIn({
  children,
  delay = 0,
  y = 26,
  direction = "up",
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

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.94) return;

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
      { rootMargin: "40px 0px -30px 0px", threshold: 0.02 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [immediate]);

  const hiddenTransform =
    direction === "left"
      ? "translate3d(-38px, 8px, 0) scale(0.97)"
      : direction === "right"
        ? "translate3d(38px, 8px, 0) scale(0.97)"
        : direction === "zoom"
          ? "translate3d(0, 18px, 0) scale(0.92)"
          : `translate3d(0, ${y}px, 0) scale(0.975)`;

  return (
    <div
      ref={ref}
      className={cn(
        transitionReady &&
          "transition-[opacity,transform,filter] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
        className
      )}
      style={
        hidden
          ? {
              opacity: 0,
              transform: hiddenTransform,
              filter: softBlur ? "blur(8px)" : undefined,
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

const STAGGER_STEP = 0.09;
const STAGGER_MAX_STEPS = 5;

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
  direction?: RevealDirection;
  delay?: number;
}

export function StaggerItem({
  children,
  className,
  direction = "up",
  delay = 0,
}: StaggerItemProps) {
  return (
    <FadeIn y={28} direction={direction} delay={delay} className={className}>
      {children}
    </FadeIn>
  );
}
