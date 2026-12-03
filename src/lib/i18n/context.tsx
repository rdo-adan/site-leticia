"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type Locale = "pt-BR" | "en-US" | "es-ES";

interface LanguageContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
}

const STORAGE_KEY = "dra-leticia-locale";

const LanguageContext = createContext<LanguageContextValue>({
  locale: "pt-BR",
  setLocale: () => {},
});

/**
 * Provider de idioma 100% hydration-safe (PT-BR, EN-US e ES-ES):
 * Inicia em "pt-BR" no SSR e primeiro render no cliente, e restaura a preferência
 * salva no localStorage após montar para evitar qualquer hydration mismatch.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("pt-BR");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "pt-BR" || saved === "en-US" || saved === "es-ES") {
        setLocaleState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // noop
    }
  }, []);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    if (typeof document !== "undefined") {
      document.documentElement.lang = next;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // noop
    }
  };

  return (
    <LanguageContext.Provider value={{ locale, setLocale }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
