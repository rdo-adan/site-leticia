"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, ChevronDown, MessageCircle, Save } from "lucide-react";
import { formatDay, ProgressCharts } from "@/components/progress/ProgressCharts";
import { loadDemoPatients } from "@/lib/portal-store";
import {
  daysBetween,
  EMPTY_ENTRY,
  lastAnswerDay,
  loadDemoProgress,
  localDay,
  MEASURES,
  mergeEntries,
  needsAnswer,
  parseMeasure,
  patientWhatsAppUrl,
  returnMessage,
  returnStatus,
  saveDemoProgress,
  sortFollowUps,
  weeklyMessage,
  type FollowUpPatient,
  type MeasureKey,
  type ProgressData,
} from "@/lib/progress";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { assetPath, cn } from "@/lib/utils";

const NETWORK_ERROR = "Não foi possível falar com o servidor. Confira a conexão e tente de novo.";

type Reply = {
  ok?: boolean;
  error?: string;
  patients?: FollowUpPatient[];
  progress?: ProgressData;
};

async function call(query = "", init?: RequestInit): Promise<Reply> {
  try {
    const res = await fetch(`/api/admin/progress${query}`, { cache: "no-store", ...init });
    return ((await res.json().catch(() => null)) as Reply | null) ?? { error: NETWORK_ERROR };
  } catch {
    return { error: NETWORK_ERROR };
  }
}

const send = (method: "POST" | "PATCH", body: unknown) =>
  call("", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

function loadDemoFollowUps(): FollowUpPatient[] {
  return loadDemoPatients()
    .filter((p) => p.clinicalStatus !== "awaiting_payment")
    .map((p) => {
      const progress = loadDemoProgress(p.id);
      return {
        userId: p.id,
        name: p.fullName,
        email: p.email,
        whatsapp: p.whatsapp,
        planName: p.planName,
        hideWeight: progress.hideWeight,
        returnOn: progress.returnOn,
        nextAppointment: null,
        suggestedReturn: null,
        lastAnswer: lastAnswerDay(progress.entries),
      };
    });
}

const daysAgo = (n: number) => (n <= 0 ? "hoje" : n === 1 ? "ontem" : `há ${n} dias`);

/** Seção "Acompanhamento": quem precisa de retorno, quem não respondeu e a evolução. */
export function AdminFollowUp() {
  const live = isSupabaseConfigured();
  const [patients, setPatients] = useState<FollowUpPatient[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const today = localDay();

  const reload = useCallback(async () => {
    setError(null);
    if (!live) {
      setPatients(sortFollowUps(loadDemoFollowUps(), localDay()));
      return;
    }
    const r = await call();
    if (r.ok && r.patients) setPatients(sortFollowUps(r.patients, localDay()));
    else setError(r.error ?? NETWORK_ERROR);
  }, [live]);

  useEffect(() => {
    void reload();
  }, [reload]);

  // A ordem só muda ao recarregar, para o cartão aberto não pular de lugar.
  const patch = (userId: string, change: Partial<FollowUpPatient>) =>
    setPatients(
      (list) => list?.map((p) => (p.userId === userId ? { ...p, ...change } : p)) ?? null
    );

  if (!patients) {
    return (
      <div className="pnl-card p-6 text-sm text-ink-700">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button
              type="button"
              onClick={() => void reload()}
              className="mt-4 rounded-full bg-wine-900 px-5 py-2.5 text-xs font-semibold text-cream-50 hover:bg-wine-800"
            >
              Tentar de novo
            </button>
          </>
        ) : (
          <p role="status">Carregando acompanhamento...</p>
        )}
      </div>
    );
  }
  if (patients.length === 0) {
    return (
      <p className="pnl-card p-6 text-sm text-ink-700">
        Os pacientes aparecem aqui depois que o pagamento é confirmado.
      </p>
    );
  }

  const late = patients.filter((p) => returnStatus(p, today).kind === "late").length;
  const silent = patients.filter((p) => needsAnswer(p, today)).length;

  return (
    <div className="space-y-4">
      <p className="pnl-card px-5 py-4 text-sm text-ink-900">
        <strong>{late}</strong> {late === 1 ? "retorno atrasado" : "retornos atrasados"} e{" "}
        <strong>{silent}</strong>{" "}
        {silent === 1 ? "paciente sem resposta" : "pacientes sem resposta"} na última semana.
      </p>
      <ul className="space-y-4">
        {patients.map((p) => (
          <PatientRow
            key={p.userId}
            patient={p}
            today={today}
            live={live}
            open={openId === p.userId}
            onToggle={() => setOpenId((id) => (id === p.userId ? null : p.userId))}
            onChange={(change) => patch(p.userId, change)}
          />
        ))}
      </ul>
    </div>
  );
}

