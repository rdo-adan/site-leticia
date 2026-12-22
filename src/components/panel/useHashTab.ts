"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Seção aberta de um painel, guardada no endereço (/admin#financeiro): recarregar
 * a página e o botão "voltar" do navegador mantêm o lugar.
 */
export function useHashTab<T extends string>(
  /** Constante fora do componente: identificador da seção -> texto no endereço. */
  slugs: Record<T, string>,
  fallback: T
): [T, (tab: T) => void] {
  const [tab, setTab] = useState<T>(fallback);

  const fromHash = useCallback((): T => {
    const slug = window.location.hash.replace(/^#/, "");
    const entry = (Object.entries(slugs) as Array<[T, string]>).find(
      ([, value]) => value === slug
    );
    return entry?.[0] ?? fallback;
  }, [slugs, fallback]);

  useEffect(() => {
    const sync = () => setTab(fromHash());
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [fromHash]);

  const goTo = useCallback(
    (next: T) => {
      setTab(next);
      if (fromHash() !== next) {
        window.history.pushState(null, "", `#${slugs[next]}`);
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    },
    [fromHash, slugs]
  );

  return [tab, goTo];
}
