"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  customToFood,
  loadTacoFoods,
  type CustomFoodInput,
  type CustomFoodRecord,
  type FoodRecord,
} from "@/lib/foods/food-table";
import { isSupabaseConfigured } from "@/lib/supabase/client";

const DEMO_KEY = "dra-leticia-demo-custom-foods-v1";

function readDemo(): CustomFoodRecord[] {
  try {
    return JSON.parse(window.localStorage.getItem(DEMO_KEY) ?? "[]") as CustomFoodRecord[];
  } catch {
    return [];
  }
}

function writeDemo(list: CustomFoodRecord[]) {
  try {
    window.localStorage.setItem(DEMO_KEY, JSON.stringify(list));
  } catch {
    // noop
  }
}

export interface FoodTable {
  foods: FoodRecord[];
  byRef: Map<string, FoodRecord>;
  custom: CustomFoodRecord[];
  error: string;
  /** Devolve a mensagem de erro, ou null se deu certo. */
  addCustom: (food: CustomFoodInput) => Promise<string | null>;
  removeCustom: (id: string) => Promise<string | null>;
}

/** Tabela TACO + alimentos cadastrados pela Dra. Letícia. */
export function useFoodTable(): FoodTable {
  const live = isSupabaseConfigured();
  const [taco, setTaco] = useState<FoodRecord[]>([]);
  const [custom, setCustom] = useState<CustomFoodRecord[]>([]);
  const [tacoError, setTacoError] = useState("");
  const [customError, setCustomError] = useState("");

  useEffect(() => {
    let active = true;
    loadTacoFoods()
      .then((foods) => active && setTaco(foods))
      .catch(
        () => active && setTacoError("A tabela de alimentos não carregou. Recarregue a página.")
      );
    if (!live) {
      setCustom(readDemo());
    } else {
      fetch("/api/admin/custom-foods", { cache: "no-store" })
        .then((r) => r.json())
        .then((d: { ok?: boolean; foods?: CustomFoodRecord[]; error?: string }) => {
          if (!active) return;
          if (d.ok) setCustom(d.foods ?? []);
          else setCustomError(d.error ?? "Seus alimentos próprios não carregaram.");
        })
        .catch(() => active && setCustomError("Seus alimentos próprios não carregaram."));
    }
    return () => {
      active = false;
    };
  }, [live]);

  const foods = useMemo(() => [...custom.map(customToFood), ...taco], [custom, taco]);
  const byRef = useMemo(() => new Map(foods.map((f) => [f.ref, f])), [foods]);

  const addCustom = useCallback(
    async (food: CustomFoodInput) => {
      if (!live) {
        const next = [...readDemo(), { ...food, id: `${Date.now()}` }];
        writeDemo(next);
        setCustom(next);
        return null;
      }
      const res = await fetch("/api/admin/custom-foods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(food),
      }).catch(() => null);
      const data = (await res?.json().catch(() => null)) as {
        food?: CustomFoodRecord;
        error?: string;
      } | null;
      if (!res?.ok || !data?.food) return data?.error ?? "O alimento não foi salvo. Tente de novo.";
      const saved = data.food;
      setCustom((prev) => [...prev, saved]);
      return null;
    },
    [live]
  );

  const removeCustom = useCallback(
    async (id: string) => {
      if (live) {
        const res = await fetch(`/api/admin/custom-foods?id=${encodeURIComponent(id)}`, {
          method: "DELETE",
        }).catch(() => null);
        if (!res?.ok) return "O alimento não foi excluído. Tente de novo.";
      } else {
        writeDemo(readDemo().filter((f) => f.id !== id));
      }
      setCustom((prev) => prev.filter((f) => f.id !== id));
      return null;
    },
    [live]
  );

  return { foods, byRef, custom, error: tacoError || customError, addCustom, removeCustom };
}
