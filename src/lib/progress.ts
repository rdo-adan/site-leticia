import { parseNumericField } from "@/lib/anamnesis-schema";

export type MeasureKey = "weightKg" | "waistCm" | "hipCm";
export type RatingKey = "sleep" | "energy" | "adherence";

/** Um registro por dia. Campo não respondido = null. */
export interface ProgressEntry {
  /** AAAA-MM-DD */
  date: string;
  weightKg: number | null;
  waistCm: number | null;
  hipCm: number | null;
  sleep: number | null;
  energy: number | null;
  adherence: number | null;
  note: string;
}

export interface ProgressData {
  entries: ProgressEntry[];
  hideWeight: boolean;
  returnOn: string | null;
}

export interface FollowUpPatient {
  userId: string;
  name: string;
  email: string;
  whatsapp: string;
  planName: string;
  hideWeight: boolean;
  /** Retorno marcado à mão pela Dra. Letícia. */
  returnOn: string | null;
  /** Dia da próxima consulta já agendada. */
  nextAppointment: string | null;
  /** 30 dias depois da 1ª consulta, quando o plano inclui retorno ainda não agendado. */
  suggestedReturn: string | null;
  /** Último dia em que o paciente respondeu o acompanhamento. */
  lastAnswer: string | null;
}

export const MEASURES: MeasureKey[] = ["weightKg", "waistCm", "hipCm"];
export const RATINGS: RatingKey[] = ["sleep", "energy", "adherence"];
export const MEASURE_LIMITS: Record<MeasureKey, [number, number]> = {
  weightKg: [25, 350],
  waistCm: [40, 250],
  hipCm: [40, 250],
};
export const NOTE_MAX = 500;
/** Depois de tantos dias sem resposta, a Dra. Letícia é lembrada de pedir. */
export const ANSWER_EVERY_DAYS = 8;

export const EMPTY_ENTRY: Omit<ProgressEntry, "date"> = {
  weightKg: null,
  waistCm: null,
  hipCm: null,
  sleep: null,
  energy: null,
  adherence: null,
  note: "",
};

/** Vazio = null; fora do limite = "invalid". */
export function parseMeasure(key: MeasureKey, raw: string): number | null | "invalid" {
  if (!raw.trim()) return null;
  const n = parseNumericField(raw);
  const [min, max] = MEASURE_LIMITS[key];
  return n === null || n < min || n > max ? "invalid" : Math.round(n * 10) / 10;
}

/** Dia no fuso de quem está usando. */
export function localDay(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function isRealDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const d = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(day);
}

/** Junta registros do mesmo dia; o que vem depois completa ou corrige o anterior. */
export function mergeEntries(list: ProgressEntry[]): ProgressEntry[] {
  const byDay = new Map<string, ProgressEntry>();
  for (const entry of list) {
    const current = byDay.get(entry.date) ?? { date: entry.date, ...EMPTY_ENTRY };
    const filled = Object.fromEntries(
      Object.entries(entry).filter(([, v]) => v !== null && v !== "")
    );
    byDay.set(entry.date, { ...current, ...filled });
  }
  return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** O que o paciente pode ver: no modo sem peso, o peso nem sai do servidor. */
export function patientView(data: ProgressData): ProgressData {
  if (!data.hideWeight) return data;
  return { ...data, entries: data.entries.map((e) => ({ ...e, weightKg: null })) };
}

export function lastAnswerDay(entries: ProgressEntry[]): string | null {
  return entries.reduce<string | null>(
    (last, e) =>
      RATINGS.some((k) => e[k] !== null) && (!last || e.date > last) ? e.date : last,
    null
  );
}

export type ReturnStatus =
  | { kind: "booked" | "planned" | "late"; day: string; suggested: boolean }
  | { kind: "none" };

export function returnStatus(p: FollowUpPatient, today: string): ReturnStatus {
  if (p.nextAppointment && p.nextAppointment >= today) {
    return { kind: "booked", day: p.nextAppointment, suggested: false };
  }
  const day = p.returnOn ?? p.suggestedReturn;
  if (!day) return { kind: "none" };
  return { kind: day < today ? "late" : "planned", day, suggested: !p.returnOn };
}

export function needsAnswer(p: FollowUpPatient, today: string): boolean {
  return !p.lastAnswer || daysBetween(p.lastAnswer, today) >= ANSWER_EVERY_DAYS;
}

/** Primeiro os retornos atrasados, depois quem não respondeu, depois a data do retorno. */
export function sortFollowUps(list: FollowUpPatient[], today: string): FollowUpPatient[] {
  const key = (p: FollowUpPatient) => {
    const status = returnStatus(p, today);
    const rank = status.kind === "late" ? 0 : needsAnswer(p, today) ? 1 : 2;
    return `${rank}|${status.kind === "none" ? "9999" : status.day}|${p.name}`;
  };
  return [...list].sort((a, b) => key(a).localeCompare(key(b)));
}

/** Link do WhatsApp do paciente com a mensagem pronta; null sem telefone válido. */
export function patientWhatsAppUrl(phone: string, message: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return null;
  const full = digits.length <= 11 ? `55${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

export function weeklyMessage(name: string, link: string): string {
  return `Oi, ${name.split(" ")[0]}! Como foi a sua semana? Preparei algumas perguntas rápidas sobre sono, disposição e alimentação, leva um minuto: ${link}`;
}

export function returnMessage(name: string): string {
  return `Oi, ${name.split(" ")[0]}! Está na hora do nosso retorno, para vermos como você está e ajustar o plano. Quais dias e horários ficam bons para você?`;
}

// ---------------------------------------------------------------- Demonstração
const DEMO_KEY = "dra-leticia-demo-progress-v1";
/** Paciente fictício usado em /paciente. */
export const DEMO_PATIENT_ID = "pat-demo-1";

function demoSeed(): Record<string, ProgressData> {
  const today = localDay();
  const weeks: Array<[number, number, number, number, number, number, number]> = [
    [37, 68.4, 79, 101, 2, 2, 3],
    [30, 67.9, 78.5, 101, 3, 2, 4],
    [23, 67.6, 78, 100.5, 3, 3, 3],
    [16, 67.1, 77, 100, 4, 4, 4],
    [9, 66.8, 76.5, 100, 3, 4, 4],
  ];
  return {
    [DEMO_PATIENT_ID]: {
      hideWeight: false,
      returnOn: addDays(today, -2),
      entries: weeks.map(([ago, weightKg, waistCm, hipCm, sleep, energy, adherence]) => ({
        date: addDays(today, -ago),
        weightKg,
        waistCm,
        hipCm,
        sleep,
        energy,
        adherence,
        note: "",
      })),
    },
  };
}

function loadDemoAll(): Record<string, ProgressData> {
  try {
    const raw = window.localStorage.getItem(DEMO_KEY);
    if (raw) return JSON.parse(raw) as Record<string, ProgressData>;
  } catch {
    // noop
  }
  return demoSeed();
}

export function loadDemoProgress(id: string): ProgressData {
  return loadDemoAll()[id] ?? { entries: [], hideWeight: false, returnOn: null };
}

export function saveDemoProgress(id: string, data: ProgressData): void {
  try {
    window.localStorage.setItem(DEMO_KEY, JSON.stringify({ ...loadDemoAll(), [id]: data }));
  } catch {
    // noop
  }
}
