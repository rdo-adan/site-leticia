"use client";

import { useState } from "react";
import { ShoppingBasket, Sparkles, X } from "lucide-react";
import type { MealItemRecord, ShoppingItemRecord } from "@/lib/diet-pdf";

const CATEGORIES = [
  "Proteínas",
  "Hortifruti",
  "Mercearia & Grãos",
  "Laticínios & Bebidas",
  "Padaria",
  "Temperos & Extras",
];

interface MealIngredientsEditorProps {
  mealName: string;
  ingredients: ShoppingItemRecord[];
  mealItems: MealItemRecord[];
  onChange: (next: ShoppingItemRecord[]) => void;
}

/**
 * Insumos para compra de uma refeição. O paciente pode baixar a lista
 * de compras só desta refeição (ex.: café da manhã) ou a lista completa.
 */
export function MealIngredientsEditor({
  mealName,
  ingredients,
  mealItems,
  onChange,
}: MealIngredientsEditorProps) {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [item, setItem] = useState("");
  const [quantity, setQuantity] = useState("");

  const newId = () =>
    `ing-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const add = () => {
    if (!item.trim()) return;
    onChange([
      ...ingredients,
      {
        id: newId(),
        category,
        item: item.trim(),
        quantity: quantity.trim() || "1 unid.",
      },
    ]);
    setItem("");
    setQuantity("");
  };

  const importFromFoods = () => {
    const existing = new Set(ingredients.map((i) => i.item.trim().toLowerCase()));
    const additions = mealItems
      .filter((it) => it.food.trim() && !existing.has(it.food.trim().toLowerCase()))
      .map((it) => ({
        id: newId(),
        category: "Itens do Plano",
        item: it.food.trim(),
        quantity: it.quantity?.trim() || (it.weightGrams ? `${it.weightGrams} g` : "1 unid."),
      }));
    if (additions.length > 0) onChange([...ingredients, ...additions]);
  };

  return (
    <div className="rounded-2xl border border-cream-200 bg-cream-50/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 font-sans text-[10px] font-bold tracking-[0.1em] text-wine-900 uppercase">
          <ShoppingBasket className="h-3.5 w-3.5" />
          Insumos para compra · {mealName || "refeição"} ({ingredients.length})
        </p>
        <button
          type="button"
          onClick={importFromFoods}
          className="inline-flex items-center gap-1 rounded-full bg-cream-200 px-2.5 py-1 font-sans text-[9.5px] font-bold text-wine-900 uppercase hover:bg-cream-300"
        >
          <Sparkles className="h-3 w-3" />
          Puxar alimentos desta refeição
        </button>
      </div>

      <div className="mt-2 grid gap-1.5 sm:grid-cols-12">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Seção do mercado"
          className="rounded-xl border border-cream-300 bg-white px-2.5 py-1.5 text-[11px] sm:col-span-3"
        >
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <input
          type="text"
          value={item}
          onChange={(e) => setItem(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder="Insumo (ex.: aveia em flocos)"
          maxLength={120}
          className="rounded-xl border border-cream-300 bg-white px-2.5 py-1.5 text-[11px] sm:col-span-5"
        />
        <input
          type="text"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="Qtd. (ex.: 500 g/semana)"
          maxLength={60}
          className="rounded-xl border border-cream-300 bg-white px-2.5 py-1.5 text-[11px] sm:col-span-2"
        />
        <button
          type="button"
          onClick={add}
          className="rounded-xl bg-wine-900 px-2.5 py-1.5 text-[11px] font-bold text-cream-50 hover:bg-wine-800 sm:col-span-2"
        >
          + Insumo
        </button>
      </div>

      {ingredients.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {ingredients.map((ing) => (
            <span
              key={ing.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-cream-300 bg-white px-2.5 py-0.5 text-[11px] text-ink-900"
            >
              <span className="text-[9.5px] font-bold text-wine-700 uppercase">
                {ing.category}:
              </span>
              {ing.item} ({ing.quantity})
              <button
                type="button"
                aria-label={`Remover ${ing.item}`}
                onClick={() => onChange(ingredients.filter((x) => x.id !== ing.id))}
                className="text-red-600 hover:text-red-800"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
