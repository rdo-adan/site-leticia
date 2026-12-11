"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarClock,
  CalendarPlus,
  CreditCard,
  Lock,
  MapPin,
  MessageCircle,
  Send,
  Video,
} from "lucide-react";
import {
  EXTRA_STATUS_LABEL,
  EXTRA_STATUS_STYLE,
  formatConsultationDate,
  isExtraConsultationOpen,
  safeExternalUrl,
  type ExtraConsultation,
} from "@/lib/extra-consultations";
import { SITE_CONFIG } from "@/lib/site-config";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { cn, formatBRL } from "@/lib/utils";

interface ExtraConsultationPanelProps {
  orderId: string | null;
  patientName: string;
  onBack: () => void;
}

/**
 * Consulta avulsa (fora das consultas incluídas no plano):
 * o paciente pede, a Dra. Letícia aprova com o valor, combinam o horário na conversa
 * e a Dra. registra a consulta. O paciente só vê os detalhes; não altera nada.
 */
export function ExtraConsultationPanel({
  orderId,
  patientName,
  onBack,
}: ExtraConsultationPanelProps) {
  const [liveMode] = useState(() => isSupabaseConfigured());
  const [items, setItems] = useState<ExtraConsultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [reason, setReason] = useState("");
  const [preferredTimes, setPreferredTimes] = useState("");
  const [modality, setModality] = useState<"online" | "presencial">("online");
  const [sending, setSending] = useState(false);
  const [justRequested, setJustRequested] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    if (!liveMode) {
      setLoading(false);
      return;
    }
    const res = await fetch("/api/patient/extra-consultations").catch(() => null);
    if (res?.ok) {
      const data = (await res.json()) as { consultations?: ExtraConsultation[] };
      setItems(data.consultations ?? []);
      setError(null);
    } else {
      setError("Não foi possível carregar seus pedidos agora.");
    }
    setLoading(false);
  }, [liveMode]);

  useEffect(() => {
    load();
    if (!liveMode) return;
    const supabase = createClient();
    if (!supabase) return;
    const channel = supabase
      .channel("patient-extra-consultations")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "extra_consultations" },
        () => load()
      )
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

  const whatsappHref = `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
    `Olá, Dra. Letícia! Sou ${patientName} e acabei de pedir uma consulta avulsa pela Área do Paciente.`
  )}`;

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 5) {
      setError("Conte em poucas palavras o motivo da consulta.");
      return;
    }
    setSending(true);
    setError(null);
    const res = await fetch("/api/patient/extra-consultations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "request",
        reason: reason.trim(),
        preferredTimes: preferredTimes.trim(),
        modality,
        orderId,
      }),
    }).catch(() => null);
    setSending(false);
    const data = res ? ((await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; consultation?: ExtraConsultation }) : {};
    if (res?.ok && data.consultation) {
      setItems((prev) => [data.consultation!, ...prev]);
      setReason("");
      setPreferredTimes("");
      setShowForm(false);
      setJustRequested(true);
    } else {
      setError(data.error || "Não foi possível enviar o pedido. Tente de novo.");
    }
  };

  const handleMessage = async (consultationId: string) => {
    const text = (drafts[consultationId] ?? "").trim();
    if (!text) return;
    const res = await fetch("/api/patient/extra-consultations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "message", consultationId, message: text }),
    }).catch(() => null);
    const data = res ? ((await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; message?: ExtraConsultation["messages"][number] }) : {};
    if (res?.ok && data.message) {
      setItems((prev) =>
        prev.map((c) =>
          c.id === consultationId ? { ...c, messages: [...c.messages, data.message!] } : c
        )
      );
      setDrafts((prev) => ({ ...prev, [consultationId]: "" }));
    } else {
      setError(data.error || "Não foi possível enviar a mensagem.");
    }
  };

  return (
    <div className="rounded-[30px] bg-white p-6 shadow-card sm:p-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold tracking-[0.12em] text-wine-900 uppercase hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Voltar ao Painel do Paciente
      </button>

      <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-sans text-[10.5px] font-bold tracking-[0.16em] text-wine-700 uppercase">
            Fora das consultas do seu plano
          </p>
          <h2 className="mt-1 font-display text-3xl font-medium text-wine-900 sm:text-4xl">
            Consulta avulsa
          </h2>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-ink-700">
            Precisa de uma consulta além das incluídas no plano? Faça o pedido aqui.
            A Dra. Letícia avalia, informa o valor e vocês combinam o dia e o horário
            pela conversa do pedido. Depois que ela registrar a consulta, todos os
            detalhes aparecem aqui.
          </p>
        </div>
        {liveMode && !showForm && (
          <button
            type="button"
            onClick={() => {
              setShowForm(true);
              setJustRequested(false);
            }}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-wine-900 px-5 py-2.5 font-sans text-[11px] font-semibold tracking-[0.1em] text-cream-50 uppercase shadow-soft hover:bg-wine-800"
          >
            <CalendarPlus className="h-4 w-4" />
            Pedir consulta avulsa
          </button>
        )}
      </div>

      {!liveMode && (
        <p className="mt-6 rounded-2xl bg-cream-50 p-4 text-xs text-ink-700">
          No modo demonstração os pedidos não são enviados. No site conectado,
          o pedido chega para a Dra. Letícia na hora, com aviso por e-mail.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-5 rounded-2xl bg-rose-50 px-4 py-3 text-xs text-rose-900">
          {error}
        </p>
      )}

      {justRequested && (
        <div className="mt-5 rounded-2xl border border-emerald-700/20 bg-emerald-50 p-4 text-xs text-emerald-900">
          <p className="font-semibold">Pedido enviado! A Dra. Letícia já recebeu o aviso.</p>
          <p className="mt-1">
            Se quiser, avise também pelo WhatsApp:{" "}
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              abrir conversa
            </a>
          </p>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleRequest}
          className="mt-6 rounded-[24px] border border-wine-900/15 bg-cream-50/70 p-5"
        >
          <label className="block">
            <span className="font-sans text-xs font-bold text-wine-900">
              Qual o motivo da consulta? *
            </span>
            <textarea
              rows={3}
              required
              maxLength={1500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex.: quero ajustar a dieta para uma viagem de 15 dias / revisar exames novos"
              className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-white px-4 py-3 text-xs text-ink-900 focus:border-wine-900 focus:outline-none"
            />
          </label>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="font-sans text-xs font-bold text-wine-900">
                Dias e horários que funcionam para você
              </span>
              <input
                type="text"
                maxLength={500}
                value={preferredTimes}
                onChange={(e) => setPreferredTimes(e.target.value)}
                placeholder="Ex.: terças e quintas depois das 18h"
                className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-white px-4 py-3 text-xs text-ink-900 focus:border-wine-900 focus:outline-none"
              />
            </label>
            <fieldset>
              <legend className="font-sans text-xs font-bold text-wine-900">Formato</legend>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(["online", "presencial"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setModality(m)}
                    aria-pressed={modality === m}
                    className={cn(
                      "rounded-2xl border px-3 py-3 text-xs font-semibold capitalize",
                      modality === m
                        ? "border-wine-900 bg-wine-900 text-cream-50"
                        : "border-cream-300 bg-white text-ink-700"
                    )}
                  >
                    {m === "online" ? "Online (vídeo)" : "Presencial"}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-full border border-cream-300 px-5 py-2.5 font-sans text-[11px] font-semibold text-ink-700 uppercase"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-5 py-2.5 font-sans text-[11px] font-semibold tracking-[0.1em] text-cream-50 uppercase shadow-soft hover:bg-wine-800 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {sending ? "Enviando..." : "Enviar pedido para a Dra. Letícia"}
            </button>
          </div>
        </form>
      )}

      <div className="mt-6 space-y-5">
        {loading && liveMode && (
          <p className="text-xs text-ink-500">Carregando seus pedidos...</p>
        )}
        {!loading && liveMode && items.length === 0 && !showForm && (
          <p className="rounded-2xl bg-cream-50 p-4 text-xs text-ink-700">
            Você ainda não pediu nenhuma consulta avulsa.
          </p>
        )}

        {items.map((c) => {
          const meetingUrl = safeExternalUrl(c.meetingUrl);
          const paymentUrl = safeExternalUrl(c.paymentUrl);
          const open = isExtraConsultationOpen(c.status);
          return (
            <article
              key={c.id}
              className="overflow-hidden rounded-[24px] border border-cream-200 bg-cream-50/40"
            >
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 bg-white px-5 py-3">
                <p className="text-[11px] text-ink-500">
                  Pedido de {new Date(c.createdAt).toLocaleDateString("pt-BR")}
                </p>
                <span
                  className={cn(
                    "rounded-full px-3 py-1 font-sans text-[10px] font-bold uppercase",
                    EXTRA_STATUS_STYLE[c.status]
                  )}
                >
                  {EXTRA_STATUS_LABEL[c.status]}
                </span>
              </header>

              <div className="space-y-4 p-5">
                <p className="text-xs leading-relaxed text-ink-800">
                  <strong className="text-wine-900">Motivo:</strong> {c.reason}
                </p>

                {c.priceCents !== null && c.status !== "declined" && (
                  <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3.5">
                    <CreditCard className="h-4 w-4 text-wine-900" />
                    <p className="text-xs text-ink-800">
                      Valor da consulta:{" "}
                      <strong className="text-wine-900">{formatBRL(c.priceCents)}</strong>
                      {" · "}
                      {c.paymentStatus === "paid"
                        ? "pagamento confirmado"
                        : c.paymentStatus === "waived"
                          ? "sem cobrança"
                          : "pagamento pendente"}
                    </p>
                    {paymentUrl && c.paymentStatus === "pending" && (
                      <a
                        href={paymentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-auto rounded-full bg-wine-900 px-4 py-1.5 font-sans text-[10px] font-bold text-cream-50 uppercase hover:bg-wine-800"
                      >
                        Pagar
                      </a>
                    )}
                  </div>
                )}

                {c.status === "scheduled" || c.status === "completed" ? (
                  <div className="rounded-2xl border border-emerald-700/20 bg-white p-4">
                    <p className="inline-flex items-center gap-1.5 font-sans text-[10px] font-bold tracking-[0.12em] text-emerald-900 uppercase">
                      <Lock className="h-3 w-3" />
                      Registrada pela Dra. Letícia
                    </p>
                    <p className="mt-2 inline-flex items-center gap-2 font-display text-xl text-wine-900">
                      <CalendarClock className="h-5 w-5" />
                      {formatConsultationDate(c.scheduledAt)}
                    </p>
                    <p className="mt-1 text-xs text-ink-700">
                      {c.durationMin ? `${c.durationMin} minutos · ` : ""}
                      {c.modality === "online" ? "Online (vídeo)" : "Presencial"}
                    </p>
                    {c.modality === "online" && meetingUrl && (
                      <a
                        href={meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 font-sans text-[10.5px] font-bold text-white uppercase hover:bg-emerald-800"
                      >
                        <Video className="h-3.5 w-3.5" />
                        Link da consulta
                      </a>
                    )}
                    {c.modality === "presencial" && c.location && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-ink-800">
                        <MapPin className="h-3.5 w-3.5 text-wine-900" />
                        {c.location}
                      </p>
                    )}
                    <p className="mt-3 text-[11px] text-ink-500">
                      Precisa mudar algo? Escreva na conversa abaixo: só a Dra. Letícia
                      altera o horário.
                    </p>
                  </div>
                ) : null}

                {c.adminMessage && (
                  <p className="rounded-2xl bg-cream-100 p-3.5 text-xs text-ink-800">
                    <strong className="text-wine-900">Dra. Letícia:</strong> {c.adminMessage}
                  </p>
                )}

                {(c.messages.length > 0 || open) && (
                  <div>
                    <p className="font-sans text-[10px] font-bold tracking-[0.12em] text-wine-900 uppercase">
                      Conversa do pedido
                    </p>
                    <div className="mt-2 space-y-2">
                      {c.messages.map((m) => (
                        <div
                          key={m.id}
                          className={cn(
                            "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs",
                            m.authorRole === "admin"
                              ? "bg-wine-900 text-cream-50"
                              : "ml-auto bg-white text-ink-800"
                          )}
                        >
                          <p className="font-semibold">{m.authorName}</p>
                          <p className="mt-0.5 whitespace-pre-line">{m.message}</p>
                          <p className="mt-1 text-[10px] opacity-70">
                            {new Date(m.createdAt).toLocaleString("pt-BR")}
                          </p>
                        </div>
                      ))}
                    </div>
                    {open && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleMessage(c.id);
                        }}
                        className="mt-3 flex gap-2"
                      >
                        <input
                          type="text"
                          maxLength={1500}
                          value={drafts[c.id] ?? ""}
                          onChange={(e) =>
                            setDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                          }
                          aria-label="Mensagem para a Dra. Letícia"
                          placeholder="Escreva para combinar dia e horário"
                          className="min-w-0 flex-1 rounded-full border border-cream-300 bg-white px-4 py-2.5 text-xs text-ink-900 focus:border-wine-900 focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-4 py-2.5 font-sans text-[10.5px] font-semibold text-cream-50 uppercase hover:bg-wine-800"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Enviar
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
