"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { SWAP_GROUP_LABELS, type SwapGroup } from "@/lib/foods/food-table";
import type { FoodTable } from "@/components/admin/diet/useFoodTable";

const EMPTY = { name: "", kcal: "", proteinG: "", carbsG: "", fatG: "", unitLabel: "", unitGrams: "" };
type Draft = typeof EMPTY;

const NUMBER_FIELDS: Array<[keyof Draft, string]> = [
  ["kcal", "Kcal"],
  ["proteinG", "Proteína (g)"],
  ["carbsG", "Carboidrato (g)"],
  ["fatG", "Gordura (g)"],
];

const INPUT = "mt-0.5 w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs text-ink-900";

/** Cadastro de alimentos de rótulo e receitas que não estão na TACO. */
export function CustomFoodsPanel({ table }: { table: FoodTable }) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [group, setGroup] = useState<SwapGroup | "">("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (key: keyof Draft, value: string) => setDraft((d) => ({ ...d, [key]: value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasUnit = Boolean(draft.unitLabel.trim() || draft.unitGrams);
    if (hasUnit && !(draft.unitLabel.trim() && Number(draft.unitGrams) > 0)) {
      setError("Preencha a medida caseira e o peso dela, ou deixe os dois vazios.");
      return;
    }
    setSaving(true);
    const message = await table.addCustom({
      name: draft.name.trim(),
      group: group || null,
      kcal: Number(draft.kcal),
      proteinG: Number(draft.proteinG),
      carbsG: Number(draft.carbsG),
      fatG: Number(draft.fatG),
      unitLabel: hasUnit ? draft.unitLabel.trim() : null,
      unitGrams: hasUnit ? Number(draft.unitGrams) : null,
    });
    setSaving(false);
    setError(message ?? "");
    if (!message) {
      setDraft(EMPTY);
      setGroup("");
    }
  };

  return (
    <details className="rounded-[24px] bg-white p-5 shadow-card">
      <summary className="cursor-pointer font-display text-xl font-medium text-wine-900">
        Meus alimentos ({table.custom.length})
      </summary>
      <p className="mt-1 text-xs text-ink-700">
        Cadastre pelo rótulo o que não está na tabela, como leite integral, whey e marcas. Os valores
        são sempre por 100 g ou 100 mL.
      </p>
      <form onSubmit={save} className="mt-3 grid gap-2 sm:grid-cols-4">
        <label className="text-[11px] text-ink-700 sm:col-span-2">
          Nome
          <input
            required
            minLength={2}
            maxLength={120}
            value={draft.name}
            onChange={(e) => set("name", e.target.value)}
            className={INPUT}
          />
        </label>
        <label className="text-[11px] text-ink-700 sm:col-span-2">
          Grupo para trocas
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value as SwapGroup | "")}
            className={INPUT}
          >
            <option value="">Não sugerir em trocas</option>
            {Object.entries(SWAP_GROUP_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {NUMBER_FIELDS.map(([key, label]) => (
          <label key={key} className="text-[11px] text-ink-700">
            {label}
            <input
              required
              type="number"
              min={0}
              max={key === "kcal" ? 900 : 100}
              step="0.1"
              value={draft[key]}
              onChange={(e) => set(key, e.target.value)}
              className={INPUT}
            />
          </label>
        ))}
        <label className="text-[11px] text-ink-700 sm:col-span-2">
          Medida caseira (opcional)
          <input
            maxLength={30}
            placeholder="scoop"
            value={draft.unitLabel}
            onChange={(e) => set("unitLabel", e.target.value)}
            className={INPUT}
          />
        </label>
        <label className="text-[11px] text-ink-700">
          Peso da medida (g)
          <input
            type="number"
            min={0}
            max={2000}
            step="0.1"
            value={draft.unitGrams}
            onChange={(e) => set("unitGrams", e.target.value)}
            className={INPUT}
          />
        </label>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-1.5 self-end rounded-xl bg-wine-900 px-3 py-2 text-xs font-bold text-cream-50 hover:bg-wine-800 disabled:opacity-60"
        >
          <Plus className="h-3.5 w-3.5" />
          {saving ? "Salvando..." : "Salvar alimento"}
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-xs font-semibold text-red-800">
          {error}
        </p>
      )}
      <ul className="mt-3 space-y-1.5">
        {table.custom.map((f) => (
          <li
            key={f.id}
            className="flex items-center justify-between gap-2 rounded-xl border border-cream-300 px-3 py-2 text-xs text-ink-900"
          >
            <span>
              <strong className="text-wine-900">{f.name}</strong>: {f.kcal} kcal, P {f.proteinG}, C{" "}
              {f.carbsG}, G {f.fatG}
            </span>
            <button
              type="button"
              aria-label={`Excluir ${f.name}`}
              onClick={async () => setError((await table.removeCustom(f.id)) ?? "")}
              className="rounded-lg p-1.5 text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
