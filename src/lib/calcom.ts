export type SchedulablePlanSlug = "lc30" | "lc60";

export interface PatientAppointmentView {
  id: string;
  consultationNumber: number;
  status: "pending_schedule" | "scheduled" | "completed" | "rescheduled" | "cancelled";
  scheduledAt: string | null;
  meetingUrl: string | null;
  calBookingUid: string | null;
}

function normalizeCalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed.replace(/\/$/, "");
  }
  return `https://cal.com/${trimmed.replace(/^\/+/, "").replace(/\/$/, "")}`;
}

/** Aceita só endereço https do Cal.com: o link abre dentro da Área do Paciente. */
export function parseCalLink(raw: string | undefined): string | null {
  try {
    const url = new URL(raw?.trim() ?? "");
    const isCal = url.hostname === "cal.com" || url.hostname.endsWith(".cal.com");
    return url.protocol === "https:" && isCal ? url.toString().replace(/\/$/, "") : null;
  } catch {
    return null;
  }
}

/** Link de agendamento do plano: primeiro o do servidor, depois o salvo no painel. */
export function getCalEventBaseUrl(
  planSlug: SchedulablePlanSlug,
  settings?: { calLc30Url?: string; calLc60Url?: string } | null
): string | null {
  return planSlug === "lc30"
    ? (normalizeCalUrl(process.env.NEXT_PUBLIC_CAL_LC30_URL) ?? parseCalLink(settings?.calLc30Url))
    : (normalizeCalUrl(process.env.NEXT_PUBLIC_CAL_LC60_URL) ?? parseCalLink(settings?.calLc60Url));
}

/** Página do Cal.com que muda o horário de uma reserva já feita (sem criar outra). */
export function buildCalRescheduleUrl(baseUrl: string, bookingUid: string): string {
  return `${new URL(baseUrl).origin}/reschedule/${encodeURIComponent(bookingUid)}`;
}

export interface CalBookingLinkParams {
  baseUrl: string;
  planSlug: SchedulablePlanSlug;
  orderId: string;
  consultationNumber: number;
  name: string;
  email: string;
  embed?: boolean;
}

export function buildCalBookingUrl(params: CalBookingLinkParams): string {
  const url = new URL(params.baseUrl);
  if (params.name.trim()) url.searchParams.set("name", params.name.trim());
  if (params.email.trim()) url.searchParams.set("email", params.email.trim());
  url.searchParams.set("metadata[orderId]", params.orderId);
  url.searchParams.set(
    "metadata[consultationNumber]",
    String(params.consultationNumber)
  );
  url.searchParams.set("metadata[planSlug]", params.planSlug);

  if (params.embed) {
    url.searchParams.set("embed", "true");
    url.searchParams.set("layout", "month_view");
    url.searchParams.set("theme", "light");
  }

  return url.toString();
}

/**
 * Gera próximos dias úteis e horários disponíveis para o Modo Demonstração
 * (site sem Supabase). No site real, sem Cal.com, o horário é combinado pelo WhatsApp.
 */
export function getDemoUpcomingDays(count = 6): Date[] {
  const result: Date[] = [];
  const cursor = new Date();
  cursor.setHours(9, 0, 0, 0);
  cursor.setDate(cursor.getDate() + 1);

  while (result.length < count) {
    const dow = cursor.getDay();
    if (dow !== 0) {
      // Segunda a Sábado
      result.push(new Date(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return result;
}

export const DEMO_TIME_SLOTS = [
  "08:30",
  "10:00",
  "14:00",
  "15:30",
  "17:00",
  "19:00",
] as const;
