"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  Lock,
  MessageCircle,
  RotateCcw,
  ShieldCheck,
  Video,
} from "lucide-react";
import {
  buildCalBookingUrl,
  buildCalRescheduleUrl,
  DEMO_TIME_SLOTS,
  getCalEventBaseUrl,
  getDemoUpcomingDays,
  type PatientAppointmentView,
  type SchedulablePlanSlug,
} from "@/lib/calcom";
import { useLanguage, type Locale } from "@/lib/i18n/context";
import { buildGoogleCalendarUrl } from "@/lib/portal-store";
import type { AgendaConfigState } from "@/lib/studio-store";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { buildWhatsAppUrl, cn } from "@/lib/utils";

interface SchedulePanelProps {
  orderId: string;
  planSlug: SchedulablePlanSlug;
  planName: string;
  patientName: string;
  patientEmail: string;
  anamnesisSubmitted: boolean;
  appointments: PatientAppointmentView[];
  onBookDemo: (consultationNumber: number, scheduledAtIso: string) => void;
  onCancelDemo: (consultationNumber: number) => void;
  onBack: () => void;
  onGoToAnamnesis: () => void;
}

const COPY: Record<
  Locale,
  {
    backToPortal: string;
    title: string;
    subtitle: (planName: string, count: number) => string;
    privacyBanner: string;
    anamnesisTipTitle: string;
    anamnesisTipBody: string;
    anamnesisTipBtn: string;
    slotInitial: string;
    slotFollowup: string;
    statusPending: string;
    statusScheduled: string;
    statusCompleted: string;
    durationBadge: string;
    meetCta: string;
    addGoogleCal: string;
    sendWhatsApp: string;
    bookNowBtn: string;
    rescheduleBtn: string;
    cancelDemoBtn: string;
    openExternalCal: string;
    calLiveNote: string;
    legendAvailable: string;
    legendBusy: string;
    legendSelected: string;
    pickDateLabel: string;
    pickTimeLabel: string;
    confirmDemoSlot: string;
    prepTitle: string;
    prepItems: string[];
    manualTitle: string;
    manualBody: string;
    manualBookBtn: string;
    manualRescheduleBtn: string;
    manualHours: (days: string, start: string, end: string) => string;
    manualNotice: (hours: number) => string;
    noteTitle: string;
  }