function PatientRow({
  patient,
  today,
  live,
  open,
  onToggle,
  onChange,
}: {
  patient: FollowUpPatient;
  today: string;
  live: boolean;
  open: boolean;
  onToggle: () => void;
  onChange: (change: Partial<FollowUpPatient>) => void;
}) {
  const status = returnStatus(patient, today);
  const day = status.kind === "none" ? "" : formatDay(status.day, "pt-BR");
  const returnLabel = {
    booked: `Consulta agendada: ${day}`,
    planned: `${status.kind !== "none" && status.suggested ? "Retorno sugerido" : "Retorno"}: ${day}`,
    late: `Retorno atrasado: ${day}`,
    none: "Sem retorno previsto",
  }[status.kind];
  const silent = needsAnswer(patient, today);
  const detailId = `acompanhamento-${patient.userId}`;

  const weekly = patientWhatsAppUrl(
    patient.whatsapp,
    weeklyMessage(
      patient.name,
      typeof window === "undefined"
        ? ""
        : `${window.location.origin}${assetPath("/paciente")}#evolucao`
    )
  );
  const comeBack = patientWhatsAppUrl(patient.whatsapp, returnMessage(patient.name));
  const chip = "rounded-full px-3 py-1 text-xs font-semibold";
  const action =
    "inline-flex items-center gap-1.5 rounded-full border border-wine-900/25 bg-white px-4 py-2.5 text-xs font-semibold text-wine-900 hover:bg-cream-100";

  return (
    <li className="pnl-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold break-words text-wine-950">{patient.name}</h2>
          <p className="text-xs break-words text-ink-700">
            {[patient.planName, patient.email].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span
            className={cn(
              chip,
              status.kind === "late"
                ? "bg-red-100 text-red-900"
                : status.kind === "none"
                  ? "bg-cream-200 text-ink-900"
                  : "bg-emerald-100 text-emerald-900"
            )}
          >
            {returnLabel}
          </span>
          <span
            className={cn(chip, silent ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900")}
          >
            {patient.lastAnswer
              ? `Respondeu ${daysAgo(daysBetween(patient.lastAnswer, today))}`
              : "Sem resposta recente"}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {weekly && comeBack ? (
          <>
            <a href={weekly} target="_blank" rel="noopener noreferrer" className={action}>
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Pedir resposta da semana
            </a>
            <a href={comeBack} target="_blank" rel="noopener noreferrer" className={action}>
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
              Chamar para o retorno
            </a>
          </>
        ) : (
          <p className="self-center text-xs text-ink-700">Paciente sem WhatsApp cadastrado.</p>
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={detailId}
          className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-4 py-2.5 text-xs font-semibold text-cream-50 hover:bg-wine-800"
        >
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
            aria-hidden="true"
          />
          {open ? "Fechar evolução" : "Ver evolução"}
        </button>
      </div>

      <div id={detailId}>
        {open && <PatientDetail patient={patient} live={live} onChange={onChange} />}
      </div>
    </li>
  );
}

const MEASURE_LABELS: Record<MeasureKey, string> = {
  weightKg: "Peso (kg)",
  waistCm: "Cintura (cm)",
  hipCm: "Quadril (cm)",
};
const NO_MEASURES: Record<MeasureKey, string> = { weightKg: "", waistCm: "", hipCm: "" };

function PatientDetail({
  patient,
  live,
  onChange,
}: {
  patient: FollowUpPatient;
  live: boolean;
  onChange: (change: Partial<FollowUpPatient>) => void;
}) {
  const { userId } = patient;
  const [data, setData] = useState<ProgressData | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [returnOn, setReturnOn] = useState(patient.returnOn ?? "");
  const [date, setDate] = useState(localDay());
  const [measures, setMeasures] = useState(NO_MEASURES);

  useEffect(() => {
    if (!live) {
      setData(loadDemoProgress(userId));
      return;
    }
    let cancelled = false;
    void call(`?userId=${encodeURIComponent(userId)}`).then((r) => {
      if (cancelled) return;
      if (r.ok && r.progress) setData(r.progress);
      else setNotice({ ok: false, text: r.error ?? NETWORK_ERROR });
    });
    return () => {
      cancelled = true;
    };
  }, [live, userId]);

  const saveSettings = async (
    change: { hideWeight?: boolean; returnOn?: string | null },
    okText: string
  ) => {
    if (live) {
      setBusy(true);
      const r = await send("PATCH", { userId, ...change });
      setBusy(false);
      if (!r.ok) {
        setNotice({ ok: false, text: r.error ?? NETWORK_ERROR });
        return;
      }
    } else {
      saveDemoProgress(userId, { ...loadDemoProgress(userId), ...change });
    }
    onChange(change);
    setNotice({ ok: true, text: okText });
  };

  const saveMeasures = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Object.fromEntries(
      MEASURES.map((k) => [k, parseMeasure(k, measures[k])])
    ) as Record<MeasureKey, number | null | "invalid">;
    const wrong = MEASURES.filter((k) => parsed[k] === "invalid");
    if (wrong.length > 0) {
      setNotice({
        ok: false,
        text: `Confira: ${wrong.map((k) => MEASURE_LABELS[k]).join(", ")}.`,
      });
      return;
    }
    if (!date || date > localDay() || MEASURES.every((k) => parsed[k] === null)) {
      setNotice({
        ok: false,
        text: "Informe um dia que já passou (ou hoje) e pelo menos uma medida.",
      });
      return;
    }
    const entry = { date, ...(parsed as Record<MeasureKey, number | null>) };
    let next: ProgressData;
    if (live) {
      setBusy(true);
      const r = await send("POST", { userId, ...entry });
      setBusy(false);
      if (!r.ok || !r.progress) {
        setNotice({ ok: false, text: r.error ?? NETWORK_ERROR });
        return;
      }
      next = r.progress;
    } else {
      const current = loadDemoProgress(userId);
      next = {
        ...current,
        entries: mergeEntries([...current.entries, { ...EMPTY_ENTRY, ...entry }]),
      };
      saveDemoProgress(userId, next);
    }
    setData(next);
    setMeasures(NO_MEASURES);
    setNotice({ ok: true, text: "Medidas salvas." });
  };

  const input =
    "mt-1.5 h-11 w-full min-w-0 rounded-2xl border border-cream-300 bg-white px-4 text-sm text-ink-900 focus:border-wine-900 focus:outline-none";
  const button =
    "inline-flex h-11 items-center gap-1.5 rounded-full border border-wine-900/25 bg-white px-5 text-xs font-semibold text-wine-900 hover:bg-cream-100 disabled:opacity-60";
  const latestNote = data ? [...data.entries].reverse().find((e) => e.note) : undefined;

  return (
    <div className="mt-5 space-y-5 border-t border-cream-200 pt-5">
      {latestNote && (
        <p className="rounded-2xl bg-cream-100 px-4 py-3 text-sm break-words text-ink-900">
          <strong>Recado de {formatDay(latestNote.date, "pt-BR")}:</strong> {latestNote.note}
        </p>
      )}
      {!data ? (
        !notice && (
          <p role="status" className="text-sm text-ink-700">
            Carregando evolução...
          </p>
        )
      ) : data.entries.length > 0 ? (
        <ProgressCharts entries={data.entries} hideWeight={false} locale="pt-BR" />
      ) : (
        <p className="text-sm text-ink-700">
          Nenhum registro ainda. Peça a resposta da semana ou lance as medidas da consulta abaixo.
        </p>
      )}

      <form onSubmit={saveMeasures} noValidate>
        <h3 className="text-sm font-semibold text-wine-950">Lançar medidas da consulta</h3>
        <div className="mt-2 grid grid-cols-2 items-end gap-3 lg:grid-cols-5">
          <label className="text-xs font-semibold text-wine-900">
            Dia
            <input
              type="date"
              value={date}
              max={localDay()}
              onChange={(e) => setDate(e.target.value)}
              className={input}
            />
          </label>
          {MEASURES.map((k) => (
            <label key={k} className="text-xs font-semibold text-wine-900">
              {MEASURE_LABELS[k]}
              <input
                type="text"
                inputMode="decimal"
                maxLength={6}
                value={measures[k]}
                onChange={(e) => setMeasures((m) => ({ ...m, [k]: e.target.value }))}
                className={input}
              />
            </label>
          ))}
          <button type="submit" disabled={busy} className={cn(button, "justify-center")}>
            <Save className="h-4 w-4" aria-hidden="true" />
            Salvar medidas
          </button>
        </div>
      </form>

      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <h3 className="text-sm font-semibold text-wine-950">Próximo retorno</h3>
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <label className="min-w-40 flex-1 text-xs font-semibold text-wine-900">
              Data do retorno
              <input
                type="date"
                value={returnOn}
                onChange={(e) => setReturnOn(e.target.value)}
                className={input}
              />
            </label>
            <button
              type="button"
              disabled={busy || !returnOn || returnOn === patient.returnOn}
              onClick={() => void saveSettings({ returnOn }, "Data do retorno salva.")}
              className={button}
            >
              Salvar data
            </button>
            {patient.returnOn && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setReturnOn("");
                  void saveSettings({ returnOn: null }, "Retorno retirado da lista.");
                }}
                className={button}
              >
                Retorno feito
              </button>
            )}
          </div>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-wine-950">Modo sem peso</h3>
          <label className="mt-2 flex cursor-pointer items-start gap-3 text-sm text-ink-900">
            <input
              type="checkbox"
              checked={patient.hideWeight}
              disabled={busy}
              onChange={(e) =>
                void saveSettings(
                  { hideWeight: e.target.checked },
                  e.target.checked
                    ? "O paciente não vê mais o peso na evolução nem no perfil."
                    : "O paciente voltou a ver o peso."
                )
              }
              className="mt-0.5 h-5 w-5 shrink-0 accent-wine-900"
            />
            <span>
              Esconder o peso deste paciente
              <span className="block text-xs text-ink-700">
                Ele não vê nem informa o peso na evolução e no perfil. Você continua vendo tudo.
              </span>
            </span>
          </label>
        </div>
      </div>

      <p
        role="status"
        className={cn("text-sm font-semibold", notice?.ok ? "text-emerald-900" : "text-red-900")}
      >
        {notice?.text}
      </p>
    </div>
  );
}
