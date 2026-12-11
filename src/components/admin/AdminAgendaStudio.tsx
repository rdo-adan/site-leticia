"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  CalendarOff,
  Clock,
  MessageCircle,
  Plus,
  Save,
  Settings2,
  Trash2,
  Video,
} from "lucide-react";
import {
  buildGoogleCalendarUrl,
  type AdminPatientRecord,
} from "@/lib/portal-store";
import {
  DEFAULT_AGENDA_CONFIG,
  fetchStudioSetting,
  saveStudioSetting,
  type AgendaConfigState,
  type ManualAgendaEntry,
} from "@/lib/studio-store";
import { cn } from "@/lib/utils";

const WEEKDAYS = [
  { id: 0, label: "Dom" },
  { id: 1, label: "Seg" },
  { id: 2, label: "Ter" },
  { id: 3, label: "Qua" },
  { id: 4, label: "Qui" },
  { id: 5, label: "Sex" },
  { id: 6, label: "Sáb" },
];

const STATUS_BADGE: Record<
  ManualAgendaEntry["status"],
  { label: string; cls: string }
> = {
  scheduled: { label: "Agendada", cls: "bg-emerald-100 text-emerald-900" },
  completed: { label: "Concluída", cls: "bg-wine-900/10 text-wine-900" },
  rescheduled: { label: "Reagendada", cls: "bg-amber-100 text-amber-900" },
  cancelled: { label: "Cancelada", cls: "bg-red-100 text-red-800" },
};

interface AdminAgendaStudioProps {
  patients: AdminPatientRecord[];
  onFlashSuccess: (msg: string) => void;
  onFlashError?: (msg: string) => void;
}