> = {
  "pt-BR": {
    backToPortal: "Voltar ao Painel do Paciente",
    title: "Sua consulta por videochamada",
    subtitle: (plan, count) =>
      `Seu plano ${plan} inclui ${count} ${
        count === 1
          ? "videochamada ao vivo (50 a 60 min)"
          : "videochamadas ao vivo (Inicial + Retorno após 30 dias)"
      } com a Dra. Letícia pelo Google Meet.`,
    privacyBanner:
      "Privacidade garantida: você visualiza exclusivamente os horários livres e ocupados da Dra. Letícia. Nenhum dado de outros pacientes é exibido ou compartilhado.",
    anamnesisTipTitle: "Recomendação antes de agendar",
    anamnesisTipBody:
      "Preencher o Questionário Clínico antes da consulta permite que a Dra. Letícia chegue à videochamada já conhecendo seus exames, índices e rotina.",
    anamnesisTipBtn: "Preencher Questionário",
    slotInitial: "1ª Consulta — Avaliação e Estratégia",
    slotFollowup: "2ª Consulta — Retorno e Ajustes (30 dias)",
    statusPending: "Aguardando agendamento",
    statusScheduled: "Confirmada",
    statusCompleted: "Realizada",
    durationBadge: "50–60 min · Google Meet",
    meetCta: "Abrir sala Google Meet",
    addGoogleCal: "Salvar no Google Agenda",
    sendWhatsApp: "Confirmar no WhatsApp da Dra.",
    bookNowBtn: "Escolher data e horário",
    rescheduleBtn: "Reagendar",
    cancelDemoBtn: "Cancelar reserva",
    openExternalCal: "Abrir agenda em nova aba",
    calLiveNote:
      "Assim que você confirmar o horário no calendário abaixo, seu link do Google Meet e o evento do Google Agenda serão sincronizados automaticamente.",
    legendAvailable: "Disponível",
    legendBusy: "Indisponível",
    legendSelected: "Selecionado",
    pickDateLabel: "1. Selecione um dia disponível",
    pickTimeLabel: "2. Selecione um horário livre (Horário de Brasília)",
    confirmDemoSlot: "Confirmar consulta e gerar sala Google Meet",
    prepTitle: "Como se preparar para a consulta online",
    prepItems: [
      "Reserve 50 a 60 minutos em um ambiente tranquilo e com boa conexão.",
      "Deixe exames laboratoriais recentes (até 6 meses) à mão, se tiver.",
      "Após a consulta, sua dieta e lista de compras são liberadas na Área do Paciente em até 48h.",
    ],
    manualTitle: "Combine o horário pelo WhatsApp",
    manualBody:
      "Mande uma mensagem com os dias e horários que funcionam para você. Assim que a Dra. Letícia confirmar, a consulta aparece aqui com a data e o link da videochamada, e você recebe um e-mail.",
    manualBookBtn: "Combinar horário no WhatsApp",
    manualRescheduleBtn: "Remarcar pelo WhatsApp",
    manualHours: (days, start, end) =>
      `Atendimento: ${days}, das ${start} às ${end} (horário de Brasília).`,
    manualNotice: (hours) => `Peça o horário com pelo menos ${hours}h de antecedência.`,
    noteTitle: "Recado da Dra. Letícia",
  },
  "en-US": {
    backToPortal: "Back to Patient Portal",
    title: "Your video consultation",
    subtitle: (plan, count) =>
      `Your ${plan} plan includes ${count} live ${
        count === 1
          ? "video consultation (50–60 min)"
          : "video consultations (Initial + 30-day Follow-up)"
      } with Dr. Letícia on Google Meet.`,
    privacyBanner:
      "Strict privacy: you only see open vs. unavailable slots on Dr. Letícia's calendar. Zero information about other patients is ever exposed.",
    anamnesisTipTitle: "Recommended before booking",
    anamnesisTipBody:
      "Submitting your Clinical Questionnaire ahead of time lets Dr. Letícia review your indices and habits before your video call.",
    anamnesisTipBtn: "Complete Questionnaire",
    slotInitial: "1st Consultation — Clinical Assessment & Strategy",
    slotFollowup: "2nd Consultation — 30-Day Follow-Up & Adjustments",
    statusPending: "Pending schedule",
    statusScheduled: "Confirmed",
    statusCompleted: "Completed",
    durationBadge: "50–60 min · Google Meet",
    meetCta: "Join Google Meet room",
    addGoogleCal: "Add to Google Calendar",
    sendWhatsApp: "Confirm on WhatsApp",
    bookNowBtn: "Choose date & time",
    rescheduleBtn: "Reschedule",
    cancelDemoBtn: "Cancel booking",
    openExternalCal: "Open calendar in new tab",
    calLiveNote:
      "Once confirmed below, your Google Meet link syncs automatically to this portal.",
    legendAvailable: "Available",
    legendBusy: "Unavailable",
    legendSelected: "Selected",
    pickDateLabel: "1. Choose an available day",
    pickTimeLabel: "2. Choose an open time slot",
    confirmDemoSlot: "Confirm consultation & generate Google Meet",
    prepTitle: "How to prepare for your video consultation",
    prepItems: [
      "Set aside 50–60 minutes in a quiet place with stable internet.",
      "Keep recent blood labs handy if available.",
      "Your meal plan and shopping list are published in your Patient Portal within 48 hours.",
    ],
    manualTitle: "Arrange your time on WhatsApp",
    manualBody:
      "Send a message with the days and times that suit you. Once Dr. Letícia confirms, the consultation shows up here with the date and video link, and you get an email.",
    manualBookBtn: "Arrange a time on WhatsApp",
    manualRescheduleBtn: "Reschedule on WhatsApp",
    manualHours: (days, start, end) =>
      `Consulting hours: ${days}, ${start} to ${end} (Brasília time).`,
    manualNotice: (hours) => `Please ask at least ${hours} hours in advance.`,
    noteTitle: "A note from Dr. Letícia",
  },
  "es-ES": {
    backToPortal: "Volver al Área de Paciente",
    title: "Tu consulta por videollamada",
    subtitle: (plan, count) =>
      `Tu plan ${plan} incluye ${count} ${
        count === 1
          ? "videollamada en directo (50–60 min)"
          : "videollamadas en directo (Inicial + Revisión a los 30 días)"
      } con la Dra. Letícia por Google Meet.`,
    privacyBanner:
      "Privacidad garantizada: solo ves horarios libres y ocupados. Nunca se muestra información de otros pacientes.",
    anamnesisTipTitle: "Recomendación antes de reservar",
    anamnesisTipBody:
      "Completar el Cuestionario Clínico antes de la consulta permite que la Dra. Letícia revise tus índices y rutina previamente.",
    anamnesisTipBtn: "Completar Cuestionario",
    slotInitial: "1.ª Consulta — Evaluación Clínica y Estrategia",
    slotFollowup: "2.ª Consulta — Revisión y Ajustes (30 días)",
    statusPending: "Pendiente de reserva",
    statusScheduled: "Confirmada",
    statusCompleted: "Realizada",
    durationBadge: "50–60 min · Google Meet",
    meetCta: "Abrir sala Google Meet",
    addGoogleCal: "Guardar en Google Calendar",
    sendWhatsApp: "Confirmar por WhatsApp",
    bookNowBtn: "Elegir fecha y hora",
    rescheduleBtn: "Reprogramar",
    cancelDemoBtn: "Cancelar reserva",
    openExternalCal: "Abrir agenda en nueva pestaña",
    calLiveNote:
      "Al confirmar tu horario abajo, el enlace de Google Meet se sincroniza automáticamente aquí.",
    legendAvailable: "Disponible",
    legendBusy: "No disponible",
    legendSelected: "Seleccionado",
    pickDateLabel: "1. Elige un día disponible",
    pickTimeLabel: "2. Elige un horario libre",
    confirmDemoSlot: "Confirmar cita y generar sala Google Meet",
    prepTitle: "Cómo prepararte para tu consulta online",
    prepItems: [
      "Reserva 50 a 60 minutos en un lugar tranquilo con buena conexión.",
      "Ten a mano analíticas recientes si dispones de ellas.",
      "Tras la consulta, tu dieta y lista de compras estarán listas en tu portal en hasta 48h.",
    ],
    manualTitle: "Acuerda tu horario por WhatsApp",
    manualBody:
      "Envía un mensaje con los días y horarios que te convienen. Cuando la Dra. Letícia confirme, la consulta aparecerá aquí con la fecha y el enlace de la videollamada, y recibirás un correo.",
    manualBookBtn: "Acordar horario por WhatsApp",
    manualRescheduleBtn: "Reprogramar por WhatsApp",
    manualHours: (days, start, end) =>
      `Atención: ${days}, de ${start} a ${end} (hora de Brasilia).`,
    manualNotice: (hours) => `Pide tu horario con al menos ${hours}h de antelación.`,
    noteTitle: "Mensaje de la Dra. Letícia",
  },
};

