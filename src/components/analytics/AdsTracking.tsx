"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { CONSENT_EVENT, hasMarketingConsent } from "@/lib/consent";
import { captureUtms, trackEvent, trackingEnabled, TRACKING_IDS } from "@/lib/tracking";

/**
 * Carrega Google Ads/GA4 e Meta Pixel somente quando os IDs existem E o
 * visitante aceitou os cookies de marketing (LGPD), e mede automaticamente cliques no WhatsApp e nos botões de plano.
 */
export function AdsTracking() {
  const [consented, setConsented] = useState(false);

  useEffect(() => {
    setConsented(hasMarketingConsent());
    const onChange = () => setConsented(hasMarketingConsent());
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);

  useEffect(() => {
    // UTMs ficam só na sessão do navegador e servem para atribuir a conversão.
    if (!trackingEnabled) return;
    captureUtms();
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement | null)?.closest?.("a");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      if (/wa\.me|api\.whatsapp\.com/.test(href)) {
        trackEvent("whatsapp_click", { page: window.location.pathname });
      } else if (href.includes("/inscricao")) {
        const plan = new URL(link.href, window.location.href).searchParams.get("plano") || "";
        trackEvent("plan_click", { plan, page: window.location.pathname });
      }
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  if (!trackingEnabled || !consented) return null;
  const gtagId = TRACKING_IDS.ga4 || TRACKING_IDS.googleAds;
  const gtagConfigs = [TRACKING_IDS.ga4, TRACKING_IDS.googleAds]
    .filter(Boolean)
    // IDs já validados por formato (somente letras, números e hífen).
    .map((id) => `gtag('config','${id.replace(/[^A-Za-z0-9-]/g, "")}');`)
    .join("");

  return (
    <>
      {gtagId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gtagId)}`}
            strategy="afterInteractive"
          />
          <Script id="gtag-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());${gtagConfigs}`}
          </Script>
        </>
      )}
      {TRACKING_IDS.metaPixel && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${TRACKING_IDS.metaPixel.replace(/\D/g, "")}');fbq('track','PageView');`}
        </Script>
      )}
    </>
  );
}
