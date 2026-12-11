"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  CalendarClock,
  Check,
  MessageCircle,
  RefreshCw,
  Send,
  X,
} from "lucide-react";
import {
  EXTRA_STATUS_LABEL,
  EXTRA_STATUS_STYLE,
  formatConsultationDate,
  isExtraConsultationOpen,
  type ExtraConsultation,
} from "@/lib/extra-consultations";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { cn, formatBRL } from "@/lib/utils";

interface AdminExtraConsultationsProps {
  onFlashSuccess: (msg: string) => void;
  onFlashError: (msg: string) => void;
  onOpenCountChange?: (count: number) => void;
}

function parseBRLToCents(raw: string): number | null {
  const clean = raw.replace(/[^\d,.]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  if (!clean) return null;
  const value = Number(clean);
  return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) : null;
}

function toLocalInputValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface CardDraft {
  price: string;
  paymentUrl: string;
  adminMessage: string;
  when: string;
  duration: string;
  modality: "online" | "presencial";
  meetingUrl: string;
  location: string;
  reply: string;
}

function draftFrom(c: ExtraConsultation): CardDraft {
  return {
    price: c.priceCents !== null ? (c.priceCents / 100).toFixed(2).replace(".", ",") : "",
    paymentUrl: c.paymentUrl ?? "",
    adminMessage: "",
    when: toLocalInputValue(c.scheduledAt),
    duration: String(c.durationMin ?? 60),
    modality: c.modality,
    meetingUrl: c.meetingUrl ?? "",
    location: c.location ?? "",
    reply: "",
  };
}

/**
 * Chamados de consulta avulsa: aprovar com valor, conversar, registrar o horário.
 * O paciente vê o resultado só para leitura na Área do Paciente.
 */
