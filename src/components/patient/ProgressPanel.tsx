"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { type ProgressErrorCode, type ProgressState } from "@/components/patient/useProgress";
import { formatDay, ProgressCharts } from "@/components/progress/ProgressCharts";
import { type Locale } from "@/lib/i18n/context";
import {
  lastAnswerDay,
  localDay,
  MEASURES,
  NOTE_MAX,
  parseMeasure,
  RATINGS,
  type MeasureKey,
  type ProgressData,
  type RatingKey,
} from "@/lib/progress";
import { cn } from "@/lib/utils";

const COPY: Record<
  Locale,
  {
    formTitle: string;
    formHint: string;
    lastAnswer: (day: string) => string;
    ratings: Record<RatingKey, { question: string; low: string; high: string }>;
    measuresTitle: string;
    measuresHint: string;
    measures: Record<MeasureKey, string>;
    invalidMeasure: string;
    note: string;
    noteHint: string;
    send: string;
    sending: string;
    sent: string;
    again: string;
    missing: string;
    chartsTitle: string;
    empty: string;
    returnOn: (day: string) => string;
    loading: string;
    retry: string;
    errors: Record<ProgressErrorCode, string>;
  }
> = {
  "pt-BR": {
    formTitle: "Como foi a sua semana?",
    formHint: "Leva um minuto. Só a Dra. Letícia vê suas respostas.",
    lastAnswer: (day) => `Última resposta: ${day}.`,
    ratings: {
      sleep: { question: "Como você dormiu?", low: "Muito mal", high: "Muito bem" },
      energy: { question: "Como foi sua disposição?", low: "Muito baixa", high: "Muito boa" },
      adherence: { question: "Quanto você conseguiu seguir o plano?", low: "Quase nada", high: "Quase tudo" },
    },
    measuresTitle: "Medidas (opcional)",
    measuresHint: "Preencha só se você mediu nesta semana.",
    measures: { weightKg: "Peso (kg)", waistCm: "Cintura (cm)", hipCm: "Quadril (cm)" },
    invalidMeasure: "Confira este valor.",
    note: "Quer contar algo? (opcional)",
    noteHint: "Uma dificuldade, uma conquista, um sintoma...",
    send: "Enviar para a Dra. Letícia",
    sending: "Enviando...",
    sent: "Resposta enviada. Obrigada por contar como foi!",
    again: "Corrigir a resposta de hoje",
    missing: "Responda às três perguntas para enviar.",
    chartsTitle: "Sua evolução",
    empty: "Seus gráficos aparecem aqui depois da primeira resposta.",
    returnOn: (day) => `Retorno previsto: ${day}. A Dra. Letícia combina o horário com você.`,
    loading: "Carregando sua evolução...",
    retry: "Tentar de novo",
    errors: {
      auth: "Sua sessão expirou. Entre de novo para enviar.",
      invalid: "Confira os valores informados.",
      rate: "Muitas tentativas seguidas. Aguarde um minuto.",
      network: "Sem conexão. Nada foi enviado; tente de novo em instantes.",
      unavailable: "O acompanhamento ainda não está disponível. Fale com a Dra. Letícia pelo WhatsApp.",
      server: "Não foi possível concluir agora. Tente de novo em instantes.",
    },
  },
  "en-US": {
    formTitle: "How was your week?",
    formHint: "It takes one minute. Only Dr. Letícia sees your answers.",
    lastAnswer: (day) => `Last answer: ${day}.`,
    ratings: {
      sleep: { question: "How did you sleep?", low: "Very badly", high: "Very well" },
      energy: { question: "How was your energy?", low: "Very low", high: "Very good" },
      adherence: { question: "How much of the plan could you follow?", low: "Almost none", high: "Almost all" },
    },
    measuresTitle: "Measurements (optional)",
    measuresHint: "Fill in only what you measured this week.",
    measures: { weightKg: "Weight (kg)", waistCm: "Waist (cm)", hipCm: "Hip (cm)" },
    invalidMeasure: "Check this value.",
    note: "Anything to share? (optional)",
    noteHint: "A difficulty, a win, a symptom...",
    send: "Send to Dr. Letícia",
    sending: "Sending...",
    sent: "Answer sent. Thank you for sharing!",
    again: "Correct today's answer",
    missing: "Answer the three questions to send.",
    chartsTitle: "Your progress",
    empty: "Your charts appear here after your first answer.",
    returnOn: (day) => `Expected follow-up: ${day}. Dr. Letícia will arrange the time with you.`,
    loading: "Loading your progress...",
    retry: "Try again",
    errors: {
      auth: "Your session expired. Sign in again to send.",
      invalid: "Check the values you entered.",
      rate: "Too many attempts. Wait a minute.",
      network: "No connection. Nothing was sent; try again shortly.",
      unavailable: "Progress tracking isn't available yet. Message Dr. Letícia on WhatsApp.",
      server: "We couldn't finish that now. Try again shortly.",
    },
  },
  "es-ES": {
    formTitle: "¿Cómo fue tu semana?",
    formHint: "Toma un minuto. Solo la Dra. Letícia ve tus respuestas.",
    lastAnswer: (day) => `Última respuesta: ${day}.`,
    ratings: {
      sleep: { question: "¿Cómo dormiste?", low: "Muy mal", high: "Muy bien" },
      energy: { question: "¿Cómo estuvo tu energía?", low: "Muy baja", high: "Muy buena" },
      adherence: { question: "¿Cuánto pudiste seguir el plan?", low: "Casi nada", high: "Casi todo" },
    },
    measuresTitle: "Medidas (opcional)",
    measuresHint: "Rellena solo lo que mediste esta semana.",
    measures: { weightKg: "Peso (kg)", waistCm: "Cintura (cm)", hipCm: "Cadera (cm)" },
    invalidMeasure: "Revisa este valor.",
    note: "¿Quieres contar algo? (opcional)",
    noteHint: "Una dificultad, un logro, un síntoma...",
    send: "Enviar a la Dra. Letícia",
    sending: "Enviando...",
    sent: "Respuesta enviada. ¡Gracias por contarlo!",
    again: "Corregir la respuesta de hoy",
    missing: "Responde a las tres preguntas para enviar.",
    chartsTitle: "Tu evolución",
    empty: "Tus gráficos aparecen aquí después de la primera respuesta.",
    returnOn: (day) => `Revisión prevista: ${day}. La Dra. Letícia acordará la hora contigo.`,
    loading: "Cargando tu evolución...",
    retry: "Intentar de nuevo",
    errors: {
      auth: "Tu sesión caducó. Vuelve a entrar para enviar.",
      invalid: "Revisa los valores indicados.",
      rate: "Demasiados intentos. Espera un minuto.",
      network: "Sin conexión. No se envió nada; inténtalo de nuevo en unos instantes.",
      unavailable: "El seguimiento aún no está disponible. Escribe a la Dra. Letícia por WhatsApp.",
      server: "No se pudo completar ahora. Inténtalo de nuevo en unos instantes.",
    },
  },
};

