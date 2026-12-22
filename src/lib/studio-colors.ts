import type { CSSProperties } from "react";
import {
  STUDIO_THEMES,
  type StudioCustomColors,
  type StudioThemeId,
  type TopAnnouncementConfig,
} from "@/lib/studio-store";

/** Aceita "#abc" ou "#aabbcc" (com ou sem #) e devolve "#aabbcc"; senão, null. */
export function normalizeHex(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const raw = input.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{6}$/.test(raw)) return `#${raw}`;
  if (/^[0-9a-f]{3}$/.test(raw)) return `#${[...raw].map((c) => c + c).join("")}`;
  return null;
}

function toRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Luminância relativa da WCAG 2.1. */
function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste entre duas cores (1 a 21). Texto pequeno pede pelo menos 4,5. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export const MIN_CONTRAST = 4.5;

/** Texto claro ou escuro da marca, o que for mais legível sobre o fundo. */
export function readableTextOn(background: string): string {
  const light = "#fffaf5";
  const dark = "#2a0812";
  const best =
    contrastRatio(background, light) >= contrastRatio(background, dark) ? light : dark;
  // Em tons médios nem o creme nem o vinho bastam: usa branco ou preto puro.
  if (contrastRatio(background, best) >= MIN_CONTRAST) return best;
  return contrastRatio(background, "#ffffff") >= contrastRatio(background, "#000000")
    ? "#ffffff"
    : "#000000";
}

/** Só devolve as cores se as três forem válidas (dados antigos ficam no tema). */
function cleanCustomColors(colors: StudioCustomColors | undefined): StudioCustomColors | null {
  const background = normalizeHex(colors?.background);
  const text = normalizeHex(colors?.text);
  const button = normalizeHex(colors?.button);
  return background && text && button ? { background, text, button } : null;
}

export interface ResolvedStudioTheme {
  cardClass: string;
  badgeClass: string;
  textMutedClass: string;
  buttonClass: string;
  /** Sempre "#rrggbb". */
  accentDot: string;
  cardStyle?: CSSProperties;
  badgeStyle?: CSSProperties;
  buttonStyle?: CSSProperties;
}

/** Visual de um card: as cores livres, se houver, ou o tema pronto escolhido. */
export function resolveStudioTheme(item: {
  theme: StudioThemeId;
  customColors?: StudioCustomColors;
}): ResolvedStudioTheme {
  const custom = cleanCustomColors(item.customColors);
  if (!custom) return STUDIO_THEMES[item.theme] ?? STUDIO_THEMES.wine;
  return {
    cardClass: "",
    badgeClass: "",
    textMutedClass: "",
    buttonClass: "hover:brightness-110",
    accentDot: custom.button,
    cardStyle: {
      backgroundColor: custom.background,
      color: custom.text,
      borderColor: `${custom.text}26`,
    },
    badgeStyle: { borderColor: `${custom.text}59` },
    buttonStyle: { backgroundColor: custom.button, color: readableTextOn(custom.button) },
  };
}

/** Ponto de partida do seletor: as cores do tema pronto atual. */
export const THEME_BASE_COLORS: Record<StudioThemeId, StudioCustomColors> = {
  wine: { background: "#531320", text: "#fbf2eb", button: "#fbf2eb" },
  champagne: { background: "#f5e6cc", text: "#5a051d", button: "#5a051d" },
  cream: { background: "#fbf8f3", text: "#5a051d", button: "#5a051d" },
  emerald: { background: "#0f352c", text: "#ecfdf5", button: "#ecfdf5" },
  obsidian: { background: "#2b2024", text: "#fbf2eb", button: "#fbf2eb" },
  terracotta: { background: "#7f3626", text: "#fbf2eb", button: "#fbf2eb" },
};

export const ANNOUNCEMENT_TONES: Record<
  TopAnnouncementConfig["tone"],
  { label: string; className: string; colors: StudioCustomColors }
> = {
  wine: {
    label: "Vinho",
    className: "bg-wine-900 text-cream-50",
    colors: { background: "#5a051d", text: "#fbf2eb", button: "#fbf2eb" },
  },
  champagne: {
    label: "Dourado",
    className: "bg-[#F3DFC1] text-wine-900",
    colors: { background: "#f3dfc1", text: "#5a051d", button: "#5a051d" },
  },
  emerald: {
    label: "Esmeralda",
    className: "bg-emerald-900 text-emerald-50",
    colors: { background: "#004f3b", text: "#ecfdf5", button: "#ecfdf5" },
  },
};

export function resolveAnnouncementLook(bar: TopAnnouncementConfig): {
  className: string;
  style?: CSSProperties;
  buttonStyle?: CSSProperties;
} {
  const custom = cleanCustomColors(bar.customColors);
  if (!custom) return (ANNOUNCEMENT_TONES[bar.tone] ?? ANNOUNCEMENT_TONES.wine);
  return {
    className: "",
    style: { backgroundColor: custom.background, color: custom.text },
    buttonStyle: { backgroundColor: custom.button, color: readableTextOn(custom.button) },
  };
}