export function AdminExtraConsultations({
  onFlashSuccess,
  onFlashError,
  onOpenCountChange,
}: AdminExtraConsultationsProps) {
  const [liveMode] = useState(() => isSupabaseConfigured());
  const [items, setItems] = useState<ExtraConsultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"open" | "all">("open");
  const [drafts, setDrafts] = useState<Record<string, CardDraft>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!liveMode) {
      setLoading(false);
      return;
    }
    const res = await fetch("/api/admin/extra-consultations").catch(() => null);
    if (res?.ok) {
      const data = (await res.json()) as { consultations?: ExtraConsultation[] };
      const list = data.consultations ?? [];
      setItems(list);
      setDrafts((prev) => {
        const next = { ...prev };
        for (const c of list) if (!next[c.id]) next[c.id] = draftFrom(c);
        return next;
      });
    }
    setLoading(false);
  }, [liveMode]);

  useEffect(() => {
    load();
    if (!liveMode) return;
    const supabase = createClient();
    if (!supabase) return;
    const channel = supabase
      .channel("admin-extra-consultations")
      .on("postgres_changes", { event: "*", schema: "public", table: "extra_consultations" }, () => load())
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "extra_consultation_messages" },
        () => load()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [liveMode, load]);

  const requestedCount = items.filter((c) => c.status === "requested").length;
  useEffect(() => {
    onOpenCountChange?.(requestedCount);
  }, [requestedCount, onOpenCountChange]);

  const visible = useMemo(
    () => (filter === "open" ? items.filter((c) => isExtraConsultationOpen(c.status)) : items),
    [items, filter]
  );

  const setDraft = (id: string, patch: Partial<CardDraft>) =>
    setDrafts((prev) => ({ ...prev, [id]: { ...(prev[id] ?? ({} as CardDraft)), ...patch } }));

  const patch = async (body: Record<string, unknown>, successMsg: string) => {
    setBusyId(String(body.id));
    const res = await fetch("/api/admin/extra-consultations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    setBusyId(null);
    const data = res ? ((await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; consultation?: ExtraConsultation }) : {};
    if (res?.ok && data.consultation) {
      setItems((prev) =>
        prev.map((c) => (c.id === data.consultation!.id ? { ...c, ...data.consultation!, messages: c.messages, patient: c.patient } : c))
      );
      setDraft(String(body.id), { adminMessage: "" });
      onFlashSuccess(successMsg);
    } else {
      onFlashError(data.error || "Não foi possível salvar.");
    }
  };

  const approve = (c: ExtraConsultation) => {
    const d = drafts[c.id];
    const cents = parseBRLToCents(d?.price ?? "");
    if (cents === null) {
      onFlashError("Informe o valor da consulta (ex.: 250,00).");
      return;
    }
    patch(
      { action: "approve", id: c.id, priceCents: cents, paymentUrl: d.paymentUrl, adminMessage: d.adminMessage },
      "Consulta aprovada. O paciente foi avisado por e-mail."
    );
  };

  const schedule = (c: ExtraConsultation) => {
    const d = drafts[c.id];
    if (!d?.when) {
      onFlashError("Escolha a data e o horário combinados.");
      return;
    }
    const cents = parseBRLToCents(d.price);
    patch(
      {
        action: "schedule",
        id: c.id,
        scheduledAt: new Date(d.when).toISOString(),
        durationMin: Math.min(240, Math.max(15, Number(d.duration) || 60)),
        modality: d.modality,
        meetingUrl: d.meetingUrl,
        location: d.location,
        ...(cents !== null ? { priceCents: cents } : {}),
        adminMessage: d.adminMessage,
      },
      "Horário registrado. O paciente já vê no painel dele."
    );
  };

  const reply = async (c: ExtraConsultation) => {
    const text = drafts[c.id]?.reply?.trim();
    if (!text) return;
    setBusyId(c.id);
    const res = await fetch("/api/admin/extra-consultations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consultationId: c.id, message: text }),
    }).catch(() => null);
    setBusyId(null);
    const data = res ? ((await res.json().catch(() => ({}))) as { message?: ExtraConsultation["messages"][number]; error?: string }) : {};
    if (res?.ok && data.message) {
      setItems((prev) =>
        prev.map((x) => (x.id === c.id ? { ...x, messages: [...x.messages, data.message!] } : x))
      );
      setDraft(c.id, { reply: "" });
    } else {
      onFlashError(data.error || "Não foi possível enviar a mensagem.");
    }
  };

  const inputCls =
    "w-full rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs text-ink-900 focus:border-wine-900 focus:outline-none";

  return (
    <div className="rounded-[30px] bg-white p-6 shadow-card sm:p-9">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-3xl font-medium text-wine-900">Consultas avulsas</h2>
          <p className="mt-1 max-w-2xl text-xs text-ink-700">
            Pedidos de consulta fora das incluídas nos planos. Aprove informando o valor,
            combine o dia pela conversa e registre o horário: o paciente vê tudo no painel
            dele, sem poder alterar.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(["open", "all"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full px-4 py-2 font-sans text-[10.5px] font-semibold uppercase",
                filter === f ? "bg-wine-900 text-cream-50" : "bg-cream-100 text-wine-900"
              )}
            >
              {f === "open" ? "Em aberto" : "Todos"}
            </button>
          ))}
          <button
            type="button"
            onClick={() => load()}
            aria-label="Atualizar"
            className="rounded-full bg-cream-100 p-2 text-wine-900 hover:bg-cream-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {!liveMode && (
        <p className="mt-6 rounded-2xl bg-cream-50 p-4 text-xs text-ink-700">
          Disponível com o Supabase conectado (rode a migration 0011_consulta_avulsa.sql).
        </p>
      )}
      {loading && liveMode && <p className="mt-6 text-xs text-ink-500">Carregando...</p>}
      {!loading && liveMode && visible.length === 0 && (
        <p className="mt-6 rounded-2xl bg-cream-50 p-4 text-xs text-ink-700">
          Nenhum pedido {filter === "open" ? "em aberto" : "ainda"}.
        </p>
      )}

      <div className="mt-6 space-y-5">
        {visible.map((c) => {
          const d = drafts[c.id] ?? draftFrom(c);
          const busy = busyId === c.id;
          const wa = c.patient?.whatsapp?.replace(/\D/g, "");
          const waText =
            c.status === "requested"
              ? `Olá ${c.patient?.fullName.split(" ")[0] ?? ""}! Recebi seu pedido de consulta avulsa.`
              : c.status === "scheduled"
                ? `Olá ${c.patient?.fullName.split(" ")[0] ?? ""}! Sua consulta avulsa está marcada para ${formatConsultationDate(c.scheduledAt)}.`
                : `Olá ${c.patient?.fullName.split(" ")[0] ?? ""}! Sobre a sua consulta avulsa:`;
          return (
            <article key={c.id} className="rounded-[24px] border border-cream-200 bg-cream-50/40 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-xl text-wine-900">{c.patient?.fullName}</p>
                  <p className="text-[11px] text-ink-500">
                    {c.patient?.email} · pedido em {new Date(c.createdAt).toLocaleString("pt-BR")} ·{" "}
                    {c.modality === "online" ? "online" : "presencial"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {wa && (
                    <a
                      href={`https://wa.me/${wa}?text=${encodeURIComponent(waText)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-700/25 bg-emerald-50 px-3 py-1.5 font-sans text-[10px] font-bold text-emerald-900 uppercase hover:bg-emerald-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  )}
                  <span className={cn("rounded-full px-3 py-1 font-sans text-[10px] font-bold uppercase", EXTRA_STATUS_STYLE[c.status])}>
                    {EXTRA_STATUS_LABEL[c.status]}
                  </span>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-ink-800">
                <strong className="text-wine-900">Motivo:</strong> {c.reason}
              </p>
              {c.preferredTimes && (
                <p className="mt-1 text-xs text-ink-700">
                  <strong className="text-wine-900">Prefere:</strong> {c.preferredTimes}
                </p>
              )}
              {c.priceCents !== null && (
                <p className="mt-1 text-xs text-ink-700">
                  <strong className="text-wine-900">Valor:</strong> {formatBRL(c.priceCents)} ·{" "}
                  <select
                    value={c.paymentStatus}
                    onChange={(e) =>
                      patch({ action: "payment", id: c.id, paymentStatus: e.target.value }, "Pagamento atualizado.")
                    }
                    aria-label="Situação do pagamento"
                    className="rounded-lg border border-cream-300 bg-white px-2 py-0.5 text-[11px]"
                  >
                    <option value="pending">pagamento pendente</option>
                    <option value="paid">pago</option>
                    <option value="waived">sem cobrança</option>
                  </select>
                </p>
              )}
              {c.status === "scheduled" && (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
                  <CalendarClock className="h-3.5 w-3.5" />
                  {formatConsultationDate(c.scheduledAt)} · {c.durationMin} min
                </p>
              )}

              {c.status === "requested" && (
                <div className="mt-4 grid gap-2 rounded-2xl bg-white p-4 sm:grid-cols-12">
                  <label className="sm:col-span-3">
                    <span className="text-[10.5px] font-bold text-wine-900">Valor (R$) *</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={d.price}
                      onChange={(e) => setDraft(c.id, { price: e.target.value })}
                      placeholder="250,00"
                      className={inputCls}
                    />
                  </label>
                  <label className="sm:col-span-4">
                    <span className="text-[10.5px] font-bold text-wine-900">Link de pagamento (opcional)</span>
                    <input
                      type="url"
                      value={d.paymentUrl}
                      onChange={(e) => setDraft(c.id, { paymentUrl: e.target.value })}
                      placeholder="https://..."
                      className={inputCls}
                    />
                  </label>
                  <label className="sm:col-span-5">
                    <span className="text-[10.5px] font-bold text-wine-900">Recado para o paciente</span>
                    <input
                      type="text"
                      maxLength={1500}
                      value={d.adminMessage}
                      onChange={(e) => setDraft(c.id, { adminMessage: e.target.value })}
                      placeholder="Ex.: pode ser via Pix, me mande o comprovante aqui"
                      className={inputCls}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2 sm:col-span-12">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => approve(c)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-4 py-2 font-sans text-[10.5px] font-bold text-cream-50 uppercase hover:bg-wine-800 disabled:opacity-60"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Aprovar e enviar valor
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        patch({ action: "decline", id: c.id, adminMessage: d.adminMessage }, "Pedido recusado e paciente avisado.")
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-700/30 px-4 py-2 font-sans text-[10.5px] font-bold text-rose-800 uppercase hover:bg-rose-50 disabled:opacity-60"
                    >
                      <X className="h-3.5 w-3.5" />
                      Recusar
                    </button>
                  </div>
                </div>
              )}

              {(c.status === "approved" || c.status === "scheduled" || c.status === "requested") && (
                <details className="mt-3 rounded-2xl bg-white p-4" open={c.status === "approved"}>
                  <summary className="cursor-pointer font-sans text-[11px] font-bold text-wine-900 uppercase">
                    {c.status === "scheduled" ? "Alterar horário registrado" : "Registrar horário combinado"}
                  </summary>
                  <div className="mt-3 grid gap-2 sm:grid-cols-12">
                    <label className="sm:col-span-4">
                      <span className="text-[10.5px] font-bold text-wine-900">Data e hora *</span>
                      <input
                        type="datetime-local"
                        value={d.when}
                        onChange={(e) => setDraft(c.id, { when: e.target.value })}
                        className={inputCls}
                      />
                    </label>
                    <label className="sm:col-span-2">
                      <span className="text-[10.5px] font-bold text-wine-900">Duração (min)</span>
                      <input
                        type="number"
                        min={15}
                        max={240}
                        value={d.duration}
                        onChange={(e) => setDraft(c.id, { duration: e.target.value })}
                        className={inputCls}
                      />
                    </label>
                    <label className="sm:col-span-2">
                      <span className="text-[10.5px] font-bold text-wine-900">Formato</span>
                      <select
                        value={d.modality}
                        onChange={(e) => setDraft(c.id, { modality: e.target.value as "online" | "presencial" })}
                        className={inputCls}
                      >
                        <option value="online">Online</option>
                        <option value="presencial">Presencial</option>
                      </select>
                    </label>
                    <label className="sm:col-span-4">
                      <span className="text-[10.5px] font-bold text-wine-900">
                        {d.modality === "online" ? "Link da videochamada" : "Endereço"}
                      </span>
                      {d.modality === "online" ? (
                        <input
                          type="url"
                          value={d.meetingUrl}
                          onChange={(e) => setDraft(c.id, { meetingUrl: e.target.value })}
                          placeholder="https://meet.google.com/..."
                          className={inputCls}
                        />
                      ) : (
                        <input
                          type="text"
                          maxLength={300}
                          value={d.location}
                          onChange={(e) => setDraft(c.id, { location: e.target.value })}
                          placeholder="Rua, número, sala"
                          className={inputCls}
                        />
                      )}
                    </label>
                    {c.status !== "requested" && (
                      <label className="sm:col-span-3">
                        <span className="text-[10.5px] font-bold text-wine-900">Valor (R$)</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={d.price}
                          onChange={(e) => setDraft(c.id, { price: e.target.value })}
                          className={inputCls}
                        />
                      </label>
                    )}
                    <div className="flex flex-wrap items-end gap-2 sm:col-span-9">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => schedule(c)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 font-sans text-[10.5px] font-bold text-white uppercase hover:bg-emerald-800 disabled:opacity-60"
                      >
                        <CalendarCheck className="h-3.5 w-3.5" />
                        Salvar horário
                      </button>
                      {c.status === "scheduled" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => patch({ action: "complete", id: c.id }, "Consulta marcada como realizada.")}
                          className="rounded-full border border-cream-300 px-4 py-2 font-sans text-[10.5px] font-bold text-wine-900 uppercase hover:bg-cream-100 disabled:opacity-60"
                        >
                          Marcar como realizada
                        </button>
                      )}
                      {c.status !== "requested" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => patch({ action: "cancel", id: c.id, adminMessage: d.adminMessage }, "Consulta cancelada e paciente avisado.")}
                          className="rounded-full border border-rose-700/30 px-4 py-2 font-sans text-[10.5px] font-bold text-rose-800 uppercase hover:bg-rose-50 disabled:opacity-60"
                        >
                          Cancelar consulta
                        </button>
                      )}
                    </div>
                  </div>
                </details>
              )}

              <div className="mt-4">
                <p className="font-sans text-[10px] font-bold tracking-[0.12em] text-wine-900 uppercase">
                  Conversa ({c.messages.length})
                </p>
                <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                  {c.messages.map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        "max-w-[85%] rounded-2xl px-3.5 py-2 text-xs",
                        m.authorRole === "admin" ? "ml-auto bg-wine-900 text-cream-50" : "bg-white text-ink-800"
                      )}
                    >
                      <p className="font-semibold">{m.authorName}</p>
                      <p className="mt-0.5 whitespace-pre-line">{m.message}</p>
                      <p className="mt-1 text-[10px] opacity-70">{new Date(m.createdAt).toLocaleString("pt-BR")}</p>
                    </div>
                  ))}
                </div>
                {isExtraConsultationOpen(c.status) && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      reply(c);
                    }}
                    className="mt-2 flex gap-2"
                  >
                    <input
                      type="text"
                      maxLength={1500}
                      value={d.reply}
                      onChange={(e) => setDraft(c.id, { reply: e.target.value })}
                      aria-label="Responder ao paciente"
                      placeholder="Sugira dias e horários ou responda o paciente"
                      className="min-w-0 flex-1 rounded-full border border-cream-300 bg-white px-4 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-4 py-2 font-sans text-[10.5px] font-bold text-cream-50 uppercase hover:bg-wine-800 disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Enviar
                    </button>
                  </form>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
