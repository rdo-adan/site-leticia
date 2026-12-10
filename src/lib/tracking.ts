/**
 * Medição de anúncios (Google Ads / GA4 e Meta Pixel).
 * Tudo é opcional: sem os IDs nas variáveis de ambiente, nada é carregado
 * e as funções abaixo não fazem nada.
 */
export const TRACKING_IDS = {
  ga4: process.env.NEXT_PUBLIC_GA4_ID?.trim() || "",
  googleAds: process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim() || "",
  /** Rótulo da conversão "Lead" do Google Ads (ex.: AW-123/AbCdEf). */
  googleAdsLeadLabel: process.env.NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL?.trim() || "",
  metaPixel: process.env.NEXT_PUBLIC_META_PIXEL_ID?.replace(/\D/g, "") || "",
};

export const trackingEnabled = Boolean(
  TRACKING_IDS.ga4 || TRACKING_IDS.googleAds || TRACKING_IDS.metaPixel
);

type Params = Record<string, string | number | undefined>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"];
const UTM_STORAGE = "lc_utm";

/** Guarda as UTMs da primeira visita da sessão para atribuir a conversão. */
export function captureUtms(): void {
  if (typeof window === "undefined") return;
  try {
    const qs = new URLSearchParams(window.location.search);
    const found: Record<string, string> = {};
    for (const key of UTM_KEYS) {
      const v = qs.get(key);
      if (v) found[key] = v.slice(0, 120);
    }
    if (Object.keys(found).length) sessionStorage.setItem(UTM_STORAGE, JSON.stringify(found));
  } catch {
    /* navegação privada sem storage: ignora */
  }
}

export function getUtms(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(sessionStorage.getItem(UTM_STORAGE) || "{}");
  } catch {
    return {};
  }
}

/**
 * Eventos padronizados. Nomes do Meta seguem os eventos-padrão
 * (Lead, Contact, InitiateCheckout, Purchase) para otimizar campanhas.
 */
export function trackEvent(
  name: "whatsapp_click" | "plan_click" | "begin_checkout" | "purchase",
  params: Params = {}
): void {
  if (typeof window === "undefined" || !trackingEnabled) return;
  const data = { ...getUtms(), ...params };

  window.gtag?.("event", name, data);
  if (
    TRACKING_IDS.googleAds &&
    TRACKING_IDS.googleAdsLeadLabel &&
    (name === "whatsapp_click" || name === "begin_checkout")
  ) {
    window.gtag?.("event", "conversion", {
      send_to: TRACKING_IDS.googleAdsLeadLabel,
      value: params.value,
      currency: "BRL",
    });
  }

  const metaMap = {
    whatsapp_click: "Contact",
    plan_click: "ViewContent",
    begin_checkout: "InitiateCheckout",
    purchase: "Purchase",
  } as const;
  window.fbq?.("track", metaMap[name], {
    content_name: params.plan,
    value: params.value,
    currency: "BRL",
  });
}
