"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getConsent,
  OPEN_PREFERENCES_EVENT,
  setConsent,
  type ConsentValue,
} from "@/lib/consent";
import { useLanguage } from "@/lib/i18n/context";
import { trackingEnabled } from "@/lib/tracking";

const TEXT = {
  "pt-BR": {
    title: "Sua privacidade",
    body: "Usamos cookies essenciais para o site funcionar. Com a sua permissão, também usamos cookies do Google e da Meta para medir visitas e melhorar nossos anúncios. Você pode mudar de ideia quando quiser no rodapé.",
    policy: "Política de Privacidade",
    accept: "Aceitar",
    reject: "Recusar",
  },
  "en-US": {
    title: "Your privacy",
    body: "We use essential cookies to run the site. With your permission, we also use Google and Meta cookies to measure visits and improve our ads. You can change your mind anytime in the footer.",
    policy: "Privacy Policy",
    accept: "Accept",
    reject: "Decline",
  },
  "es-ES": {
    title: "Tu privacidad",
    body: "Usamos cookies esenciales para que el sitio funcione. Con tu permiso, también usamos cookies de Google y Meta para medir visitas y mejorar nuestros anuncios. Puedes cambiar de opinión cuando quieras en el pie de página.",
    policy: "Política de Privacidad",
    accept: "Aceptar",
    reject: "Rechazar",
  },
} as const;

/**
 * Aviso de cookies (LGPD). Só aparece quando há pixels de anúncio
 * configurados; sem eles o site usa apenas armazenamento essencial.
 */
export function CookieBanner() {
  const { locale } = useLanguage();
  const [open, setOpen] = useState(false);
  const t = TEXT[locale] ?? TEXT["pt-BR"];

  useEffect(() => {
    if (!trackingEnabled) return;
    if (getConsent() === null) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_PREFERENCES_EVENT, reopen);
    return () => window.removeEventListener(OPEN_PREFERENCES_EVENT, reopen);
  }, []);

  if (!open) return null;

  const choose = (value: ConsentValue) => {
    const previous = getConsent();
    setConsent(value);
    setOpen(false);
    // Scripts de anúncio já carregados só saem da página recarregando.
    if (previous === "granted" && value === "denied") window.location.reload();
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-banner-title"
      className="fixed inset-x-3 bottom-3 z-[70] mx-auto max-w-xl rounded-2xl border border-wine-100 bg-cream-50/95 p-5 text-ink-700 shadow-2xl backdrop-blur sm:inset-x-auto sm:left-5 sm:bottom-5"
    >
      <p id="cookie-banner-title" className="font-display text-xl font-semibold text-wine-900">
        {t.title}
      </p>
      <p className="mt-2 text-sm leading-relaxed">
        {t.body}{" "}
        <Link href="/privacidade" className="font-medium text-wine-800 underline underline-offset-2">
          {t.policy}
        </Link>
        .
      </p>
      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => choose("denied")}
          className="rounded-full border border-wine-800 px-5 py-2.5 text-sm font-semibold text-wine-800 transition-colors hover:bg-wine-100"
        >
          {t.reject}
        </button>
        <button
          type="button"
          onClick={() => choose("granted")}
          className="rounded-full bg-wine-800 px-5 py-2.5 text-sm font-semibold text-cream-50 transition-colors hover:bg-wine-900"
        >
          {t.accept}
        </button>
      </div>
    </div>
  );
}
