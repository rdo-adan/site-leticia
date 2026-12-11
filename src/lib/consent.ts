/**
 * Consentimento de cookies (LGPD, art. 7º I e 8º).
 * Cookies essenciais (login, idioma) não dependem de consentimento.
 * Cookies de marketing (Google Ads/GA4, Meta Pixel) só carregam com "granted".
 */
export type ConsentValue = "granted" | "denied";

const STORAGE_KEY = "lc_cookie_consent";
/** Versão da política: ao mudar, o aviso volta a aparecer. */
const POLICY_VERSION = "2026-12";
export const CONSENT_EVENT = "lc-consent-change";
export const OPEN_PREFERENCES_EVENT = "lc-open-cookie-preferences";

export function getConsent(): ConsentValue | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { v?: string; value?: string };
    if (parsed.v !== POLICY_VERSION) return null;
    return parsed.value === "granted" || parsed.value === "denied" ? parsed.value : null;
  } catch {
    return null;
  }
}

export function setConsent(value: ConsentValue): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ v: POLICY_VERSION, value, at: new Date().toISOString() })
    );
  } catch {
    /* navegação privada sem storage: vale só para esta página */
  }
  window.dispatchEvent(new CustomEvent<ConsentValue>(CONSENT_EVENT, { detail: value }));
}

export function hasMarketingConsent(): boolean {
  return getConsent() === "granted";
}

/** Reabre o aviso (link "Preferências de cookies" no rodapé). */
export function openCookiePreferences(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_PREFERENCES_EVENT));
}