export function AdminAgendaStudio({
  patients,
  onFlashSuccess,
  onFlashError,
}: AdminAgendaStudioProps) {
  const [config, setConfig] = useState<AgendaConfigState>(DEFAULT_AGENDA_CONFIG);
  const [saving, setSaving] = useState(false);

  // Bloqueio de data / férias
  const [blockDate, setBlockDate] = useState("");
  const [blockReason, setBlockReason] = useState("");

  // Novo agendamento manual
  const [showNewBooking, setShowNewBooking] = useState(false);
  const [selPatientId, setSelPatientId] = useState(patients[0]?.id ?? "");
  const [bookingDate, setBookingDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [bookingTime, setBookingTime] = useState("10:00");
  const [bookingConsultNum, setBookingConsultNum] = useState(1);
  const [bookingMeetUrl, setBookingMeetUrl] = useState("https://meet.google.com/");
  const [bookingNotes, setBookingNotes] = useState("");

  useEffect(() => {
    fetchStudioSetting<AgendaConfigState>(
      "scheduling",
      DEFAULT_AGENDA_CONFIG
    ).then((res) => {
      if (res && typeof res === "object") {
        setConfig({ ...DEFAULT_AGENDA_CONFIG, ...res });
      }
    });
  }, []);

  const persist = async (next: AgendaConfigState, msg: string) => {
    setSaving(true);
    setConfig(next);
    const res = await saveStudioSetting("scheduling", next);
    setSaving(false);
    if (!res.ok) {
      onFlashError?.("Não foi possível salvar no servidor. Confira a conexão e tente de novo.");
      return;
    }
    onFlashSuccess(msg);
  };

  const toggleDay = (dayId: number) => {
    const active = config.workingDays.includes(dayId);
    const nextDays = active
      ? config.workingDays.filter((d) => d !== dayId)
      : [...config.workingDays, dayId].sort((a, b) => a - b);
    setConfig((c) => ({ ...c, workingDays: nextDays }));
  };

  const handleAddBlockedDate = () => {
    if (!blockDate) return;
    const next: AgendaConfigState = {
      ...config,
      blockedDates: [
        ...config.blockedDates,
        {
          id: `blk-${Date.now()}`,
          date: blockDate,
          reason: blockReason.trim() || "Indisponível / Bloqueado pela Dra. Letícia",
        },
      ],
    };
    setBlockDate("");
    setBlockReason("");
    persist(next, "Data bloqueada na agenda!");
  };

  const handleCreateManualBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const pat = patients.find((p) => p.id === selPatientId) ?? patients[0];
    if (!pat || !bookingDate || !bookingTime) return;
    const iso = new Date(`${bookingDate}T${bookingTime}:00`).toISOString();
    const entry: ManualAgendaEntry = {
      id: `ag-${Date.now().toString(36)}`,
      patientName: pat.fullName,
      patientEmail: pat.email,
      patientWhatsapp: pat.whatsapp,
      planName: pat.planName,
      consultationNumber: bookingConsultNum,
      scheduledAt: iso,
      durationMin: config.defaultDurationMin,
      meetingUrl: bookingMeetUrl.trim() || config.meetingFallbackUrl,
      notes: bookingNotes.trim(),
      status: "scheduled",
    };
    const next: AgendaConfigState = {
      ...config,
      appointments: [entry, ...config.appointments],
    };
    setShowNewBooking(false);
    setBookingNotes("");
    persist(next, `Consulta agendada para ${pat.fullName}!`);
  };

  const handleUpdateBookingStatus = (
    id: string,
    status: ManualAgendaEntry["status"]
  ) => {
    const next: AgendaConfigState = {
      ...config,
      appointments: config.appointments.map((a) =>
        a.id === id ? { ...a, status } : a
      ),
    };
    persist(next, "Status da consulta atualizado.");
  };

  const handleRemoveBooking = (id: string) => {
    if (!window.confirm("Remover este agendamento da lista?")) return;
    const next: AgendaConfigState = {
      ...config,
      appointments: config.appointments.filter((a) => a.id !== id),
    };
    persist(next, "Agendamento removido.");
  };

  return (
    <div className="space-y-6">
      {/* 1. PERSONALIZAÇÃO DE EXPEDIENTE, REGRAS E LINKS */}
      <div className="rounded-[26px] bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-3xl font-medium text-wine-900">
              <Settings2 className="h-6 w-6 text-wine-700" />
              Customização da Agenda Clínica
            </h2>
            <p className="mt-0.5 text-xs text-ink-500">
              Defina dias e horários de atendimento, intervalos, antecedência mínima, bloqueios de férias e links Cal.com / Google Meet.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              persist(config, "Configurações da agenda salvas com sucesso!")
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-5 py-2.5 font-sans text-[10px] font-bold tracking-[0.12em] text-cream-50 uppercase shadow-soft hover:bg-wine-800"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Salvando..." : "Salvar Regras da Agenda"}
          </button>
        </div>

        {/* DIAS DA SEMANA */}
        <div className="mt-5">
          <p className="text-[11px] font-bold text-wine-900 uppercase">
            Dias de Atendimento
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {WEEKDAYS.map((d) => {
              const on = config.workingDays.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => toggleDay(d.id)}
                  className={cn(
                    "rounded-full border px-4 py-2 font-sans text-xs font-bold transition",
                    on
                      ? "border-wine-900 bg-wine-900 text-cream-50"
                      : "border-cream-300 bg-cream-50 text-ink-600 hover:border-wine-900/40"
                  )}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* HORÁRIOS + DURAÇÃO + REGRAS */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-cream-200 bg-cream-50/40 p-3">
            <label className="text-[10px] font-bold text-ink-500 uppercase">
              Início / Fim do Expediente
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="time"
                value={config.startTime}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, startTime: e.target.value }))
                }
                className="w-full rounded-xl border border-cream-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
              />
              <span className="text-xs text-ink-500">até</span>
              <input
                type="time"
                value={config.endTime}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, endTime: e.target.value }))
                }
                className="w-full rounded-xl border border-cream-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-cream-200 bg-cream-50/40 p-3">
            <label className="text-[10px] font-bold text-ink-500 uppercase">
              Intervalo de Almoço / Pausa
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="time"
                value={config.lunchStart}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, lunchStart: e.target.value }))
                }
                className="w-full rounded-xl border border-cream-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
              />
              <span className="text-xs text-ink-500">até</span>
              <input
                type="time"
                value={config.lunchEnd}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, lunchEnd: e.target.value }))
                }
                className="w-full rounded-xl border border-cream-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-cream-200 bg-cream-50/40 p-3">
            <label className="text-[10px] font-bold text-ink-500 uppercase">
              Duração e Buffer entre Consultas
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <select
                value={config.defaultDurationMin}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    defaultDurationMin: Number(e.target.value),
                  }))
                }
                className="rounded-xl border border-cream-300 bg-white px-2 py-1.5 text-xs font-semibold"
              >
                <option value={45}>45 min</option>
                <option value={50}>50 min</option>
                <option value={60}>60 min</option>
                <option value={90}>90 min</option>
              </select>
              <select
                value={config.bufferMin}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    bufferMin: Number(e.target.value),
                  }))
                }
                className="rounded-xl border border-cream-300 bg-white px-2 py-1.5 text-xs font-semibold"
              >
                <option value={0}>0 min pausa</option>
                <option value={10}>10 min pausa</option>
                <option value={15}>15 min pausa</option>
                <option value={30}>30 min pausa</option>
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-cream-200 bg-cream-50/40 p-3">
            <label className="text-[10px] font-bold text-ink-500 uppercase">
              Antecedência Mín. / Remarcações
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <select
                value={config.minNoticeHours}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    minNoticeHours: Number(e.target.value),
                  }))
                }
                className="rounded-xl border border-cream-300 bg-white px-2 py-1.5 text-xs font-semibold"
              >
                <option value={6}>6h antes</option>
                <option value={12}>12h antes</option>
                <option value={24}>24h antes</option>
                <option value={48}>48h antes</option>
              </select>
              <select
                value={config.maxReschedules}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    maxReschedules: Number(e.target.value),
                  }))
                }
                className="rounded-xl border border-cream-300 bg-white px-2 py-1.5 text-xs font-semibold"
              >
                <option value={1}>Até 1 troca</option>
                <option value={2}>Até 2 trocas</option>
                <option value={3}>Até 3 trocas</option>
              </select>
            </div>
          </div>
        </div>

        {/* LINKS CAL.COM / MEET + MENSAGEM PRÉ-CONSULTA */}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="text-[11px] font-bold text-wine-900">
              Link Cal.com (LC30)
            </label>
            <input
              type="url"
              value={config.calLc30Url}
              onChange={(e) =>
                setConfig((c) => ({ ...c, calLc30Url: e.target.value }))
              }
              placeholder="https://cal.com/draleticia/consulta-lc30"
              className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-wine-900">
              Link Cal.com (LC60)
            </label>
            <input
              type="url"
              value={config.calLc60Url}
              onChange={(e) =>
                setConfig((c) => ({ ...c, calLc60Url: e.target.value }))
              }
              placeholder="https://cal.com/draleticia/consulta-lc60"
              className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-wine-900">
              Sala Google Meet Padrão
            </label>
            <input
              type="url"
              value={config.meetingFallbackUrl}
              onChange={(e) =>
                setConfig((c) => ({ ...c, meetingFallbackUrl: e.target.value }))
              }
              placeholder="https://meet.google.com/..."
              className="mt-1 w-full rounded-xl border border-cream-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="text-[11px] font-bold text-wine-900">
              Instrução Automática de Pré-Consulta (exibida ao paciente)
            </label>
            <textarea
              rows={2}
              value={config.preConsultationNote}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  preConsultationNote: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50/40 px-3 py-2 text-xs"
            />
          </div>
        </div>

        {/* BLOQUEIO DE DATAS / FÉRIAS / FERIADOS */}
        <div className="mt-5 border-t border-cream-200 pt-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-wine-900 uppercase">
            <CalendarOff className="h-4 w-4 text-wine-700" />
            Datas Bloqueadas (Feriados, Congressos, Férias)
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <input
              type="date"
              value={blockDate}
              onChange={(e) => setBlockDate(e.target.value)}
              className="rounded-xl border border-cream-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Motivo (ex.: Congresso Brasileiro de Nutrição)"
              className="min-w-[240px] flex-1 rounded-xl border border-cream-300 px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={handleAddBlockedDate}
              className="rounded-xl bg-wine-900 px-4 py-2 text-xs font-bold text-cream-50 hover:bg-wine-800"
            >
              + Bloquear Data
            </button>
          </div>
          {config.blockedDates.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {config.blockedDates.map((b) => (
                <span
                  key={b.id}
                  className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs text-red-900"
                >
                  <strong>
                    {new Date(`${b.date}T12:00:00`).toLocaleDateString("pt-BR")}
                  </strong>{" "}
                  — {b.reason}
                  <button
                    type="button"
                    onClick={() =>
                      persist(
                        {
                          ...config,
                          blockedDates: config.blockedDates.filter(
                            (x) => x.id !== b.id
                          ),
                        },
                        "Bloqueio removido."
                      )
                    }
                    className="font-bold text-red-700"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 2. GESTÃO DE CONSULTAS AGENDADAS */}
      <div className="rounded-[26px] bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 font-display text-2xl font-medium text-wine-900">
              <Calendar className="h-5 w-5 text-wine-700" />
              Consultas Agendadas ({config.appointments.length})
            </h3>
            <p className="text-xs text-ink-500">
              Visão exclusiva da Dra. Letícia — agende manualmente, mude status ou envie lembrete no WhatsApp.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewBooking((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-4 py-2 font-sans text-[10px] font-bold text-cream-50 uppercase hover:bg-wine-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Agendar Consulta Manual
          </button>
        </div>

        {showNewBooking && (
          <form
            onSubmit={handleCreateManualBooking}
            className="mt-4 grid gap-3 rounded-2xl border border-wine-900/15 bg-cream-50 p-4 sm:grid-cols-3"
          >
            <select
              value={selPatientId}
              onChange={(e) => setSelPatientId(e.target.value)}
              className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs font-semibold"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.planName})
                </option>
              ))}
            </select>
            <input
              type="date"
              required
              value={bookingDate}
              onChange={(e) => setBookingDate(e.target.value)}
              className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="time"
              required
              value={bookingTime}
              onChange={(e) => setBookingTime(e.target.value)}
              className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={1}
              max={10}
              value={bookingConsultNum}
              onChange={(e) => setBookingConsultNum(Number(e.target.value) || 1)}
              placeholder="Consulta nº"
              className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="url"
              value={bookingMeetUrl}
              onChange={(e) => setBookingMeetUrl(e.target.value)}
              placeholder="Link Google Meet"
              className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={bookingNotes}
              onChange={(e) => setBookingNotes(e.target.value)}
              placeholder="Observação clínica"
              className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
            />
            <div className="flex justify-end gap-2 sm:col-span-3">
              <button
                type="button"
                onClick={() => setShowNewBooking(false)}
                className="rounded-full px-4 py-2 text-xs font-semibold text-ink-600"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-full bg-wine-900 px-5 py-2 text-xs font-bold text-cream-50 uppercase"
              >
                Confirmar Agendamento
              </button>
            </div>
          </form>
        )}

        <div className="mt-4 space-y-3">
          {config.appointments.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-cream-300 bg-cream-50/50 p-6 text-center text-xs text-ink-500">
              Nenhuma consulta manual cadastrada ainda. Clique em &ldquo;Agendar Consulta Manual&rdquo; acima ou conecte o Cal.com para sincronização automática!
            </p>
          ) : (
            config.appointments.map((ag) => {
              const dt = new Date(ag.scheduledAt);
              const badge = STATUS_BADGE[ag.status];
              return (
                <div
                  key={ag.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cream-200 bg-cream-50/50 p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 font-sans text-[9.5px] font-bold uppercase",
                          badge.cls
                        )}
                      >
                        {badge.label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-wine-900">
                        <Clock className="h-3.5 w-3.5" />
                        {dt.toLocaleDateString("pt-BR")} às{" "}
                        {dt.toLocaleTimeString("pt-BR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        ({ag.durationMin} min)
                      </span>
                    </div>
                    <p className="mt-1 font-display text-xl font-medium text-wine-900">
                      {ag.patientName} · {ag.planName} (Consulta #
                      {ag.consultationNumber})
                    </p>
                    {ag.notes && (
                      <p className="text-xs text-ink-600">{ag.notes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={ag.status}
                      onChange={(e) =>
                        handleUpdateBookingStatus(
                          ag.id,
                          e.target.value as ManualAgendaEntry["status"]
                        )
                      }
                      className="rounded-full border border-cream-300 bg-white px-3 py-1.5 text-[11px] font-semibold"
                    >
                      <option value="scheduled">Agendada</option>
                      <option value="completed">Concluída</option>
                      <option value="rescheduled">Reagendada</option>
                      <option value="cancelled">Cancelada</option>
                    </select>

                    <a
                      href={ag.meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-wine-900 px-3 py-1.5 text-[10px] font-bold text-cream-50 uppercase hover:bg-wine-800"
                    >
                      <Video className="h-3 w-3" />
                      Meet
                    </a>

                    <a
                      href={buildGoogleCalendarUrl({
                        title: `Consulta ${ag.planName} — ${ag.patientName}`,
                        startIso: ag.scheduledAt,
                        durationMinutes: ag.durationMin,
                        details: `Consulta #${ag.consultationNumber} (${ag.patientEmail}). Sala: ${ag.meetingUrl}`,
                        location: ag.meetingUrl,
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-wine-900/20 bg-white px-3 py-1.5 text-[10px] font-bold text-wine-900 uppercase hover:bg-cream-100"
                    >
                      Google Agenda
                    </a>

                    {ag.patientWhatsapp && (
                      <a
                        href={`https://wa.me/${ag.patientWhatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
                          `Olá ${ag.patientName}! Lembrando da nossa consulta ${ag.planName} em ${dt.toLocaleDateString("pt-BR")} às ${dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}. Link Google Meet: ${ag.meetingUrl}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1.5 text-[10px] font-bold text-emerald-900 uppercase hover:bg-emerald-200"
                      >
                        <MessageCircle className="h-3 w-3" />
                        Lembrar
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => handleRemoveBooking(ag.id)}
                      className="rounded-lg p-1.5 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
