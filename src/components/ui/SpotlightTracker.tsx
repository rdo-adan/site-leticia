"use client";

import { useEffect } from "react";

/** Quanto um botão `.fx-magnetic` acompanha o cursor (fração da distância). */
const MAGNET_STRENGTH = 0.18;
/** Deslocamento máximo do botão, em px. */
const MAGNET_MAX = 4;
/** Inclinação máxima da foto `.fx-tilt`, em graus. */
const TILT_MAX = 2.5;

const clamp = (value: number, max: number) =>
  Math.max(-max, Math.min(max, value));

/**
 * Efeitos que seguem o mouse, com um único ouvinte para a página inteira
 * (delegação de evento) e no máximo uma atualização por quadro:
 * - `.fx-spotlight`: brilho radial na posição do cursor;
 * - `.fx-magnetic`: botão se desloca alguns pixels na direção do cursor;
 * - `.fx-tilt`: foto inclina levemente em 3D.
 * Só escreve variáveis CSS (nada de estado do React, nada de re-render).
 * Não liga em telas de toque nem com "reduzir movimento". Não renderiza nada.
 */
export function SpotlightTracker() {
  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reduce.matches) return;

    let frame = 0;
    let lastEvent: PointerEvent | null = null;
    let activeMagnet: HTMLElement | null = null;
    let activeTilt: HTMLElement | null = null;

    const resetMagnet = () => {
      if (!activeMagnet) return;
      activeMagnet.style.removeProperty("--tx");
      activeMagnet.style.removeProperty("--ty");
      activeMagnet = null;
    };
    const resetTilt = () => {
      if (!activeTilt) return;
      activeTilt.style.removeProperty("--rx");
      activeTilt.style.removeProperty("--ry");
      activeTilt = null;
    };

    const update = () => {
      frame = 0;
      const event = lastEvent;
      if (!event || !(event.target instanceof Element)) return;
      const target = event.target;

      const card = target.closest<HTMLElement>(".fx-spotlight");
      if (card) {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        card.style.setProperty("--my", `${event.clientY - rect.top}px`);
      }

      const magnet = target.closest<HTMLElement>(".fx-magnetic");
      if (magnet !== activeMagnet) resetMagnet();
      if (magnet) {
        const rect = magnet.getBoundingClientRect();
        const dx = event.clientX - (rect.left + rect.width / 2);
        const dy = event.clientY - (rect.top + rect.height / 2);
        magnet.style.setProperty("--tx", `${clamp(dx * MAGNET_STRENGTH, MAGNET_MAX)}px`);
        magnet.style.setProperty("--ty", `${clamp(dy * MAGNET_STRENGTH, MAGNET_MAX)}px`);
        activeMagnet = magnet;
      }

      const tilt = target.closest<HTMLElement>(".fx-tilt");
      if (tilt !== activeTilt) resetTilt();
      if (tilt) {
        const rect = tilt.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        tilt.style.setProperty("--rx", `${(px * 2 * TILT_MAX).toFixed(2)}deg`);
        tilt.style.setProperty("--ry", `${(-py * 2 * TILT_MAX).toFixed(2)}deg`);
        activeTilt = tilt;
      }
    };

    const onMove = (event: PointerEvent) => {
      lastEvent = event;
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onLeaveWindow = () => {
      resetMagnet();
      resetTilt();
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeaveWindow);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeaveWindow);
      if (frame) cancelAnimationFrame(frame);
      onLeaveWindow();
    };
  }, []);

  return null;
}
