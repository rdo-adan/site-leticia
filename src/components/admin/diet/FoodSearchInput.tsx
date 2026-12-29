"use client";

import { useId, useMemo, useState } from "react";
import { searchFoods, type FoodRecord } from "@/lib/foods/food-table";
import { cn } from "@/lib/utils";

interface FoodSearchInputProps {
  value: string;
  foods: FoodRecord[];
  label: string;
  onChange: (text: string) => void;
  onSelect: (food: FoodRecord) => void;
}

/** Campo do alimento: aceita texto livre ou a escolha de um item da tabela. */
export function FoodSearchInput({ value, foods, label, onChange, onSelect }: FoodSearchInputProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const results = useMemo(() => (open ? searchFoods(foods, value) : []), [open, foods, value]);
  const expanded = results.length > 0;

  const choose = (food: FoodRecord) => {
    onSelect(food);
    setOpen(false);
    setActive(-1);
  };

  return (
    <div>
      <input
        type="text"
        role="combobox"
        aria-label={label}
        aria-expanded={expanded}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={expanded && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if (!expanded) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const step = e.key === "ArrowDown" ? 1 : -1;
            setActive((a) => (a + step + results.length) % results.length);
          }
          if (e.key === "Enter") {
            e.preventDefault();
            choose(results[Math.max(0, active)]);
          }
        }}
        placeholder="Busque: frango grelhado"
        className="mt-0.5 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs font-semibold text-wine-900"
      />
      {/* Fica no fluxo da página: o cartão da refeição corta o que flutua para fora dele. */}
      <ul
        id={listId}
        role="listbox"
        aria-label="Alimentos encontrados"
        hidden={!expanded}
        className="mt-1 overflow-hidden rounded-xl border border-cream-300 bg-white"
      >
        {results.map((food, i) => (
          <li
            key={food.ref}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            // Evita que o campo perca o foco antes do clique.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose(food)}
            className={cn(
              "cursor-pointer px-3 py-2 text-xs text-ink-900 hover:bg-cream-100",
              i === active && "bg-cream-200"
            )}
          >
            <span className="font-semibold text-wine-900">{food.name}</span>
            <span className="block text-[10.5px] text-ink-700">
              100 g: {food.per100.kcal} kcal, P {food.per100.proteinG}, C {food.per100.carbsG}, G{" "}
              {food.per100.fatG}
              {food.ref.startsWith("own:") && ", meus alimentos"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
