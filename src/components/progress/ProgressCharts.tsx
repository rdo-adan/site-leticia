"use client";

import { useState } from "react";
import { type Locale } from "@/lib/i18n/context";
import {
  MEASURES,
  RATINGS,
  type MeasureKey,
  type ProgressEntry,
  type RatingKey,
} from "@/lib/progress";

type Metric = MeasureKey | RatingKey;

const COPY: Record<
  Locale,
  {
    names: Record<Metric, string>;
    since: (delta: string, day: string) => string;
    same: (day: string) => string;
    single: string;
    table: string;
    date: string;
    note: string;
    chart: (name: string, first: string, last: string) => string;
  }
> = {
  "pt-BR": {
    names: {
      weightKg: "Peso",
      waistCm: "Cintura",
      hipCm: "Quadril",
      sleep: "Sono",
      energy: "Disposição",
      adherence: "Alimentação no plano",
    },
    since: (delta, day) => `${delta} desde ${day}`,
    same: (day) => `Igual a ${day}`,
    single: "O gráfico aparece a partir do segundo registro.",
    table: "Ver todos os registros",
    date: "Dia",
    note: "Observação",
    chart: (name, first, last) => `Gráfico de ${name}: de ${first} para ${last}.`,
  },
  "en-US": {
    names: {
      weightKg: "Weight",
      waistCm: "Waist",
      hipCm: "Hip",
      sleep: "Sleep",
      energy: "Energy",
      adherence: "Eating on plan",
    },
    since: (delta, day) => `${delta} since ${day}`,
    same: (day) => `Same as ${day}`,
    single: "The chart appears after your second entry.",
    table: "See all entries",
    date: "Day",
    note: "Note",
    chart: (name, first, last) => `${name} chart: from ${first} to ${last}.`,
  },
  "es-ES": {
    names: {
      weightKg: "Peso",
      waistCm: "Cintura",
      hipCm: "Cadera",
      sleep: "Sueño",
      energy: "Energía",
      adherence: "Alimentación según el plan",
    },
    since: (delta, day) => `${delta} desde ${day}`,
    same: (day) => `Igual que ${day}`,
    single: "El gráfico aparece a partir del segundo registro.",
    table: "Ver todos los registros",
    date: "Día",
    note: "Observación",
    chart: (name, first, last) => `Gráfico de ${name}: de ${first} a ${last}.`,
  },
};

const isMeasure = (m: Metric): m is MeasureKey => (MEASURES as Metric[]).includes(m);

