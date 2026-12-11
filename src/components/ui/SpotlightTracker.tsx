"use client";

import { useEffect } from "react";

/**
 * Motor global ultraleve de interação com cursor:
 * 1. Atualiza brilho radial (--mx / --my) nos cartões `.fx-spotlight`
 * 2. Aplica inclinação 3D suave (--rx / --ry) nos cartões `.fx-tilt`
 *
 * Um único ouvinte com requestAnimationFrame; desliga automaticamente
 * em telas de toque e quando `prefers-reduced-motion: reduce` está ativo.
 */
export function SpotlightTracker() {
  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reduce.matches) return;

    let frame = 0;
    let lastEvent: PointerEvent | null = null;
    let activeTiltCard: HTMLElement | null = null;

    const resetTilt = (el: HTMLElement | null) => {
      if (!el) return;
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    };

    const update = () => {
      frame = 0;
      const event = lastEvent;
      if (!event || !(event.target instanceof Element)) return;

      const spotCard = event.target.closest<HTMLElement>(".fx-spotlight");
      if (spotCard) {
        const rect = spotCard.getBoundingClientRect();
        spotCard.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        spotCard.style.setProperty("--my", `${event.clientY - rect.top}px`);
      }

      const tiltCard = event.target.closest<HTMLElement>(".fx-tilt");
      if (activeTiltCard && activeTiltCard !== tiltCard) {
        resetTilt(activeTiltCard);
      }
      activeTiltCard = tiltCard;

      if (tiltCard) {
        const rect = tiltCard.getBoundingClientRect();
        const px = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        const py = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
        const rx = (-py * 8).toFixed(2);
        const ry = (px * 8).toFixed(2);
        tiltCard.style.setProperty("--rx", `${rx}deg`);
        tiltCard.style.setProperty("--ry", `${ry}deg`);
      }
    };

    const onMove = (event: PointerEvent) => {
      lastEvent = event;
      if (!frame) frame = requestAnimationFrame(update);
    };

    const onLeave = () => {
      resetTilt(activeTiltCard);
      activeTiltCard = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
