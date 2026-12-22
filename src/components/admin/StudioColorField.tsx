"use client";

import { useEffect, useId, useState } from "react";
import { HexColorPicker } from "react-colorful";
import { AlertCircle, Check, Pipette } from "lucide-react";
import type { StudioCustomColors } from "@/lib/studio-store";
import {
  contrastRatio,
  MIN_CONTRAST,
  normalizeHex,
  readableTextOn,
} from "@/lib/studio-colors";
import { cn } from "@/lib/utils";

/** Conta-gotas do navegador (Chrome e Edge no computador). */
type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };

const PARTS: Array<{ key: keyof StudioCustomColors; label: string }> = [
  { key: "background", label: "Fundo" },
  { key: "text", label: "Texto" },
  { key: "button", label: "Botão" },
];

const QUICK_COLORS = [
  "#5a051d",
  "#871636",
  "#c2607a",
  "#f4e1e6",
  "#f2e5d3",
  "#d9a47c",
  "#7f3626",
  "#0f352c",
  "#5f8a6b",
  "#27435f",
  "#2b2024",
  "#ffffff",
];

interface StudioColorFieldProps<T extends string> {
  label: string;
  presets: Array<{ id: T; label: string; colors: StudioCustomColors }>;
  preset: T;
  customColors?: StudioCustomColors;
  onPreset: (id: T) => void;
  onCustom: (colors: StudioCustomColors) => void;
}

/**
 * Cores de um card ou faixa: temas prontos ou qualquer cor, no quadro de tons
 * com a faixa de matizes. Avisa quando o texto fica difícil de ler.
 */
export function StudioColorField<T extends string>({
  label,
  presets,
  preset,
  customColors,
  onPreset,
  onCustom,
}: StudioColorFieldProps<T>) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [part, setPart] = useState<keyof StudioCustomColors>("background");
  const [eyeDropper, setEyeDropper] = useState<EyeDropperCtor | null>(null);

  useEffect(() => {
    const ctor = (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper;
    if (ctor) setEyeDropper(() => ctor);
  }, []);

  const colors =
    customColors ?? (presets.find((p) => p.id === preset) ?? presets[0]).colors;
  const current = colors[part];
  const lowContrast = contrastRatio(colors.background, colors.text) < MIN_CONTRAST;

  const [hexDraft, setHexDraft] = useState(current);
  useEffect(() => setHexDraft(current), [current]);

  const change = (value: string) => {
    const hex = normalizeHex(value);
    if (!hex || hex === current) return;
    onCustom({ ...colors, [part]: hex });
  };

  const pickFromScreen = async () => {
    if (!eyeDropper) return;
    // Rejeita quando a pessoa cancela com Esc: não há nada a fazer.
    const result = await new eyeDropper().open().catch(() => null);
    if (result) change(result.sRGBHex);
  };

  return (
    <fieldset className="min-w-0">
      <legend className="text-[11px] font-bold text-wine-900">{label}</legend>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {presets.map((p) => {
          const on = !customColors && p.id === preset;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              onClick={() => onPreset(p.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border bg-white py-1.5 pr-3 pl-1.5 text-xs font-semibold text-ink-900 transition",
                on ? "border-wine-900 ring-2 ring-wine-900/20" : "border-cream-300"
              )}
            >
              <span
                aria-hidden="true"
                className="h-5 w-5 shrink-0 rounded-full border border-black/15"
                style={{ backgroundColor: p.colors.background }}
              />
              {p.label}
            </button>
          );
        })}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border bg-white py-1.5 pr-3 pl-1.5 text-xs font-semibold text-ink-900 transition",
            customColors ? "border-wine-900 ring-2 ring-wine-900/20" : "border-cream-300"
          )}
        >
          <span
            aria-hidden="true"
            className="h-5 w-5 shrink-0 rounded-full border border-black/15"
            style={{
              background: customColors
                ? customColors.background
                : "conic-gradient(#e5484d, #f5d90a, #30a46c, #0091ff, #8e4ec6, #e5484d)",
            }}
          />
          Escolher cor
        </button>
      </div>

      {open && (
        <div
          id={panelId}
          className="mt-2.5 rounded-2xl border border-cream-300 bg-white p-3.5 sm:max-w-md"
        >
          <div role="group" aria-label="Parte a colorir" className="grid grid-cols-3 gap-1.5">
            {PARTS.map(({ key, label: partLabel }) => (
              <button
                key={key}
                type="button"
                aria-pressed={part === key}
                onClick={() => setPart(key)}
                className={cn(
                  "inline-flex items-center justify-center gap-2 rounded-xl border px-2 py-2 text-xs font-semibold text-ink-900",
                  part === key ? "border-wine-900 bg-cream-100" : "border-cream-200"
                )}
              >
                <span
                  aria-hidden="true"
                  className="h-4 w-4 rounded border border-black/20"
                  style={{ backgroundColor: colors[key] }}
                />
                {partLabel}
              </button>
            ))}
          </div>

          <div className="pnl-color mt-3" data-lenis-prevent>
            <HexColorPicker color={current} onChange={change} />
          </div>

          <div className="mt-3 flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-9 w-9 shrink-0 rounded-xl border border-black/15"
              style={{ backgroundColor: current }}
            />
            <input
              type="text"
              aria-label="Código da cor"
              value={hexDraft}
              maxLength={7}
              spellCheck={false}
              onChange={(e) => {
                setHexDraft(e.target.value);
                // Só aplica com os 6 dígitos, para não "pular" no meio da digitação.
                if (e.target.value.replace("#", "").length === 6) change(e.target.value);
              }}
              onBlur={() => {
                change(hexDraft);
                setHexDraft(normalizeHex(hexDraft) ?? current);
              }}
              className="w-full min-w-0 rounded-xl border border-cream-300 px-3 py-2 font-mono text-xs uppercase"
            />
            {eyeDropper && (
              <button
                type="button"
                onClick={pickFromScreen}
                aria-label="Pegar uma cor da tela"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cream-300 text-wine-900 hover:bg-cream-100"
              >
                <Pipette className="h-4 w-4" />
              </button>
            )}
          </div>

          <div role="group" aria-label="Cores rápidas" className="mt-3 flex flex-wrap gap-1.5">
            {QUICK_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Usar a cor ${hex}`}
                aria-pressed={hex === current}
                onClick={() => change(hex)}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-black/15"
                style={{ backgroundColor: hex, color: readableTextOn(hex) }}
              >
                {hex === current && <Check className="h-3.5 w-3.5" />}
              </button>
            ))}
          </div>

          {lowContrast && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-950">
              <span className="inline-flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                O texto está difícil de ler sobre este fundo.
              </span>
              <button
                type="button"
                onClick={() =>
                  onCustom({ ...colors, text: readableTextOn(colors.background) })
                }
                className="font-bold underline underline-offset-2"
              >
                Ajustar texto
              </button>
            </div>
          )}
        </div>
      )}
    </fieldset>
  );
}
