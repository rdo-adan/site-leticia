"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { type PlanRecord } from "@/lib/plans-data";
import { cn, formatBRL } from "@/lib/utils";

export function InscricaoPlanPicker({ plans }: { plans: PlanRecord[] }) {
  const searchParams = useSearchParams();
  const initialSlug = searchParams.get("plano") ?? plans[0]?.slug ?? "start-nutri";
  const [selectedSlug, setSelectedSlug] = useState(initialSlug);

  return (
    <div className="mt-7 grid gap-3.5 sm:grid-cols-3">
      {plans.map((p) => {
        const selected = selectedSlug === p.slug;
        return (
          <button
            key={p.slug}
            type="button"
            onClick={() => setSelectedSlug(p.slug)}
            className={cn(
              "rounded-[22px] p-4.5 text-left transition-all duration-200",
              selected
                ? "card-wine-sheen text-cream-50 shadow-soft"
                : "border border-cream-300 bg-cream-50 text-wine-900 hover:border-wine-900/40"
            )}
          >
            <p className="font-display text-2xl font-medium leading-none">
              {p.name}
            </p>
            <p
              className={cn(
                "mt-1 font-sans text-[10px] font-semibold tracking-[0.14em] uppercase",
                selected ? "text-cream-200" : "text-ink-500"
              )}
            >
              {p.subtitle}
            </p>
            <p className="mt-3.5 font-display text-3xl font-semibold">
              {formatBRL(p.priceCents)}
            </p>
          </button>
        );
      })}
    </div>
  );
}
