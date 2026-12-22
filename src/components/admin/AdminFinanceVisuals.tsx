"use client";

import { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { formatBRL } from "@/lib/utils";

const COUNT_MS = 800;

/** Valor em reais que "conta" até o número final (parado com "reduzir movimento"). */
function CountUpBRL({ cents }: { cents: number }) {
  const [shown, setShown] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      fromRef.current = cents;
      setShown(cents);
      return;
    }
    const from = fromRef.current;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, (now - start) / COUNT_MS));
      const eased = 1 - Math.pow(1 - t, 3);
      // Reais inteiros durante a contagem; centavos só no valor final.
      const value = t < 1 ? Math.round((from + (cents - from) * eased) / 100) * 100 : cents;
      fromRef.current = value;
      setShown(value);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [cents]);

  return (
    <>
      <span aria-hidden="true">{formatBRL(shown)}</span>
      <span className="sr-only">{formatBRL(cents)}</span>
    </>
  );
}

export function StatCard({
  icon: Icon,
  label,
  hint,
  cents,
}: {
  icon: LucideIcon;
  label: string;
  hint: string;
  cents: number;
}) {
  return (
    <div className="pnl-card pnl-lift p-4 sm:p-5">
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-wine-900 shadow-xs">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <p className="mt-4 text-2xl sm:text-[1.7rem] leading-tight font-semibold tracking-tight text-wine-950 tabular-nums">
        <CountUpBRL cents={cents} />
      </p>
      <p className="mt-1 text-[13px] font-semibold text-ink-900">{label}</p>
      <p className="text-xs text-ink-700">{hint}</p>
    </div>
  );
}

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Anel com a parte do faturamento que já foi confirmada. */
export function ConfirmedRing({ percent }: { percent: number }) {
  const [drawn, setDrawn] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(percent));
    return () => cancelAnimationFrame(frame);
  }, [percent]);

  return (
    <div className="relative mx-auto h-36 w-36">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="64" cy="64" r={RADIUS} fill="none" strokeWidth="13" stroke="#f0dcd8" />
        <circle
          className="pnl-ring-value"
          cx="64"
          cy="64"
          r={RADIUS}
          fill="none"
          strokeWidth="13"
          stroke="#871636"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - drawn / 100)}
        />
      </svg>
      <p className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-semibold text-wine-950">{percent}%</span>
        <span className="text-[11px] text-ink-700">confirmado</span>
      </p>
    </div>
  );
}