export function formatDay(day: string, locale: Locale): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(locale, {
    timeZone: "UTC",
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
}

function formatValue(metric: Metric, value: number, locale: Locale): string {
  if (!isMeasure(metric)) return `${value}/5`;
  return `${value.toLocaleString(locale)} ${metric === "weightKg" ? "kg" : "cm"}`;
}

/** Evolução em gráficos pequenos, um por medida. Medida sem registro não aparece. */
export function ProgressCharts({
  entries,
  hideWeight,
  locale,
}: {
  entries: ProgressEntry[];
  hideWeight: boolean;
  locale: Locale;
}) {
  const ui = COPY[locale];
  const metrics = ([...MEASURES, ...RATINGS] as Metric[]).filter(
    (m) => !(hideWeight && m === "weightKg") && entries.some((e) => e[m] !== null)
  );
  if (metrics.length === 0) return null;
  const hasNotes = entries.some((e) => e.note);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map((m) => (
          <MetricChart key={m} metric={m} entries={entries} locale={locale} />
        ))}
      </div>
      <details className="rounded-2xl border border-cream-300 bg-white p-4">
        <summary className="cursor-pointer text-xs font-semibold text-wine-900">{ui.table}</summary>
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label={ui.table}>
          <table className="w-full min-w-[36rem] text-left text-xs text-ink-900 tabular-nums">
            <thead>
              <tr className="text-ink-700">
                <th scope="col" className="py-1.5 pr-3 font-semibold">{ui.date}</th>
                {metrics.map((m) => (
                  <th key={m} scope="col" className="py-1.5 pr-3 font-semibold">{ui.names[m]}</th>
                ))}
                {hasNotes && <th scope="col" className="py-1.5 font-semibold">{ui.note}</th>}
              </tr>
            </thead>
            <tbody>
              {[...entries].reverse().map((e) => (
                <tr key={e.date} className="border-t border-cream-200 align-top">
                  <th scope="row" className="py-1.5 pr-3 font-medium whitespace-nowrap">
                    {formatDay(e.date, locale)}
                  </th>
                  {metrics.map((m) => (
                    <td key={m} className="py-1.5 pr-3 whitespace-nowrap">
                      {e[m] === null ? "–" : formatValue(m, e[m], locale)}
                    </td>
                  ))}
                  {hasNotes && <td className="min-w-40 py-1.5 break-words">{e.note}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function MetricChart({
  metric,
  entries,
  locale,
}: {
  metric: Metric;
  entries: ProgressEntry[];
  locale: Locale;
}) {
  const ui = COPY[locale];
  const [active, setActive] = useState<number | null>(null);
  const data = entries.flatMap((e) => {
    const value = e[metric];
    return value === null ? [] : [{ date: e.date, value, time: Date.parse(e.date) }];
  });
  const first = data[0];
  const last = data[data.length - 1];
  const show = (value: number) => formatValue(metric, value, locale);

  // Notas usam sempre 1 a 5; medidas têm folga mínima para não exagerar variações pequenas.
  let min = 1;
  let max = 5;
  if (isMeasure(metric)) {
    const values = data.map((d) => d.value);
    const low = Math.min(...values);
    const high = Math.max(...values);
    const pad = Math.max(1, (6 - (high - low)) / 2);
    min = Math.floor(low - pad);
    max = Math.ceil(high + pad);
  }
  const points = data.map((d) => ({
    ...d,
    x: last.time === first.time ? 50 : ((d.time - first.time) / (last.time - first.time)) * 100,
    y: 100 - ((d.value - min) / (max - min)) * 100,
  }));

  const delta = Math.round((last.value - first.value) * 10) / 10;
  const firstDay = formatDay(first.date, locale);
  const unit = isMeasure(metric) ? (metric === "weightKg" ? " kg" : " cm") : "";
  const change =
    delta === 0
      ? ui.same(firstDay)
      : ui.since(
          `${delta > 0 ? "+" : "−"}${Math.abs(delta).toLocaleString(locale)}${unit}`,
          firstDay
        );
  const hovered = active === null ? null : points[active];

  return (
    <figure className="min-w-0 rounded-2xl border border-cream-300 bg-white p-4">
      <figcaption>
        <span className="block text-xs font-semibold text-ink-700">{ui.names[metric]}</span>
        <span className="block text-xl font-semibold text-wine-950">{show(last.value)}</span>
        <span className="block text-xs text-ink-700">{data.length > 1 ? change : ui.single}</span>
      </figcaption>
      {data.length > 1 && (
        <div className="mt-4 flex gap-2">
          <div
            aria-hidden="true"
            className="flex h-28 flex-col justify-between text-right text-[11px] leading-none text-ink-700 tabular-nums"
          >
            <span>{max}</span>
            <span>{min}</span>
          </div>
          <div className="min-w-0 flex-1 px-1.5">
            <div
              role="img"
              aria-label={ui.chart(ui.names[metric], show(first.value), show(last.value))}
              className="relative h-28 touch-pan-y"
              onPointerMove={(e) => {
                const box = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - box.left) / box.width) * 100;
                let nearest = 0;
                points.forEach((p, i) => {
                  if (Math.abs(p.x - x) < Math.abs(points[nearest].x - x)) nearest = i;
                });
                setActive(nearest);
              }}
              onPointerLeave={() => setActive(null)}
            >
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full overflow-visible"
                aria-hidden="true"
              >
                {[0, 50, 100].map((y) => (
                  <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="#f0dcd8" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                ))}
                {hovered && (
                  <line x1={hovered.x} x2={hovered.x} y1="0" y2="100" stroke="#b98a8f" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                )}
                <polyline
                  points={points.map((p) => `${p.x},${p.y}`).join(" ")}
                  fill="none"
                  stroke="#871636"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              {points.map((p, i) => (
                <span
                  key={p.date}
                  aria-hidden="true"
                  className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#871636] ring-2 ring-white"
                  style={{ left: `${p.x}%`, top: `${p.y}%`, scale: active === i ? "1.4" : undefined }}
                />
              ))}
              {hovered && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-3 z-10 rounded-lg bg-wine-950 px-2 py-1 text-[11px] whitespace-nowrap text-cream-50"
                  style={{ left: `${hovered.x}%`, transform: `translate(-${hovered.x}%, -100%)` }}
                >
                  <strong>{show(hovered.value)}</strong> · {formatDay(hovered.date, locale)}
                </span>
              )}
            </div>
            <div aria-hidden="true" className="mt-2 flex justify-between text-[11px] text-ink-700 tabular-nums">
              <span>{firstDay}</span>
              <span>{formatDay(last.date, locale)}</span>
            </div>
          </div>
        </div>
      )}
    </figure>
  );
}
