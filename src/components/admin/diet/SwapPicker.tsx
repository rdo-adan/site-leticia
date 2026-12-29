"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, Check } from "lucide-react";
import type { MealItemRecord } from "@/lib/diet-pdf";
import {
  defaultBasis,
  findSwaps,
  toggleSwapText,
  type FoodRecord,
  type PatientRestrictions,
  type SwapBasis,
} from "@/lib/foods/food-table";
import { cn } from "@/lib/utils";

const BASIS_LABELS: Record<SwapBasis, string> = {
  carbsG: "Carboidrato",
  proteinG: "Proteína",
  fatG: "Gordura",
  kcal: "Calorias",
};

interface SwapPickerProps {
  item: MealItemRecord;
  source: FoodRecord | undefined;
  foods: FoodRecord[];
  restrictions: PatientRestrictions | null;
  onChange: (substitutions: string) => void;
}

/** Sugere trocas calculadas; só entra na dieta o que a nutricionista marcar. */
export function SwapPicker({ item, source, foods, restrictions, onChange }: SwapPickerProps) {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<SwapBasis | null>(null);
  const basis = chosen ?? (source ? defaultBasis(source) : "kcal");
  const grams = item.weightGrams ?? 0;
  const options = useMemo(
    () => (open && source ? findSwaps(foods, source, grams, basis, restrictions) : []),
    [open, source, foods, grams, basis, restrictions]
  );
  if (!source?.group) return null;
  const selected = item.substitutions.split(" ou ").map((p) => p.trim());

  return (
    <div className="mt-1.5">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-full bg-cream-200 px-3 py-1.5 font-sans text-[10px] font-bold text-wine-900 uppercase hover:bg-cream-300"
      >
        <ArrowLeftRight className="h-3 w-3" />
        {open ? "Fechar trocas" : "Calcular trocas"}
      </button>
      {open && (
        <div className="mt-2 rounded-xl border border-cream-300 bg-white p-3">
          <label className="inline-flex items-center gap-2 text-[11px] text-ink-700">
            Igualar
            <select
              value={basis}
              onChange={(e) => setChosen(e.target.value as SwapBasis)}
              className="rounded-lg border border-cream-300 bg-white px-2 py-1 text-[11px]"
            >
              {(Object.keys(BASIS_LABELS) as SwapBasis[]).map((b) => (
                <option key={b} value={b}>
                  {BASIS_LABELS[b]}
                </option>
              ))}
            </select>
          </label>
          {options.length === 0 ? (
            <p className="mt-2 text-[11px] text-ink-700">
              Nenhuma troca equivalente nesta quantidade.
            </p>
          ) : (
            <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {options.map((o) => {
                const on = selected.includes(o.text);
                return (
                  <li key={o.food.ref}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => onChange(toggleSwapText(item.substitutions, o.text))}
                      className={cn(
                        "flex w-full items-start justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[11px]",
                        on
                          ? "border-wine-900 bg-wine-900 text-cream-50"
                          : "border-cream-300 text-ink-900 hover:bg-cream-100"
                      )}
                    >
                      <span>
                        <span className="font-semibold">{o.text}</span>
                        <span className="block text-[10.5px]">
                          {o.nutrients.kcal} kcal, P {o.nutrients.proteinG}, C {o.nutrients.carbsG},
                          G {o.nutrients.fatG}
                        </span>
                      </span>
                      {on && <Check className="mt-px h-3.5 w-3.5 shrink-0" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
