interface DeliveryInput {
  clinicalStatus: string;
  /** Prazo gravado no envio do questionário (Start Nutri, sem consulta). */
  storedDueAt: string | null;
  appointments: Array<{ status: string; scheduled_at: string | null }>;
}

const HOUR_MS = 60 * 60 * 1000;
/** Consulta de até 60 min + as 48 horas prometidas no site. */
const AFTER_CONSULTATION_MS = 49 * HOUR_MS;

/**
 * Data limite para entregar o plano, ou null quando nada está pendente.
 * LC30/LC60: 48 horas depois da consulta que já aconteceu (ou da próxima marcada).
 * Start Nutri: o prazo calculado quando a paciente enviou o questionário.
 */
export function resolveDeliveryDue(input: DeliveryInput, now = Date.now()): string | null {
  if (!["awaiting_anamnesis", "awaiting_schedule", "in_preparation"].includes(input.clinicalStatus)) {
    return null;
  }
  const starts = input.appointments
    .filter((a) => a.scheduled_at && ["scheduled", "completed"].includes(a.status))
    .map((a) => new Date(a.scheduled_at as string).getTime())
    .sort((a, b) => a - b);
  const start = starts.filter((t) => t <= now).at(-1) ?? starts[0];
  if (start === undefined) return input.storedDueAt;
  return new Date(start + AFTER_CONSULTATION_MS).toISOString();
}
