/**
 * Medição de anúncios (Google Ads / GA4 e Meta Pixel).
 * Tudo é opcional: sem os IDs nas variáveis de ambiente, nada é carregado
 * e as funções abaixo não fazem nada. Com IDs, só funciona depois que o
 * visitante aceita os cookies de marketing (ver src/lib/consent.ts).
 */
import { hasMarketingConsent } from "@/lib/consent";

/** Aceita o ID só se tiver o formato esperado; qualquer outra coisa vira "". */
function safeId(raw: string | undefined, pattern: RegExp): string {
  const v = (raw || "").trim();
  return pattern.test(v) ? v : "";
}

export const TRACKING_IDS = {
  ga4: safeId(process.env.NEXT_PUBLIC_GA4_ID, /^G-[A-Z0-9]{4,20}$/),
  googleAds: safeId(process.env.NEXT_PUBLIC_GOOGLE_ADS_ID, /^AW-\d{6,15}$/),
  /** Rótulo da conversão "Lead" do Google Ads (ex.: AW-123/AbCdEf). */
  googleAdsLeadLabel: safeId(
    process.env.NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL,
    /^AW-\d{6,15}\/[A-Za-z0-9_-]{4,40}$/
  ),
  metaPixel: safeId(process.env.NEXT_PUBLIC_META_PIXEL_ID, /^\d{6,20}$/),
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
  if (typeof window === "undefined" || !trackingEnabled || !hasMarketingConsent()) return;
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
