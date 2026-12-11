"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

/**
 * Motor oficial Lenis de rolagem ultrassuave (padrão editorial Awwwards / Apple):
 * - Inércia sedosa (`lerp: 0.068`) com desaceleração orgânica no mouse e trackpad.
 * - Desativa automaticamente quando `prefers-reduced-motion: reduce` está ativo.
 * - Respeita modais, listas internas roláveis (chat, tabelas, admin) e selects.
 * - Suaviza também cliques em âncoras internas (#planos, #novidades, #home).
 */
export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      lerp: 0.068,
      smoothWheel: true,
      wheelMultiplier: 0.92,
      syncTouch: true,
      syncTouchLerp: 0.08,
      touchMultiplier: 1.35,
      autoRaf: true,
      prevent: (node) => {
        if (document.body.style.overflow === "hidden") return true;
        let el: HTMLElement | null = node instanceof HTMLElement ? node : null;
        while (el && el !== document.body && el !== document.documentElement) {
          if (
            el.tagName === "TEXTAREA" ||
            el.tagName === "SELECT" ||
            el.hasAttribute("data-lenis-prevent")
          ) {
            return true;
          }
          const style = window.getComputedStyle(el);
          const ov = style.overflowY;
          if (
            (ov === "auto" || ov === "scroll" || ov === "overlay") &&
            el.scrollHeight > el.clientHeight + 2
          ) {
            return true;
          }
          el = el.parentElement;
        }
        return false;
      },
    });

    // Suaviza cliques em âncoras na mesma página (#planos, #novidades, #home)
    const onAnchorClick = (e: MouseEvent) => {
      const link =
        e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!link) return;
      const href = link.getAttribute("href") || "";
      const hashIdx = href.indexOf("#");
      if (hashIdx < 0) return;

      const base = href.slice(0, hashIdx);
      if (base && base !== pathname) return;

      const id = href.slice(hashIdx + 1);
      if (!id) return;
      const dest = document.getElementById(id);
      if (!dest) return;

      e.preventDefault();
      lenis.scrollTo(dest, {
        offset: -82,
        duration: 1.35,
        easing: (t) => 1 - Math.pow(1 - t, 4),
      });
      window.history.replaceState(null, "", `#${id}`);
    };

    document.addEventListener("click", onAnchorClick);

    return () => {
      document.removeEventListener("click", onAnchorClick);
      lenis.destroy();
    };
  }, [pathname]);

  return null;
}
