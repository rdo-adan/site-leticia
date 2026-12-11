/**
 * Consulta avulsa (fora dos planos LC): tipos, rótulos e conversão das linhas do banco.
 * Pode ser importado no navegador e no servidor (sem segredos aqui).
 */

export type ExtraConsultationStatus =
  | "requested"
  | "approved"
  | "scheduled"
  | "completed"
  | "declined"
  | "cancelled";

export type ExtraConsultationModality = "online" | "presencial";

export interface ExtraConsultationMessage {
  id: string;
  authorRole: "patient" | "admin";
  authorName: string;
  message: string;
  createdAt: string;
}

export interface ExtraConsultation {
  id: string;
  userId: string;
  orderId: string | null;
  status: ExtraConsultationStatus;
  reason: string;
  preferredTimes: string;
  modality: ExtraConsultationModality;
  priceCents: number | null;
  paymentStatus: "pending" | "paid" | "waived";
  paymentUrl: string | null;
  adminMessage: string | null;
  scheduledAt: string | null;
  durationMin: number | null;
  meetingUrl: string | null;
  location: string | null;
  createdAt: string;
  updatedAt: string;
  messages: ExtraConsultationMessage[];
  /** Só no painel da administradora */
  patient?: {
    fullName: string;
    email: string;
    whatsapp: string | null;
  };
}

export const EXTRA_STATUS_LABEL: Record<ExtraConsultationStatus, string> = {
  requested: "Pedido enviado",
  approved: "Aprovada · combinar horário",
  scheduled: "Consulta marcada",
  completed: "Realizada",
  declined: "Não aprovada",
  cancelled: "Cancelada",
};

export const EXTRA_STATUS_STYLE: Record<ExtraConsultationStatus, string> = {
  requested: "bg-amber-100 text-amber-900",
  approved: "bg-sky-100 text-sky-900",
  scheduled: "bg-emerald-100 text-emerald-900",
  completed: "bg-cream-200 text-wine-900",
  declined: "bg-rose-100 text-rose-900",
  cancelled: "bg-cream-100 text-ink-700",
};

/** Estados em que paciente e Dra. ainda conversam no chamado */
export function isExtraConsultationOpen(status: ExtraConsultationStatus): boolean {
  return status === "requested" || status === "approved" || status === "scheduled";
}

export const EXTRA_CONSULTATION_COLUMNS =
  "id, user_id, order_id, status, reason, preferred_times, modality, price_cents, payment_status, payment_url, admin_message, scheduled_at, duration_min, meeting_url, location, created_at, updated_at";

export const EXTRA_MESSAGE_COLUMNS =
  "id, consultation_id, author_role, author_name, message, created_at";

interface ExtraConsultationRow {
  id: string;
  user_id: string;
  order_id: string | null;
  status: ExtraConsultationStatus;
  reason: string;
  preferred_times: string | null;
  modality: ExtraConsultationModality;
  price_cents: number | null;
  payment_status: "pending" | "paid" | "waived";
  payment_url: string | null;
  admin_message: string | null;
  scheduled_at: string | null;
  duration_min: number | null;
  meeting_url: string | null;
  location: string | null;
  created_at: string;
  updated_at: string;
}

interface ExtraMessageRow {
  id: string;
  consultation_id: string;
  author_role: "patient" | "admin";
  author_name: string;
  message: string;
  created_at: string;
}

export function mapExtraConsultationRows(
  rows: ExtraConsultationRow[],
  messageRows: ExtraMessageRow[]
): ExtraConsultation[] {
  const byConsultation = new Map<string, ExtraConsultationMessage[]>();
  for (const m of messageRows) {
    const list = byConsultation.get(m.consultation_id) ?? [];
    list.push({
      id: m.id,
      authorRole: m.author_role,
      authorName: m.author_name,
      message: m.message,
      createdAt: m.created_at,
    });
    byConsultation.set(m.consultation_id, list);
  }
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    orderId: r.order_id,
    status: r.status,
    reason: r.reason,
    preferredTimes: r.preferred_times ?? "",
    modality: r.modality,
    priceCents: r.price_cents,
    paymentStatus: r.payment_status,
    paymentUrl: r.payment_url,
    adminMessage: r.admin_message,
    scheduledAt: r.scheduled_at,
    durationMin: r.duration_min,
    meetingUrl: r.meeting_url,
    location: r.location,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    messages: byConsultation.get(r.id) ?? [],
  }));
}

/** No servidor (e-mails) passe timeZone "America/Belem" para não sair em UTC. */
export function formatConsultationDate(iso: string | null, timeZone?: string): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    ...(timeZone ? { timeZone } : {}),
  });
}

/** Link externo seguro (só http/https) para exibir como botão */
export function safeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}