/** Seção "Evolução": resposta semanal curta e gráficos do paciente. */
export function ProgressPanel({ state, locale }: { state: ProgressState; locale: Locale }) {
  const ui = COPY[locale];
  const { data, loadError } = state;

  if (!data) {
    return (
      <div className="pnl-card p-6 text-sm text-ink-700">
        {loadError ? (
          <>
            <p role="alert">{ui.errors[loadError]}</p>
            <button
              type="button"
              onClick={() => void state.reload()}
              className="mt-4 rounded-full bg-wine-900 px-5 py-2.5 text-xs font-semibold text-cream-50 hover:bg-wine-800"
            >
              {ui.retry}
            </button>
          </>
        ) : (
          <p role="status">{ui.loading}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <CheckInForm data={data} save={state.save} locale={locale} />
      <section className="pnl-card p-6 sm:p-7">
        <h2 className="text-base font-semibold text-wine-950">{ui.chartsTitle}</h2>
        {data.returnOn && data.returnOn >= localDay() && (
          <p className="mt-1 text-xs text-ink-700">
            {ui.returnOn(formatDay(data.returnOn, locale))}
          </p>
        )}
        <div className="mt-4">
          {data.entries.length > 0 ? (
            <ProgressCharts entries={data.entries} hideWeight={data.hideWeight} locale={locale} />
          ) : (
            <p className="text-sm text-ink-700">{ui.empty}</p>
          )}
        </div>
      </section>
    </div>
  );
}

function CheckInForm({
  data,
  save,
  locale,
}: {
  data: ProgressData;
  save: ProgressState["save"];
  locale: Locale;
}) {
  const ui = COPY[locale];
  const answered = lastAnswerDay(data.entries);
  const [editing, setEditing] = useState(answered !== localDay());
  const [ratings, setRatings] = useState<Partial<Record<RatingKey, number>>>({});
  const [measures, setMeasures] = useState<Record<MeasureKey, string>>({
    weightKg: "",
    waistCm: "",
    hipCm: "",
  });
  const [note, setNote] = useState("");
  const [wrong, setWrong] = useState<MeasureKey[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fields = MEASURES.filter((m) => !(data.hideWeight && m === "weightKg"));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing = RATINGS.find((k) => !ratings[k]);
    if (missing) {
      setError(ui.missing);
      document.getElementById(`evolucao-${missing}-1`)?.focus();
      return;
    }
    const parsed = Object.fromEntries(
      MEASURES.map((k) => [k, fields.includes(k) ? parseMeasure(k, measures[k]) : null])
    ) as Record<MeasureKey, number | null | "invalid">;
    const invalid = MEASURES.filter((k) => parsed[k] === "invalid");
    setWrong(invalid);
    if (invalid.length > 0) {
      setError(ui.errors.invalid);
      document.getElementById(`evolucao-${invalid[0]}`)?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    const code = await save({
      date: localDay(),
      ...(parsed as Record<MeasureKey, number | null>),
      sleep: ratings.sleep!,
      energy: ratings.energy!,
      adherence: ratings.adherence!,
      note: note.trim(),
    });
    setBusy(false);
    if (code) setError(ui.errors[code]);
    else setEditing(false);
  };

  if (!editing) {
    return (
      <section className="pnl-card flex flex-wrap items-center gap-x-4 gap-y-3 p-6 sm:p-7">
        <p role="status" className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          {ui.sent}
        </p>
        <button
          type="button"
          onClick={() => {
            const today = data.entries.find((e) => e.date === localDay());
            if (today) {
              setRatings({
                sleep: today.sleep ?? undefined,
                energy: today.energy ?? undefined,
                adherence: today.adherence ?? undefined,
              });
              const text = (n: number | null) => (n === null ? "" : n.toLocaleString(locale));
              setMeasures({
                weightKg: text(today.weightKg),
                waistCm: text(today.waistCm),
                hipCm: text(today.hipCm),
              });
              setNote(today.note);
            }
            setEditing(true);
          }}
          className="rounded-full border border-wine-900/25 bg-white px-5 py-2.5 text-xs font-semibold text-wine-900 hover:bg-cream-100"
        >
          {ui.again}
        </button>
      </section>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="pnl-card space-y-6 p-6 sm:p-7">
      <div>
        <h2 className="text-base font-semibold text-wine-950">{ui.formTitle}</h2>
        <p className="mt-1 text-xs text-ink-700">
          {ui.formHint} {answered && ui.lastAnswer(formatDay(answered, locale))}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {RATINGS.map((key) => (
          <fieldset key={key} className="min-w-0">
            <legend className="text-sm font-semibold text-wine-900">{ui.ratings[key].question}</legend>
            <div className="mt-2.5 flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="relative flex-1">
                  <input
                    id={`evolucao-${key}-${n}`}
                    type="radio"
                    name={`evolucao-${key}`}
                    value={n}
                    checked={ratings[key] === n}
                    onChange={() => {
                      setRatings((r) => ({ ...r, [key]: n }));
                      setError(null);
                    }}
                    aria-label={
                      n === 1
                        ? `1, ${ui.ratings[key].low}`
                        : n === 5
                          ? `5, ${ui.ratings[key].high}`
                          : String(n)
                    }
                    className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                  <span
                    aria-hidden="true"
                    className="flex h-11 items-center justify-center rounded-xl border border-cream-300 bg-white text-sm font-semibold text-wine-900 peer-checked:border-wine-900 peer-checked:bg-wine-900 peer-checked:text-cream-50 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-wine-900"
                  >
                    {n}
                  </span>
                </label>
              ))}
            </div>
            <div aria-hidden="true" className="mt-1.5 flex justify-between text-[11px] text-ink-700">
              <span>{ui.ratings[key].low}</span>
              <span>{ui.ratings[key].high}</span>
            </div>
          </fieldset>
        ))}
      </div>

      <div>
        <h3 className="text-sm font-semibold text-wine-900">{ui.measuresTitle}</h3>
        <p className="text-xs text-ink-700">{ui.measuresHint}</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          {fields.map((key) => {
            const id = `evolucao-${key}`;
            const bad = wrong.includes(key);
            return (
              <div key={key}>
                <label htmlFor={id} className="text-xs font-semibold text-wine-900">
                  {ui.measures[key]}
                </label>
                <input
                  id={id}
                  type="text"
                  inputMode="decimal"
                  maxLength={6}
                  value={measures[key]}
                  onChange={(e) => {
                    setMeasures((m) => ({ ...m, [key]: e.target.value }));
                    setWrong((list) => list.filter((k) => k !== key));
                    setError(null);
                  }}
                  aria-invalid={bad || undefined}
                  aria-describedby={bad ? `${id}-erro` : undefined}
                  className={cn(
                    "mt-1.5 h-11 w-full rounded-2xl border bg-white px-4 text-sm text-ink-900 focus:border-wine-900 focus:outline-none",
                    bad ? "border-red-700" : "border-cream-300"
                  )}
                />
                {bad && (
                  <p id={`${id}-erro`} className="mt-1 text-xs font-medium text-red-800">
                    {ui.invalidMeasure}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <label htmlFor="evolucao-nota" className="text-sm font-semibold text-wine-900">
          {ui.note}
        </label>
        <textarea
          id="evolucao-nota"
          rows={3}
          maxLength={NOTE_MAX}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={ui.noteHint}
          className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-white px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-7 py-3 text-sm font-semibold text-cream-50 shadow-soft hover:bg-wine-800 disabled:opacity-60"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          {busy ? ui.sending : ui.send}
        </button>
        <p role="alert" className="text-sm font-semibold text-red-900">
          {error}
        </p>
      </div>
    </form>
  );
}
