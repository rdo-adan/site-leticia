"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEMO_PATIENT_ID,
  loadDemoProgress,
  mergeEntries,
  patientView,
  saveDemoProgress,
  type ProgressData,
  type ProgressEntry,
} from "@/lib/progress";

export type ProgressErrorCode = "auth" | "invalid" | "rate" | "network" | "unavailable" | "server";

type Reply = { ok?: boolean; code?: ProgressErrorCode; progress?: ProgressData };

async function call(init?: RequestInit): Promise<Reply> {
  try {
    const res = await fetch("/api/patient/progress", { cache: "no-store", ...init });
    return ((await res.json().catch(() => null)) as Reply | null) ?? { code: "server" };
  } catch {
    return { code: "network" };
  }
}

/** Evolução do paciente logado (ou da demonstração, no navegador). */
export function useProgress(live: boolean, enabled: boolean) {
  const [data, setData] = useState<ProgressData | null>(null);
  const [loadError, setLoadError] = useState<ProgressErrorCode | null>(null);

  const reload = useCallback(async () => {
    setLoadError(null);
    if (!live) {
      setData(patientView(loadDemoProgress(DEMO_PATIENT_ID)));
      return;
    }
    const r = await call();
    if (r.ok && r.progress) setData(r.progress);
    else setLoadError(r.code ?? "server");
  }, [live]);

  useEffect(() => {
    if (enabled) void reload();
    else setData(null);
  }, [enabled, reload]);

  /** Devolve o código do erro, ou null se salvou. */
  const save = async (entry: ProgressEntry): Promise<ProgressErrorCode | null> => {
    if (!live) {
      const current = loadDemoProgress(DEMO_PATIENT_ID);
      const next = { ...current, entries: mergeEntries([...current.entries, entry]) };
      saveDemoProgress(DEMO_PATIENT_ID, next);
      setData(patientView(next));
      return null;
    }
    const r = await call({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    });
    if (!r.ok || !r.progress) return r.code ?? "server";
    setData(r.progress);
    return null;
  };

  return { data, loadError, reload, save };
}

export type ProgressState = ReturnType<typeof useProgress>;