function makeSlotKey(date: Date, timeStr: string): string {
  return `${date.toISOString().slice(0, 10)}_${timeStr}`;
}

export function SchedulePanel({
  orderId,
  planSlug,
  planName,
  patientName,
  patientEmail,
  anamnesisSubmitted,
  appointments,
  onBookDemo,
  onCancelDemo,
  onBack,
  onGoToAnamnesis,
}: SchedulePanelProps) {
  const { locale } = useLanguage();
  const ui = COPY[locale];
  const [agenda, setAgenda] = useState<Partial<AgendaConfigState> | null>(null);
  const calBaseUrl = getCalEventBaseUrl(planSlug, agenda);
  const isDemo = !isSupabaseConfigured();
  // Site real sem Cal.com: ninguém confirma um horário sozinho, então a paciente
  // combina pelo WhatsApp em vez de ver um calendário que não reserva nada.
  const mode = calBaseUrl ? "calcom" : isDemo ? "demo" : "whatsapp";
  const upcomingDays = getDemoUpcomingDays(12);

  const firstPending =
    appointments.find((a) => a.status === "pending_schedule")
      ?.consultationNumber ?? null;

  const [activeSlot, setActiveSlot] = useState<number | null>(firstPending);
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [selectedTime, setSelectedTime] = useState<string>(DEMO_TIME_SLOTS[0]);
  const [busySlotKeys, setBusySlotKeys] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    fetch("/api/settings?key=scheduling")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { value?: Partial<AgendaConfigState> | null } | null) => {
        if (!cancelled && data?.value) setAgenda(data.value);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  // Busca SOMENTE horários indisponíveis (sem nenhum dado pessoal de outros pacientes!)
  useEffect(() => {
    if (!isDemo) return;
    let cancelled = false;
    fetch("/api/calendar/busy-slots")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { busySlots?: string[] } | null) => {
        if (cancelled || !data?.busySlots) return;
        const keys = new Set<string>();
        for (const iso of data.busySlots) {
          const d = new Date(iso);
          const hh = String(d.getHours()).padStart(2, "0");
          const mm = String(d.getMinutes()).padStart(2, "0");
          keys.add(makeSlotKey(d, `${hh}:${mm}`));
        }
        setBusySlotKeys(keys);
      })
      .catch(() => {
        // Fallback offline seguro (bloqueia 1 horário por dia sem expor dados)
        const keys = new Set<string>();
        upcomingDays.forEach((d, idx) => {
          keys.add(makeSlotKey(d, idx % 2 === 0 ? "10:00" : "15:30"));
        });
        if (!cancelled) setBusySlotKeys(keys);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentDay = upcomingDays[selectedDayIdx] ?? upcomingDays[0];

  const handleConfirmDemo = () => {
    if (activeSlot === null) return;
    if (busySlotKeys.has(makeSlotKey(currentDay, selectedTime))) return;
    const [hours, minutes] = selectedTime.split(":").map(Number);
    const chosen = new Date(currentDay);
    chosen.setHours(hours, minutes, 0, 0);
    onBookDemo(activeSlot, chosen.toISOString());
    setActiveSlot(null);
  };

  const formatDateTime = (iso: string) =>
    new Date(iso).toLocaleString(locale, {
      weekday: "short",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });

  const officeHours =
    agenda?.workingDays?.length && agenda.startTime && agenda.endTime
      ? ui.manualHours(
          agenda.workingDays
            // 4 de janeiro de 2026 foi domingo (dia 0).
            .map((day) =>
              new Date(2026, 0, 4 + day).toLocaleDateString(locale, { weekday: "short" })
            )
            .join(", "),
          agenda.startTime,
          agenda.endTime
        )
      : null;

  const buildArrangeUrl = (appt: PatientAppointmentView) =>
    buildWhatsAppUrl(
      appt.status === "scheduled" && appt.scheduledAt
        ? `Olá, Dra. Letícia! Sou ${patientName} (plano ${planName}). Preciso remarcar minha ${appt.consultationNumber}ª consulta, que está para ${new Date(appt.scheduledAt).toLocaleString("pt-BR")}. Os dias e horários que funcionam para mim são: `
        : `Olá, Dra. Letícia! Sou ${patientName} (plano ${planName}) e quero marcar minha ${appt.consultationNumber}ª consulta. Os dias e horários que funcionam para mim são: `
    );

  return (
    <div className="rounded-[30px] bg-white p-6 shadow-card sm:p-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold tracking-[0.12em] text-wine-900 uppercase hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {ui.backToPortal}
      </button>

      <div className="mt-5">
        <p className="font-sans text-[10.5px] font-bold tracking-[0.16em] text-wine-700 uppercase">
          Google Calendar · Google Meet · {planName}
        </p>
        <h2 className="mt-1 font-display text-3xl font-medium text-wine-900 sm:text-4xl">
          {ui.title}
        </h2>
        <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-ink-700 sm:text-sm">
          {ui.subtitle(planName, appointments.length)}
        </p>
      </div>

      {mode === "whatsapp" ? (
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs leading-relaxed text-emerald-950">
          <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <div>
            <p className="font-sans font-bold">{ui.manualTitle}</p>
            <p className="mt-0.5">{ui.manualBody}</p>
            {officeHours && <p className="mt-1.5 font-semibold">{officeHours}</p>}
            {agenda?.minNoticeHours ? (
              <p className="mt-0.5">{ui.manualNotice(agenda.minNoticeHours)}</p>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-azul-300 bg-azul-50/70 px-4 py-3 text-xs text-azul-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-azul-800" />
          <span>{ui.privacyBanner}</span>
        </div>
      )}

      {/* Aviso se a anamnese ainda não foi enviada */}
      {!anamnesisSubmitted && (
        <div className="mt-4 flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
            <div>
              <p className="font-sans text-xs font-bold text-amber-950">
                {ui.anamnesisTipTitle}
              </p>
              <p className="mt-0.5 text-xs text-amber-900/90">
                {ui.anamnesisTipBody}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToAnamnesis}
            className="shrink-0 rounded-full bg-wine-900 px-4 py-2 font-sans text-[10.5px] font-semibold tracking-[0.1em] text-cream-50 uppercase hover:bg-wine-800"
          >
            {ui.anamnesisTipBtn}
          </button>
        </div>
      )}

      {/* Cards das Consultas do Plano */}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {appointments.map((appt) => {
          const isScheduled = appt.status === "scheduled";
          const isCompleted = appt.status === "completed";
          const isOpen = activeSlot === appt.consultationNumber;

          // Trocar o horário fora daqui: WhatsApp, ou a página da própria reserva no Cal.com.
          const changeUrl =
            mode === "whatsapp"
              ? buildArrangeUrl(appt)
              : calBaseUrl && isScheduled && appt.calBookingUid
                ? buildCalRescheduleUrl(calBaseUrl, appt.calBookingUid)
                : null;

          const googleCalLink =
            isScheduled && appt.scheduledAt
              ? buildGoogleCalendarUrl({
                  title: `Consulta Nutricional (${planName}) — Dra. Letícia Cabeça`,
                  startIso: appt.scheduledAt,
                  durationMinutes: 60,
                  details: `Atendimento nutricional online com Dra. Letícia Cabeça (CRN-7 20308). Sala Google Meet: ${appt.meetingUrl ?? ""}`,
                  location: appt.meetingUrl ?? "Google Meet",
                })
              : null;

          const whatsappConfirmUrl =
            mode === "demo" && isScheduled && appt.scheduledAt
              ? buildWhatsAppUrl(
                  `Olá, Dra. Letícia! Acabei de agendar minha ${appt.consultationNumber}ª consulta do plano ${planName} (Pedido #${orderId}) para ${new Date(
                    appt.scheduledAt
                  ).toLocaleString("pt-BR")}.\nSala Google Meet: ${appt.meetingUrl ?? "a confirmar"}`
                )
              : null;

          return (
            <div
              key={appt.id}
              className={cn(
                "flex flex-col justify-between rounded-[24px] border p-5 transition",
                isScheduled
                  ? "border-azul-300 bg-azul-50/50"
                  : isOpen
                    ? "border-wine-900 bg-cream-50 ring-1 ring-wine-900/20"
                    : "border-cream-200 bg-cream-50/40"
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sans text-[10px] font-bold tracking-[0.14em] text-wine-700 uppercase">
                    {ui.durationBadge}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 font-sans text-[9.5px] font-bold uppercase",
                      isCompleted
                        ? "bg-azul-500 text-wine-900"
                        : isScheduled
                          ? "bg-azul-100 text-azul-900"
                          : "bg-cream-200 text-wine-900"
                    )}
                  >
                    {isCompleted
                      ? ui.statusCompleted
                      : isScheduled
                        ? ui.statusScheduled
                        : ui.statusPending}
                  </span>
                </div>

                <h3 className="mt-3 font-display text-2xl font-medium text-wine-900">
                  {appt.consultationNumber === 1
                    ? ui.slotInitial
                    : ui.slotFollowup}
                </h3>

                {appt.scheduledAt && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-azul-900">
                    <CalendarCheck2 className="h-4 w-4 text-azul-800" />
                    {formatDateTime(appt.scheduledAt)}
                  </p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {isScheduled && appt.meetingUrl && (
                  <a
                    href={appt.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-4 py-2 font-sans text-[10px] font-semibold tracking-[0.08em] text-cream-50 uppercase hover:bg-wine-800"
                  >
                    <Video className="h-3.5 w-3.5" />
                    {ui.meetCta}
                  </a>
                )}

                {googleCalLink && (
                  <a
                    href={googleCalLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/20 bg-white px-3.5 py-2 font-sans text-[10px] font-semibold text-wine-900 uppercase hover:bg-cream-100"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    {ui.addGoogleCal}
                  </a>
                )}

                {whatsappConfirmUrl && (
                  <a
                    href={whatsappConfirmUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3.5 py-2 font-sans text-[10px] font-semibold text-white uppercase hover:bg-emerald-800"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    {ui.sendWhatsApp}
                  </a>
                )}

                {!isCompleted && changeUrl && (
                  <a
                    href={changeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[10px] font-semibold tracking-[0.08em] uppercase transition-colors",
                      isScheduled
                        ? "border border-wine-900/20 bg-white text-wine-900 hover:bg-cream-100"
                        : mode === "whatsapp"
                          ? "bg-emerald-700 text-white hover:bg-emerald-800"
                          : "bg-azul-500 text-wine-900 hover:bg-azul-600"
                    )}
                  >
                    {mode === "whatsapp" ? (
                      <MessageCircle className="h-3.5 w-3.5" />
                    ) : (
                      <ExternalLink className="h-3.5 w-3.5" />
                    )}
                    {mode === "calcom"
                      ? ui.rescheduleBtn
                      : isScheduled
                        ? ui.manualRescheduleBtn
                        : ui.manualBookBtn}
                  </a>
                )}

                {!isCompleted && !changeUrl && (
                  <button
                    type="button"
                    onClick={() => setActiveSlot(appt.consultationNumber)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[10px] font-semibold tracking-[0.08em] uppercase transition-colors",
                      isScheduled
                        ? "border border-wine-900/20 bg-white text-wine-900 hover:bg-cream-100"
                        : "bg-wine-900 text-cream-50 hover:bg-wine-800"
                    )}
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    {isScheduled ? ui.rescheduleBtn : ui.bookNowBtn}
                  </button>
                )}

                {isScheduled && mode === "demo" && (
                  <button
                    type="button"
                    onClick={() => onCancelDemo(appt.consultationNumber)}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-2 font-sans text-[10px] font-semibold text-ink-500 hover:text-red-700"
                  >
                    <RotateCcw className="h-3 w-3" />
                    {ui.cancelDemoBtn}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Calendário Visual Dinâmico (Cal.com Google Live OU Grade Interativa Visual) */}
      {activeSlot !== null && mode !== "whatsapp" && (
        <div className="mt-7 rounded-[26px] border border-wine-900/15 bg-cream-50/80 p-5 sm:p-7">
          {calBaseUrl ? (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs leading-relaxed text-ink-700">
                  {ui.calLiveNote}
                </p>
                <a
                  href={
                    buildCalBookingUrl({
                      baseUrl: calBaseUrl,
                      planSlug,
                      orderId,
                      consultationNumber: activeSlot,
                      name: patientName,
                      email: patientEmail,
                      embed: false,
                    })
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/20 bg-white px-4 py-2 font-sans text-[10.5px] font-semibold text-wine-900 uppercase hover:bg-cream-100"
                >
                  {ui.openExternalCal}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <div className="mt-4 overflow-hidden rounded-2xl border border-cream-200 bg-white">
                <iframe
                  title={`Cal.com ${planName}`}
                  src={
                    buildCalBookingUrl({
                      baseUrl: calBaseUrl,
                      planSlug,
                      orderId,
                      consultationNumber: activeSlot,
                      name: patientName,
                      email: patientEmail,
                      embed: true,
                    })
                  }
                  className="h-[640px] w-full border-0"
                />
              </div>
            </div>
          ) : (
            <div>
              {/* Legenda visual */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 pb-4">
                <p className="font-sans text-xs font-bold tracking-[0.12em] text-wine-900 uppercase">
                  {ui.pickDateLabel}
                </p>
                <div className="flex flex-wrap items-center gap-3 font-sans text-[10.5px] font-medium text-ink-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-azul-500" />
                    {ui.legendAvailable}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
                    {ui.legendBusy}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-wine-900" />
                    {ui.legendSelected}
                  </span>
                </div>
              </div>

              {/* Grade de 12 dias visuais */}
              <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                {upcomingDays.map((day, idx) => {
                  const selected = idx === selectedDayIdx;
                  const freeCount = DEMO_TIME_SLOTS.filter(
                    (s) => !busySlotKeys.has(makeSlotKey(day, s))
                  ).length;

                  return (
                    <button
                      key={day.toISOString()}
                      type="button"
                      onClick={() => {
                        setSelectedDayIdx(idx);
                        const firstFree = DEMO_TIME_SLOTS.find(
                          (s) => !busySlotKeys.has(makeSlotKey(day, s))
                        );
                        if (firstFree) setSelectedTime(firstFree);
                      }}
                      className={cn(
                        "rounded-2xl border px-3 py-3 text-center transition",
                        selected
                          ? "border-wine-900 bg-wine-900 text-cream-50 shadow-soft"
                          : "border-cream-300 bg-white text-ink-800 hover:border-wine-900/40"
                      )}
                    >
                      <span className="block font-sans text-[9.5px] font-semibold uppercase opacity-80">
                        {day.toLocaleDateString(locale, { weekday: "short" })}
                      </span>
                      <span className="mt-0.5 block font-display text-xl font-semibold">
                        {day.toLocaleDateString(locale, {
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>
                      <span
                        className={cn(
                          "mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[9px] font-semibold",
                          selected
                            ? "bg-white/15 text-cream-50"
                            : "bg-azul-50 text-azul-800"
                        )}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-azul-500" />
                        {freeCount} livre(s)
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Grade de Horários (Disponível vs Indisponível) */}
              <div className="mt-6">
                <p className="font-sans text-xs font-bold tracking-[0.12em] text-wine-900 uppercase">
                  {ui.pickTimeLabel}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                  {DEMO_TIME_SLOTS.map((slot) => {
                    const isBusy = busySlotKeys.has(
                      makeSlotKey(currentDay, slot)
                    );
                    const isSelected = !isBusy && selectedTime === slot;

                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={isBusy}
                        onClick={() => setSelectedTime(slot)}
                        className={cn(
                          "flex flex-col items-center justify-center rounded-2xl border px-3 py-2.5 font-sans transition",
                          isBusy
                            ? "cursor-not-allowed border-stone-200 bg-stone-100 text-stone-400 line-through"
                            : isSelected
                              ? "border-wine-900 bg-wine-900 text-cream-50 shadow-xs"
                              : "border-azul-300 bg-white text-wine-900 hover:border-wine-900"
                        )}
                      >
                        <span className="inline-flex items-center gap-1 text-xs font-bold">
                          {isBusy ? (
                            <Lock className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          {slot}
                        </span>
                        <span className="mt-0.5 text-[9.5px] font-semibold uppercase">
                          {isBusy ? ui.legendBusy : ui.legendAvailable}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={handleConfirmDemo}
                  className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-6 py-3 font-sans text-xs font-semibold tracking-[0.12em] text-cream-50 uppercase shadow-soft transition-colors hover:bg-wine-800"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {ui.confirmDemoSlot}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {agenda?.preConsultationNote && (
        <div className="mt-7 rounded-2xl border border-wine-900/10 bg-cream-50 p-5 text-xs leading-relaxed text-ink-700">
          <p className="font-sans font-bold tracking-[0.12em] text-wine-900 uppercase">
            {ui.noteTitle}
          </p>
          <p className="mt-2 whitespace-pre-line">{agenda.preConsultationNote}</p>
        </div>
      )}

      {/* Preparação pré-consulta */}
      <div className="mt-7 rounded-2xl bg-cream-50 p-5">
        <p className="font-sans text-xs font-bold tracking-[0.12em] text-wine-900 uppercase">
          {ui.prepTitle}
        </p>
        <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-700">
          {ui.prepItems.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-wine-900" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
