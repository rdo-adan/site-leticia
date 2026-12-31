"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarCheck2,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileDown,
  KeyRound,
  LayoutDashboard,
  LineChart,
  LogOut,
  Mail,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  UserRound,
  Utensils,
  Video,
} from "lucide-react";
import { AnamnesisWizard } from "@/components/patient/AnamnesisWizard";
import { DietPlanPanel } from "@/components/patient/DietPlanPanel";
import { ExtraConsultationPanel } from "@/components/patient/ExtraConsultationPanel";
import { InvoicesPanel } from "@/components/patient/InvoicesPanel";
import { ProfilePanel } from "@/components/patient/ProfilePanel";
import { PatientMaterialsPanel } from "@/components/patient/PatientMaterialsPanel";
import { ProgressPanel } from "@/components/patient/ProgressPanel";
import { SchedulePanel } from "@/components/patient/SchedulePanel";
import { usePatientProfile } from "@/components/patient/usePatientProfile";
import { useProgress } from "@/components/patient/useProgress";
import { LanguageSwitcher } from "@/components/layout/Navbar";
import {
  PanelShell,
  PanelShellLoading,
  type PanelAlert,
  type PanelLabels,
  type PanelNavGroup,
} from "@/components/panel/PanelShell";
import { useHashTab } from "@/components/panel/useHashTab";
import { DEMO_ORDER_STORAGE_KEY } from "@/components/sections/InscricaoContent";
import { SectionEyebrow } from "@/components/ui/EditorialElements";
import {
  EMPTY_ANAMNESIS_ANSWERS,
  type AiBodyAnalysisResult,
  type AnamnesisAnswers,
  type AnamnesisRecord,
  type AnamnesisStatus,
  type PatientUploadedFile,
} from "@/lib/anamnesis-schema";
import { type PatientAppointmentView } from "@/lib/calcom";
import { useLanguage, type Locale } from "@/lib/i18n/context";
import { getDictionary } from "@/lib/i18n/translations";
import { isDemoModeEnabled } from "@/lib/demo-auth";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { buildWhatsAppUrl, cn, formatBRL } from "@/lib/utils";

type PlanSlug = "start-nutri" | "lc30" | "lc60";
type PortalView =
  | "overview"
  | "anamnesis"
  | "diet"
  | "progress"
  | "invoices"
  | "schedule"
  | "extra"
  | "materials"
  | "profile";

interface PatientOrderView {
  rawOrderId: string;
  orderId: string;
  planSlug: PlanSlug;
  planName: string;
  finalAmountCents: number;
  couponCode: string | null;
  paymentStatus: string;
  clinicalStatus: string;
  customerName: string;
  customerEmail: string;
  consultationsCount: number;
  whatsappSupportDays: number;
}

const DEMO_ORDERS: Record<PlanSlug, PatientOrderView> = {
  "start-nutri": {
    rawOrderId: "DEMO-SN-01",
    orderId: "DEMO-SN-01",
    planSlug: "start-nutri",
    planName: "Start Nutri",
    finalAmountCents: 9000,
    couponCode: "TESTESTART",
    paymentStatus: "confirmed",
    clinicalStatus: "awaiting_anamnesis",
    customerName: "Paciente Demonstração",
    customerEmail: "paciente@exemplo.com",
    consultationsCount: 0,
    whatsappSupportDays: 0,
  },
  lc30: {
    rawOrderId: "DEMO-LC30-01",
    orderId: "DEMO-LC30-01",
    planSlug: "lc30",
    planName: "LC30",
    finalAmountCents: 18000,
    couponCode: "TESTE10",
    paymentStatus: "confirmed",
    clinicalStatus: "awaiting_anamnesis",
    customerName: "Paciente Demonstração",
    customerEmail: "paciente@exemplo.com",
    consultationsCount: 1,
    whatsappSupportDays: 30,
  },
  lc60: {
    rawOrderId: "DEMO-LC60-01",
    orderId: "DEMO-LC60-01",
    planSlug: "lc60",
    planName: "LC60",
    finalAmountCents: 32400,
    couponCode: "TESTE10",
    paymentStatus: "confirmed",
    clinicalStatus: "awaiting_anamnesis",
    customerName: "Paciente Demonstração",
    customerEmail: "paciente@exemplo.com",
    consultationsCount: 2,
    whatsappSupportDays: 60,
  },
};

function defaultAppointmentsForCount(
  orderId: string,
  count: number
): PatientAppointmentView[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `${orderId}-appt-${idx + 1}`,
    consultationNumber: idx + 1,
    status: "pending_schedule",
    scheduledAt: null,
    meetingUrl: null,
    calBookingUid: null,
  }));
}

function demoAnamnesisKey(slug: PlanSlug) {
  return `dra-leticia-demo-anamnesis-${slug}`;
}

function demoAppointmentsKey(slug: PlanSlug) {
  return `dra-leticia-demo-appts-${slug}`;
}

/** Endereço de cada seção (/paciente#dieta). */
const VIEW_HASH: Record<PortalView, string> = {
  overview: "resumo",
  anamnesis: "questionario",
  diet: "dieta",
  progress: "evolucao",
  invoices: "faturas",
  schedule: "agenda",
  extra: "consulta-avulsa",
  materials: "materiais",
  profile: "perfil",
};

const PANEL_COPY: Record<
  Locale,
  {
    groupCare: string;
    groupPlan: string;
    support: string;
    materials: string;
    privacy: string;
    backToSite: string;
    labels: PanelLabels;
  }
> = {
  "pt-BR": {
    groupCare: "Acompanhamento",
    groupPlan: "Plano e conta",
    support: "Falar no WhatsApp",
    materials: "Materiais",
    privacy: "Privacidade",
    backToSite: "Voltar ao site",
    labels: {
      loading: "Carregando...",
      menu: "Menu do painel",
      sections: "Seções do painel",
      openMenu: "Abrir menu",
      closeMenu: "Fechar menu",
      alerts: "Avisos",
      noAlerts: "Nenhuma pendência agora.",
      account: "Meu perfil",
    },
  },
  "en-US": {
    groupCare: "Care",
    groupPlan: "Plan & account",
    support: "WhatsApp support",
    materials: "Resources",
    privacy: "Privacy",
    backToSite: "Back to website",
    labels: {
      loading: "Loading...",
      menu: "Panel menu",
      sections: "Panel sections",
      openMenu: "Open menu",
      closeMenu: "Close menu",
      alerts: "Notifications",
      noAlerts: "Nothing pending right now.",
      account: "My profile",
    },
  },
  "es-ES": {
    groupCare: "Seguimiento",
    groupPlan: "Plan y cuenta",
    support: "Escribir por WhatsApp",
    materials: "Materiales",
    privacy: "Privacidad",
    backToSite: "Volver al sitio",
    labels: {
      loading: "Cargando...",
      menu: "Menú del panel",
      sections: "Secciones del panel",
      openMenu: "Abrir menú",
      closeMenu: "Cerrar menú",
      alerts: "Avisos",
      noAlerts: "No hay nada pendiente.",
      account: "Mi perfil",
    },
  },
};

const COPY: Record<
  Locale,
  {
    backHome: string;
    eyebrow: string;
    loginTitle: string;
    loginSubtitle: string;
    magicTab: string;
    passwordTab: string;
    emailLabel: string;
    passwordLabel: string;
    sendMagicBtn: string;
    signInBtn: string;
    magicSent: string;
    authError: string;
    demoBannerTitle: string;
    demoBannerBody: string;
    demoSwitchLabel: string;
    welcomePrefix: string;
    signOut: string;
    tabs: {
      overview: string;
      anamnesis: string;
      diet: string;
      progress: string;
      invoices: string;
      schedule: string;
      extra: string;
      profile: string;
    };
    noOrderTitle: string;
    noOrderBody: string;
    noOrderCta: string;
    activePlanLabel: string;
    statusPaid: string;
    statusPending: string;
    timelineTitle: string;
    steps: {
      payment: string;
      anamnesis: string;
      executionAsync: string;
      executionCall: (n: number) => string;
      dietsystem: string;
    };
    stepDone: string;
    stepNext: string;
    stepPending: string;
    anamnesisCardTitle: string;
    anamnesisCardBodyPending: string;
    anamnesisCardBodyDone: string;
    anamnesisBadgeDraft: string;
    anamnesisBadgeDone: string;
    anamnesisCtaOpen: string;
    anamnesisCtaView: string;
    scheduleCardTitle: string;
    scheduleCardBody: (n: number) => string;
    scheduleCardNone: string;
    scheduleCtaBook: string;
    scheduleCtaManage: string;
    scheduleBookedSummary: (done: number, total: number) => string;
    materialsCardTitle: string;
    materialsCardBody: string;
    materialsCta: string;
    supportCardTitle: string;
    supportCardBody: (days: number) => string;
    supportCardAsync: string;
    supportCta: string;
  }
> = {
  "pt-BR": {
    backHome: "Voltar para a página inicial",
    eyebrow: "Portal do Paciente",
    loginTitle: "Acesse sua Área do Paciente",
    loginSubtitle:
      "Entre com o mesmo e-mail usado na inscrição para acompanhar seu plano, preencher o questionário e agendar consultas.",
    magicTab: "Link mágico (sem senha)",
    passwordTab: "E-mail e senha",
    emailLabel: "Seu e-mail",
    passwordLabel: "Sua senha",
    sendMagicBtn: "Enviar link de acesso no e-mail",
    signInBtn: "Entrar na conta",
    magicSent:
      "Enviamos um link seguro de acesso para o seu e-mail! Confira sua caixa de entrada e spam.",
    authError:
      "Não foi possível autenticar. Confira o e-mail/senha ou tente o acesso por link mágico.",
    demoBannerTitle: "Modo Demonstração Interativo",
    demoBannerBody:
      "O Supabase/Cal.com ainda não está conectado no .env.local. Você pode testar livremente o Questionário de Saúde em 5 etapas (com PDF) e o agendamento interativo abaixo.",
    demoSwitchLabel: "Simular plano:",
    welcomePrefix: "Olá,",
    signOut: "Sair",
    tabs: {
      overview: "Visão Geral",
      anamnesis: "Questionário",
      diet: "Dieta & Compras",
      progress: "Evolução",
      invoices: "Faturas",
      schedule: "Agenda",
      extra: "Consulta avulsa",
      profile: "Meu perfil",
    },
    noOrderTitle: "Nenhuma inscrição encontrada ainda",
    noOrderBody:
      "Assim que você concluir sua inscrição, o acompanhamento completo do seu plano aparecerá aqui.",
    noOrderCta: "Fazer minha inscrição",
    activePlanLabel: "Plano contratado",
    statusPaid: "Pagamento confirmado",
    statusPending: "Aguardando pagamento",
    timelineTitle: "Linha do tempo do seu acompanhamento",
    steps: {
      payment: "Pagamento confirmado (Asaas)",
      anamnesis: "Questionário de Saúde / Anamnese",
      executionAsync: "Elaboração do plano (até 5 dias úteis)",
      executionCall: (n) =>
        n === 1
          ? "1 Consulta online ao vivo (50–60 min)"
          : "2 Consultas online (Inicial + Retorno 30 dias)",
      dietsystem: "Plano e substituições na Área do Paciente",
    },
    stepDone: "Concluído",
    stepNext: "Próxima etapa",
    stepPending: "Aguardando",
    anamnesisCardTitle: "Questionário de Saúde",
    anamnesisCardBodyPending:
      "Preencha sua anamnese em 5 etapas rápidas (rotina, treinos, histórico clínico e preferências alimentares). Você pode salvar rascunho a qualquer momento.",
    anamnesisCardBodyDone:
      "Anamnese enviada com sucesso para a Dra. Letícia! Você pode revisar suas respostas ou baixar o resumo em PDF.",
    anamnesisBadgeDraft: "Pendente / Rascunho",
    anamnesisBadgeDone: "Enviado",
    anamnesisCtaOpen: "Preencher Questionário",
    anamnesisCtaView: "Ver resumo / Baixar PDF",
    scheduleCardTitle: "Consultas por Videochamada",
    scheduleCardBody: (n) =>
      `Seu plano inclui ${n} ${
        n === 1 ? "consulta ao vivo" : "consultas ao vivo"
      } via Google Meet com agenda integrada ao Cal.com.`,
    scheduleCardNone:
      "O Start Nutri é 100% assíncrono (sem videochamada), com foco em praticidade e entrega em até 5 dias úteis após o questionário.",
    scheduleCtaBook: "Agendar consulta",
    scheduleCtaManage: "Gerenciar agendamentos",
    scheduleBookedSummary: (done, total) =>
      `${done} de ${total} ${total === 1 ? "consulta agendada" : "consultas agendadas"}`,
    materialsCardTitle: "Materiais e Guias do Plano",
    materialsCardBody:
      "Abra os materiais exclusivos do seu plano e baixe os guias gratuitos em PDF.",
    materialsCta: "Abrir Biblioteca de Materiais",
    supportCardTitle: "Suporte WhatsApp Business",
    supportCardBody: (days) =>
      `Seu plano inclui suporte direto via WhatsApp por ${days} dias para dúvidas sobre o plano e ajustes na rotina.`,
    supportCardAsync:
      "Precisa de ajuda com sua inscrição ou acesso à Área do Paciente? Fale conosco pelo WhatsApp Business.",
    supportCta: "Falar no WhatsApp Business",
  },
  "en-US": {
    backHome: "Back to home",
    eyebrow: "Patient Portal",
    loginTitle: "Sign in to your Patient Portal",
    loginSubtitle:
      "Use the same email from your registration to track your plan, complete your health intake, and book consultations.",
    magicTab: "Magic Link (passwordless)",
    passwordTab: "Email & password",
    emailLabel: "Your email",
    passwordLabel: "Your password",
    sendMagicBtn: "Send login link to email",
    signInBtn: "Sign in",
    magicSent:
      "We sent a secure sign-in link to your email! Please check your inbox and spam folder.",
    authError:
      "Could not sign in. Please verify your email/password or use the magic link option.",
    demoBannerTitle: "Interactive Demo Mode",
    demoBannerBody:
      "Supabase/Cal.com are not connected in .env.local yet. Test the full 5-step Health Questionnaire (with PDF export) and interactive booking below.",
    demoSwitchLabel: "Preview plan:",
    welcomePrefix: "Hello,",
    signOut: "Sign out",
    tabs: {
      overview: "Overview",
      anamnesis: "Questionnaire",
      diet: "Diet & Shopping",
      progress: "Progress",
      invoices: "Invoices",
      schedule: "Schedule",
      extra: "Extra consultation",
      profile: "My profile",
    },
    noOrderTitle: "No active enrollment found yet",
    noOrderBody:
      "As soon as you complete registration, your full plan timeline will appear right here.",
    noOrderCta: "Start registration",
    activePlanLabel: "Active plan",
    statusPaid: "Payment confirmed",
    statusPending: "Awaiting payment",
    timelineTitle: "Your care timeline",
    steps: {
      payment: "Payment confirmed (Asaas)",
      anamnesis: "Health & Lifestyle Questionnaire",
      executionAsync: "Plan design (up to 5 business days)",
      executionCall: (n) =>
        n === 1
          ? "1 Live online consultation (50–60 min)"
          : "2 Live online consultations (Initial + 30-day review)",
      dietsystem: "Meal plan & swaps in your Patient Area",
    },
    stepDone: "Done",
    stepNext: "Next step",
    stepPending: "Upcoming",
    anamnesisCardTitle: "Health Questionnaire",
    anamnesisCardBodyPending:
      "Complete your 5-step clinical intake (goals, routine, workouts, health history, and food preferences). Save as draft anytime.",
    anamnesisCardBodyDone:
      "Intake submitted to Dr. Letícia! Review your summary or download a formatted PDF copy.",
    anamnesisBadgeDraft: "Pending / Draft",
    anamnesisBadgeDone: "Submitted",
    anamnesisCtaOpen: "Complete Questionnaire",
    anamnesisCtaView: "View summary / Download PDF",
    scheduleCardTitle: "Video Consultations",
    scheduleCardBody: (n) =>
      `Your plan includes ${n} live ${
        n === 1 ? "consultation" : "consultations"
      } via Google Meet synced with Cal.com.`,
    scheduleCardNone:
      "Start Nutri is 100% asynchronous (no video call), designed for busy schedules with delivery within 5 business days after intake.",
    scheduleCtaBook: "Book consultation",
    scheduleCtaManage: "Manage bookings",
    scheduleBookedSummary: (done, total) =>
      `${done} of ${total} ${total === 1 ? "consultation booked" : "consultations booked"}`,
    materialsCardTitle: "Guides & Resources",
    materialsCardBody:
      "Open your plan's exclusive materials and download the free PDF guides.",
    materialsCta: "Open Resource Library",
    supportCardTitle: "WhatsApp Business Support",
    supportCardBody: (days) =>
      `Your plan includes ${days} days of direct WhatsApp support for daily meal questions and adjustments.`,
    supportCardAsync:
      "Need help with your registration or Patient Area access? Message us on WhatsApp Business.",
    supportCta: "Chat on WhatsApp Business",
  },
  "es-ES": {
    backHome: "Volver al inicio",
    eyebrow: "Portal del Paciente",
    loginTitle: "Accede a tu Área de Paciente",
    loginSubtitle:
      "Entra con el correo usado en tu inscripción para seguir tu plan, completar tu anamnesis y reservar consultas.",
    magicTab: "Enlace mágico (sin contraseña)",
    passwordTab: "Correo y contraseña",
    emailLabel: "Tu correo",
    passwordLabel: "Tu contraseña",
    sendMagicBtn: "Enviar enlace de acceso al correo",
    signInBtn: "Iniciar sesión",
    magicSent:
      "¡Hemos enviado un enlace seguro de acceso a tu correo! Revisa tu bandeja de entrada.",
    authError:
      "No se pudo iniciar sesión. Revisa correo/contraseña o utiliza el enlace mágico.",
    demoBannerTitle: "Modo Demostración Interactivo",
    demoBannerBody:
      "Supabase/Cal.com aún no están conectados en .env.local. Puedes probar el Cuestionario de Salud en 5 pasos (con PDF) y la reserva de consultas abajo.",
    demoSwitchLabel: "Simular plan:",
    welcomePrefix: "Hola,",
    signOut: "Cerrar sesión",
    tabs: {
      overview: "Resumen",
      anamnesis: "Cuestionario",
      diet: "Dieta y Compras",
      progress: "Evolución",
      invoices: "Facturas",
      schedule: "Agenda",
      extra: "Consulta adicional",
      profile: "Mi perfil",
    },
    noOrderTitle: "Todavía no hay inscripciones activas",
    noOrderBody:
      "En cuanto completes tu inscripción, aquí aparecerá el seguimiento completo de tu plan.",
    noOrderCta: "Ir a inscripción",
    activePlanLabel: "Plan contratado",
    statusPaid: "Pago confirmado",
    statusPending: "Pendiente de pago",
    timelineTitle: "Tu hoja de ruta nutricional",
    steps: {
      payment: "Pago confirmado (Asaas)",
      anamnesis: "Cuestionario de Salud / Anamnesis",
      executionAsync: "Diseño del plan (hasta 5 días laborables)",
      executionCall: (n) =>
        n === 1
          ? "1 Consulta online en directo (50–60 min)"
          : "2 Consultas online (Inicial + Revisión 30 días)",
      dietsystem: "Plan y equivalencias en tu Área de Paciente",
    },
    stepDone: "Completado",
    stepNext: "Siguiente paso",
    stepPending: "Pendiente",
    anamnesisCardTitle: "Cuestionario de Salud",
    anamnesisCardBodyPending:
      "Completa tu anamnesis en 5 pasos (objetivos, rutina, entrenamiento, salud clínica y alimentación). Puedes guardar borrador en cualquier momento.",
    anamnesisCardBodyDone:
      "¡Anamnesis enviada a la Dra. Letícia! Puedes revisar el resumen o descargar una copia en PDF.",
    anamnesisBadgeDraft: "Pendiente / Borrador",
    anamnesisBadgeDone: "Enviado",
    anamnesisCtaOpen: "Completar Cuestionario",
    anamnesisCtaView: "Ver resumen / Descargar PDF",
    scheduleCardTitle: "Consultas por Videollamada",
    scheduleCardBody: (n) =>
      `Tu plan incluye ${n} ${
        n === 1 ? "consulta en directo" : "consultas en directo"
      } por Google Meet integrada con Cal.com.`,
    scheduleCardNone:
      "Start Nutri es 100% asíncrono (sin videollamada), pensado para máxima practicidad con entrega en hasta 5 días laborables tras el cuestionario.",
    scheduleCtaBook: "Reservar consulta",
    scheduleCtaManage: "Gestionar reservas",
    scheduleBookedSummary: (done, total) =>
      `${done} de ${total} ${total === 1 ? "consulta reservada" : "consultas reservadas"}`,
    materialsCardTitle: "Guías y Recursos del Plan",
    materialsCardBody:
      "Abre los materiales exclusivos de tu plan y descarga las guías gratuitas en PDF.",
    materialsCta: "Abrir Biblioteca de Recursos",
    supportCardTitle: "Soporte WhatsApp Business",
    supportCardBody: (days) =>
      `Tu plan incluye soporte directo por WhatsApp durante ${days} días para dudas y ajustes del plan.`,
    supportCardAsync:
      "¿Necesitas ayuda con tu inscripción o acceso al Área de Paciente? Escríbenos por WhatsApp Business.",
    supportCta: "Escribir por WhatsApp Business",
  },
};

export function PacienteContent() {
  const { locale, setLocale } = useLanguage();
  const ui = COPY[locale];
  const supabaseReady = isSupabaseConfigured();

  // Auth states (Supabase live)
  const [checkingAuth, setCheckingAuth] = useState(supabaseReady);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<"magic" | "password">("magic");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [magicSent, setMagicSent] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Order + Anamnesis + Appointments
  const [order, setOrder] = useState<PatientOrderView | null>(null);
  const [demoSlug, setDemoSlug] = useState<PlanSlug>("lc60");
  const [selectedView, goToView] = useHashTab<PortalView>(VIEW_HASH, "overview");

  const [anamnesis, setAnamnesis] = useState<AnamnesisRecord>({
    status: "draft",
    answers: EMPTY_ANAMNESIS_ANSWERS,
    files: [],
    aiAnalysis: null,
    submittedAt: null,
    updatedAt: null,
  });

  const [appointments, setAppointments] = useState<PatientAppointmentView[]>(
    []
  );

  const profileState = usePatientProfile(supabaseReady, !supabaseReady || Boolean(userEmail));

  const progressState = useProgress(supabaseReady, !supabaseReady || Boolean(userEmail));

  // Carrega dados do Modo Demo a partir do localStorage para o plano selecionado
  const hydrateDemoState = useCallback((slug: PlanSlug, baseOrder: PatientOrderView) => {
    setOrder(baseOrder);

    try {
      const savedAnamnesis = window.localStorage.getItem(demoAnamnesisKey(slug));
      if (savedAnamnesis) {
        const parsed = JSON.parse(savedAnamnesis) as AnamnesisRecord;
        setAnamnesis({
          status: parsed.status ?? "draft",
          answers: { ...EMPTY_ANAMNESIS_ANSWERS, ...(parsed.answers ?? {}) },
          files: Array.isArray(parsed.files) ? parsed.files : [],
          aiAnalysis: parsed.aiAnalysis ?? null,
          submittedAt: parsed.submittedAt ?? null,
          updatedAt: parsed.updatedAt ?? null,
        });
      } else {
        setAnamnesis({
          status: "draft",
          answers: EMPTY_ANAMNESIS_ANSWERS,
          files: [],
          aiAnalysis: null,
          submittedAt: null,
          updatedAt: null,
        });
      }
    } catch {
      setAnamnesis({
        status: "draft",
        answers: EMPTY_ANAMNESIS_ANSWERS,
        files: [],
        aiAnalysis: null,
        submittedAt: null,
        updatedAt: null,
      });
    }

    try {
      const savedAppts = window.localStorage.getItem(demoAppointmentsKey(slug));
      if (savedAppts) {
        setAppointments(JSON.parse(savedAppts) as PatientAppointmentView[]);
      } else {
        setAppointments(
          defaultAppointmentsForCount(
            baseOrder.rawOrderId,
            baseOrder.consultationsCount
          )
        );
      }
    } catch {
      setAppointments(
        defaultAppointmentsForCount(
          baseOrder.rawOrderId,
          baseOrder.consultationsCount
        )
      );
    }
  }, []);

  // Carrega sessão real do Supabase OU pedido simulado no localStorage
  useEffect(() => {
    if (!supabaseReady) {
      let chosenSlug: PlanSlug = "lc60";
      let initialOrder: PatientOrderView = DEMO_ORDERS.lc60;

      try {
        const raw = window.localStorage.getItem(DEMO_ORDER_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          const slug: PlanSlug =
            parsed.planSlug === "start-nutri" ||
            parsed.planSlug === "lc30" ||
            parsed.planSlug === "lc60"
              ? parsed.planSlug
              : "lc60";
          chosenSlug = slug;
          initialOrder = {
            rawOrderId: parsed.orderId || DEMO_ORDERS[slug].rawOrderId,
            orderId: parsed.orderId || DEMO_ORDERS[slug].orderId,
            planSlug: slug,
            planName: parsed.planName || DEMO_ORDERS[slug].planName,
            finalAmountCents:
              parsed.finalAmountCents ?? DEMO_ORDERS[slug].finalAmountCents,
            couponCode: parsed.couponCode ?? null,
            paymentStatus: "confirmed",
            clinicalStatus: "awaiting_anamnesis",
            customerName: parsed.customerName || DEMO_ORDERS[slug].customerName,
            customerEmail:
              parsed.customerEmail || DEMO_ORDERS[slug].customerEmail,
            consultationsCount: DEMO_ORDERS[slug].consultationsCount,
            whatsappSupportDays: DEMO_ORDERS[slug].whatsappSupportDays,
          };
        }
      } catch {
        // noop
      }

      setDemoSlug(chosenSlug);
      hydrateDemoState(chosenSlug, initialOrder);
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    const loadSession = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setUserEmail(null);
        setCheckingAuth(false);
        return;
      }

      setUserEmail(user.email ?? "");

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, email")
        .eq("id", user.id)
        .maybeSingle();

      // Mostra o pedido pago mais recente; uma renovação ainda não paga não
      // "esconde" o plano em andamento. Sem pedido pago, mostra o mais recente.
      const { data: recentOrders } = await supabase
        .from("orders")
        .select(
          "id, final_amount_cents, coupon_code_snapshot, payment_status, clinical_status, plans(slug, name, consultations_count, whatsapp_support_days)"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10);
      const latestOrder =
        (recentOrders ?? []).find(
          (o) => o.payment_status === "confirmed" || o.payment_status === "received"
        ) ??
        recentOrders?.[0] ??
        null;

      if (latestOrder) {
        const p = Array.isArray(latestOrder.plans)
          ? latestOrder.plans[0]
          : latestOrder.plans;
        const slug: PlanSlug =
          p?.slug === "start-nutri" || p?.slug === "lc30" || p?.slug === "lc60"
            ? p.slug
            : "start-nutri";
        const consultationsCount = p?.consultations_count ?? 0;

        setOrder({
          rawOrderId: latestOrder.id,
          orderId: latestOrder.id.slice(0, 8).toUpperCase(),
          planSlug: slug,
          planName: p?.name ?? slug,
          finalAmountCents: latestOrder.final_amount_cents,
          couponCode: latestOrder.coupon_code_snapshot,
          paymentStatus: latestOrder.payment_status,
          clinicalStatus: latestOrder.clinical_status,
          customerName: profile?.full_name || user.email || "",
          customerEmail: profile?.email || user.email || "",
          consultationsCount,
          whatsappSupportDays: p?.whatsapp_support_days ?? 0,
        });

        // Carrega Anamnese real do pedido + parecer IA + arquivos da pasta do paciente
        const { data: formRow } = await supabase
          .from("anamnesis_forms")
          .select("status, answers, ai_body_analysis, submitted_at, updated_at")
          .eq("order_id", latestOrder.id)
          .maybeSingle();

        const { data: fileRows } = await supabase
          .from("patient_files")
          .select("id, category, file_name, mime_type, size_bytes, storage_path, created_at")
          .eq("order_id", latestOrder.id)
          .order("created_at", { ascending: true });

        const mappedFiles: PatientUploadedFile[] = (fileRows ?? [])
          .filter((f) => f.category !== "report_pdf")
          .map((f) => ({
            id: f.id,
            category: f.category as PatientUploadedFile["category"],
            fileName: f.file_name,
            mimeType: f.mime_type,
            sizeBytes: f.size_bytes,
            storagePath: f.storage_path,
            uploadedAt: f.created_at,
          }));

        if (formRow) {
          setAnamnesis({
            status: (formRow.status as AnamnesisStatus) || "draft",
            answers: {
              ...EMPTY_ANAMNESIS_ANSWERS,
              ...((formRow.answers as Partial<AnamnesisAnswers>) ?? {}),
            },
            files: mappedFiles,
            aiAnalysis:
              (formRow.ai_body_analysis as AiBodyAnalysisResult | null) ?? null,
            submittedAt: formRow.submitted_at,
            updatedAt: formRow.updated_at,
          });
        } else if (mappedFiles.length > 0) {
          setAnamnesis((prev) => ({ ...prev, files: mappedFiles }));
        }

        // Carrega Consultas reais do pedido
        const { data: apptRows } = await supabase
          .from("appointments")
          .select(
            "id, consultation_number, status, scheduled_at, meeting_url, cal_booking_uid"
          )
          .eq("order_id", latestOrder.id)
          .order("consultation_number", { ascending: true });

        if (apptRows && apptRows.length > 0) {
          setAppointments(
            apptRows.map((a) => ({
              id: a.id,
              consultationNumber: a.consultation_number,
              status: a.status as PatientAppointmentView["status"],
              scheduledAt: a.scheduled_at,
              meetingUrl: a.meeting_url,
              calBookingUid: a.cal_booking_uid,
            }))
          );
        } else {
          setAppointments(
            defaultAppointmentsForCount(latestOrder.id, consultationsCount)
          );
        }
      }

      setCheckingAuth(false);
    };

    loadSession();
  }, [supabaseReady, hydrateDemoState]);

  const handleSwitchDemoPlan = (slug: PlanSlug) => {
    setDemoSlug(slug);
    goToView("overview");
    hydrateDemoState(slug, DEMO_ORDERS[slug]);
  };

  const handleAnamnesisSaved = (
    nextAnswers: AnamnesisAnswers,
    nextStatus: AnamnesisStatus,
    nextSubmittedAt: string | null,
    nextFiles: PatientUploadedFile[],
    nextAiAnalysis: AiBodyAnalysisResult | null
  ) => {
    const record: AnamnesisRecord = {
      status: nextStatus,
      answers: nextAnswers,
      files: nextFiles,
      aiAnalysis: nextAiAnalysis,
      submittedAt: nextSubmittedAt,
      updatedAt: new Date().toISOString(),
    };
    setAnamnesis(record);

    if (!supabaseReady && order) {
      // Modo demonstração: não grava a análise corporal (dado de saúde) em texto
      // puro no navegador; ela é recalculada quando o paciente roda a análise.
      const demoRecord: AnamnesisRecord = { ...record, aiAnalysis: null };
      try {
        window.localStorage.setItem(
          demoAnamnesisKey(order.planSlug),
          JSON.stringify(demoRecord)
        );
      } catch {
        // Caso imagens excedam a cota de 5MB do localStorage, persiste sem os binários
        try {
          window.localStorage.setItem(
            demoAnamnesisKey(order.planSlug),
            JSON.stringify({
              ...demoRecord,
              files: nextFiles.map((f) => ({ ...f, dataUrl: undefined })),
            })
          );
        } catch {
          // noop
        }
      }
      if (nextStatus === "submitted") {
        setOrder((prev) =>
          prev
            ? {
                ...prev,
                clinicalStatus:
                  prev.consultationsCount > 0
                    ? "awaiting_schedule"
                    : "in_preparation",
              }
            : prev
        );
      }
    } else if (nextStatus === "submitted") {
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              clinicalStatus:
                prev.consultationsCount > 0
                  ? prev.clinicalStatus === "awaiting_anamnesis"
                    ? "awaiting_schedule"
                    : prev.clinicalStatus
                  : "in_preparation",
            }
          : prev
      );
    }
  };

  const handleBookDemoSlot = (
    consultationNumber: number,
    scheduledAtIso: string
  ) => {
    if (!order) return;
    const nextList: PatientAppointmentView[] = appointments.map((a) =>
      a.consultationNumber === consultationNumber
        ? {
            ...a,
            status: "scheduled",
            scheduledAt: scheduledAtIso,
            meetingUrl: `https://meet.google.com/demo-lc-${consultationNumber}`,
            calBookingUid: `demo-${Date.now()}`,
          }
        : a
    );
    setAppointments(nextList);

    try {
      window.localStorage.setItem(
        demoAppointmentsKey(order.planSlug),
        JSON.stringify(nextList)
      );
    } catch {
      // noop
    }

    setOrder((prev) =>
      prev ? { ...prev, clinicalStatus: "in_preparation" } : prev
    );
  };

  const handleCancelDemoSlot = (consultationNumber: number) => {
    if (!order) return;
    const nextList: PatientAppointmentView[] = appointments.map((a) =>
      a.consultationNumber === consultationNumber
        ? {
            ...a,
            status: "pending_schedule",
            scheduledAt: null,
            meetingUrl: null,
            calBookingUid: null,
          }
        : a
    );
    setAppointments(nextList);

    try {
      window.localStorage.setItem(
        demoAppointmentsKey(order.planSlug),
        JSON.stringify(nextList)
      );
    } catch {
      // noop
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;

    setAuthLoading(true);
    setAuthError(null);
    setMagicSent(false);

    if (authMode === "magic") {
      const { error } = await supabase.auth.signInWithOtp({
        email: loginEmail.trim().toLowerCase(),
        options: {
          emailRedirectTo: `${window.location.origin}/paciente`,
        },
      });
      setAuthLoading(false);
      if (error) {
        setAuthError(ui.authError);
      } else {
        setMagicSent(true);
      }
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim().toLowerCase(),
      password: loginPassword,
    });
    setAuthLoading(false);
    if (error) {
      setAuthError(ui.authError);
    } else {
      window.location.reload();
    }
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUserEmail(null);
    setOrder(null);
  };

  // Sem Supabase e sem modo demonstração explícito: área indisponível
  // (nunca abre um portal de teste no site publicado).
  if (!supabaseReady && !isDemoModeEnabled()) {
    return (
      <section className="bg-cream-editorial py-12 sm:py-20">
        <div className="mx-auto max-w-lg rounded-[30px] bg-white p-7 text-center shadow-card sm:p-10">
          <h1 className="font-display text-3xl font-medium text-wine-900">
            Área do Paciente em manutenção
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-700">
            Volte em instantes. Se precisar de algo agora, fale com a Dra. Letícia pelo WhatsApp.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-1.5 font-sans text-xs font-semibold tracking-[0.12em] text-wine-900 uppercase hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {ui.backHome}
          </Link>
        </div>
      </section>
    );
  }

  // Tela de Login quando Supabase está ativo e paciente ainda não logou
  if (supabaseReady && !checkingAuth && !userEmail) {
    return (
      <section className="bg-cream-editorial py-12 sm:py-20">
        <div className="mx-auto max-w-lg px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold tracking-[0.12em] text-wine-900 uppercase hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {ui.backHome}
          </Link>

          <div className="mt-7 rounded-[30px] bg-white p-7 shadow-card sm:p-10">
            <SectionEyebrow label={ui.eyebrow} />
            <h1 className="mt-4 font-display text-4xl font-medium text-wine-900">
              {ui.loginTitle}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-700">
              {ui.loginSubtitle}
            </p>

            <div className="mt-6 inline-flex w-full rounded-full bg-cream-100 p-1">
              <button
                type="button"
                onClick={() => setAuthMode("magic")}
                className={cn(
                  "flex-1 rounded-full py-2 font-sans text-[11px] font-semibold uppercase transition",
                  authMode === "magic"
                    ? "bg-wine-900 text-cream-50"
                    : "text-ink-700"
                )}
              >
                {ui.magicTab}
              </button>
              <button
                type="button"
                onClick={() => setAuthMode("password")}
                className={cn(
                  "flex-1 rounded-full py-2 font-sans text-[11px] font-semibold uppercase transition",
                  authMode === "password"
                    ? "bg-wine-900 text-cream-50"
                    : "text-ink-700"
                )}
              >
                {ui.passwordTab}
              </button>
            </div>

            {magicSent ? (
              <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
                <CheckCircle2 className="mb-2 h-6 w-6 text-emerald-700" />
                {ui.magicSent}
              </div>
            ) : (
              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="paciente-email" className="block font-sans text-xs font-semibold text-wine-900">
                    {ui.emailLabel}
                  </label>
                  <input
                    id="paciente-email"
                    name="email" autoComplete="email" spellCheck={false}
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="voce@email.com"
                    className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
                  />
                </div>

                {authMode === "password" && (
                  <div>
                    <label htmlFor="paciente-password" className="block font-sans text-xs font-semibold text-wine-900">
                      {ui.passwordLabel}
                    </label>
                    <input
                      id="paciente-password"
                      name="password" autoComplete="current-password"
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/50 px-4 py-3 text-sm text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                {authError && (
                  <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-wine-900 px-6 py-3.5 font-sans text-xs font-semibold tracking-[0.12em] text-cream-50 uppercase shadow-soft transition-colors hover:bg-wine-800 disabled:opacity-60"
                >
                  {authMode === "magic" ? (
                    <Mail className="h-4 w-4" />
                  ) : (
                    <KeyRound className="h-4 w-4" />
                  )}
                  {authMode === "magic" ? ui.sendMagicBtn : ui.signInBtn}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    );
  }

  const isPaid =
    order?.paymentStatus === "confirmed" || order?.paymentStatus === "received";

  const anamnesisDone =
    anamnesis.status === "submitted" || anamnesis.status === "reviewed";

  const bookedCount = appointments.filter(
    (a) => a.status === "scheduled" || a.status === "completed"
  ).length;

  const isDelivered =
    order?.clinicalStatus === "delivered_dietsystem" ||
    order?.clinicalStatus === "completed";

  const timelineSteps = order
    ? [
        {
          label: ui.steps.payment,
          state: isPaid ? "done" : "next",
        },
        {
          label: ui.steps.anamnesis,
          state: anamnesisDone ? "done" : isPaid ? "next" : "pending",
        },
        {
          label:
            order.consultationsCount > 0
              ? ui.steps.executionCall(order.consultationsCount)
              : ui.steps.executionAsync,
          state:
            order.consultationsCount > 0
              ? bookedCount >= 1
                ? "done"
                : anamnesisDone
                  ? "next"
                  : "pending"
              : isDelivered
                ? "done"
                : anamnesisDone
                  ? "next"
                  : "pending",
        },
        {
          label: ui.steps.dietsystem,
          state: isDelivered
            ? "done"
            : (order.consultationsCount > 0 && bookedCount >= 1) ||
                (order.consultationsCount === 0 && anamnesisDone)
              ? "next"
              : "pending",
        },
      ]
    : [];

  const supportUrl = buildWhatsAppUrl(
    order
      ? `Olá, Dra. Letícia! Sou paciente do plano ${order.planName} (Pedido ${order.orderId}) e gostaria de tirar uma dúvida.`
      : "Olá, Dra. Letícia! Preciso de suporte na Área do Paciente."
  );

  const nextScheduledAppt = appointments.find(
    (a) => a.status === "scheduled" && a.scheduledAt
  );

  // Start Nutri não tem agenda: um endereço antigo (#agenda) cai na visão geral.
  const activeView: PortalView =
    !order || (selectedView === "schedule" && order.consultationsCount === 0)
      ? "overview"
      : selectedView;

  const panel = PANEL_COPY[locale];
  const firstName = order?.customerName.split(" ")[0] ?? "";
  const initials = (firstName || userEmail || "P").slice(0, 1).toUpperCase();
  const navGroups: PanelNavGroup<PortalView>[] = [
    {
      label: panel.groupCare,
      items: [
        {
          id: "overview",
          label: ui.tabs.overview,
          title: order ? `${ui.welcomePrefix} ${firstName}` : ui.tabs.overview,
          subtitle: order ? `${order.customerEmail} · Pedido #${order.orderId}` : undefined,
          icon: LayoutDashboard,
        },
        ...(order
          ? [
              {
                id: "anamnesis" as const,
                label: ui.tabs.anamnesis,
                title: ui.tabs.anamnesis,
                icon: ClipboardCheck,
              },
              {
                id: "diet" as const,
                label: ui.tabs.diet,
                title: ui.tabs.diet,
                icon: Utensils,
              },
              {
                id: "progress" as const,
                label: ui.tabs.progress,
                title: ui.tabs.progress,
                icon: LineChart,
              },
            ]
          : []),
        ...(order && order.consultationsCount > 0
          ? [
              {
                id: "schedule" as const,
                label: ui.tabs.schedule,
                title: ui.tabs.schedule,
                icon: Calendar,
                count: bookedCount,
              },
            ]
          : []),
        ...(order
          ? [
              {
                id: "extra" as const,
                label: ui.tabs.extra,
                title: ui.tabs.extra,
                icon: CalendarPlus,
              },
              {
                id: "materials" as const,
                label: panel.materials,
                title: panel.materials,
                icon: FileDown,
              },
            ]
          : []),
      ],
    },
    ...(order
      ? [
          {
            label: panel.groupPlan,
            items: [
              {
                id: "invoices" as const,
                label: ui.tabs.invoices,
                title: ui.tabs.invoices,
                icon: CreditCard,
              },
              {
                id: "profile" as const,
                label: ui.tabs.profile,
                title: ui.tabs.profile,
                icon: UserRound,
              },
            ],
          },
        ]
      : []),
  ];

  const alerts: PanelAlert[] = order
    ? [
        !isPaid && { label: ui.statusPending, onOpen: () => goToView("invoices") },
        !anamnesisDone && {
          label: ui.anamnesisCtaOpen,
          onOpen: () => goToView("anamnesis"),
        },
        order.consultationsCount > bookedCount && {
          label: ui.scheduleCtaBook,
          onOpen: () => goToView("schedule"),
        },
      ].filter((a): a is PanelAlert => Boolean(a))
    : [];

  // Enquanto confere a sessão, evita piscar "nenhuma inscrição".
  if (checkingAuth) return <PanelShellLoading label={panel.labels.loading} />;

  return (
    <PanelShell
      groups={navGroups}
      activeTab={activeView}
      onSelectTab={goToView}
      panelName={ui.eyebrow}
      labels={panel.labels}
      alerts={alerts}
      user={{
        initials,
        photoUrl: profileState.profile?.photoUrl,
        name: order?.customerName ?? "",
        email: order?.customerEmail ?? userEmail ?? "",
      }}
      onOpenAccount={order ? () => goToView("profile") : undefined}
      topExtra={
        <LanguageSwitcher
          locale={locale}
          setLocale={setLocale}
          ariaLabel={getDictionary(locale).nav.languageAria}
        />
      }
      sidebarFooter={
        <>
          <a
            href={supportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pnl-nav-item"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {panel.support}
          </a>
          {!order && (
            <Link href="/materiais" className="pnl-nav-item">
              <FileDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              {panel.materials}
            </Link>
          )}
          <Link href="/privacidade" className="pnl-nav-item">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            {panel.privacy}
          </Link>
          <Link href="/" className="pnl-nav-item">
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            {panel.backToSite}
          </Link>
          {supabaseReady && userEmail && (
            <button type="button" onClick={handleSignOut} className="pnl-nav-item">
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              {ui.signOut}
            </button>
          )}
        </>
      }
    >
        {/* Banner interativo quando em modo Demo (sem Supabase configurado) */}
        {!supabaseReady && (
          <div className="pnl-card mb-5 p-5">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <p className="inline-flex items-center gap-1.5 font-sans text-[10px] font-bold tracking-[0.16em] text-wine-700 uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  {ui.demoBannerTitle}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-700">
                  {ui.demoBannerBody}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-sans text-[11px] font-semibold text-ink-500">
                  {ui.demoSwitchLabel}
                </span>
                {(["start-nutri", "lc30", "lc60"] as const).map((slug) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => handleSwitchDemoPlan(slug)}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 font-sans text-[10px] font-semibold tracking-[0.1em] uppercase transition",
                      demoSlug === slug
                        ? "bg-wine-900 text-cream-50"
                        : "bg-cream-100 text-wine-900 hover:bg-cream-200"
                    )}
                  >
                    {slug === "start-nutri" ? "Start Nutri" : slug.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {!order ? (
          <div className="pnl-card p-8 text-center sm:p-12">
            <h2 className="font-display text-4xl font-medium text-wine-900">
              {ui.noOrderTitle}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-ink-700">
              {ui.noOrderBody}
            </p>
            <div className="mt-7">
              <Link
                href="/inscricao"
                className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-7 py-3.5 font-sans text-xs font-semibold tracking-[0.12em] text-cream-50 uppercase hover:bg-wine-800"
              >
                {ui.noOrderCta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {activeView === "anamnesis" ? (
              <AnamnesisWizard
                orderId={order.rawOrderId}
                planName={order.planName}
                hasLiveConsultation={order.consultationsCount > 0}
                patientName={order.customerName}
                patientEmail={order.customerEmail}
                status={anamnesis.status}
                initialAnswers={anamnesis.answers}
                initialFiles={anamnesis.files ?? []}
                initialAiAnalysis={anamnesis.aiAnalysis ?? null}
                submittedAt={anamnesis.submittedAt}
                isDemoMode={!supabaseReady}
                paymentStatusText={isPaid ? ui.statusPaid : ui.statusPending}
                nextScheduledAt={nextScheduledAppt?.scheduledAt ?? null}
                nextMeetingUrl={nextScheduledAppt?.meetingUrl ?? null}
                onSaved={handleAnamnesisSaved}
                onBack={() => goToView("overview")}
                onGoToSchedule={
                  order.consultationsCount > 0
                    ? () => goToView("schedule")
                    : undefined
                }
              />
            ) : activeView === "diet" ? (
              <DietPlanPanel
                orderId={order.rawOrderId}
                planName={order.planName}
                patientName={order.customerName}
                onBack={() => goToView("overview")}
              />
            ) : activeView === "progress" ? (
              <ProgressPanel state={progressState} locale={locale} />
            ) : activeView === "invoices" ? (
              <InvoicesPanel
                orderId={order.rawOrderId}
                planName={order.planName}
                amountCents={order.finalAmountCents}
                patientName={order.customerName}
                patientEmail={order.customerEmail}
                onBack={() => goToView("overview")}
              />
            ) : activeView === "profile" ? (
              <ProfilePanel
                key={order.rawOrderId}
                state={profileState}
                answers={anamnesis.answers}
                patientName={order.customerName}
                patientEmail={order.customerEmail}
                initials={initials}
                hideWeight={
                  progressState.data ? progressState.data.hideWeight : !progressState.loadError
                }
                locale={locale}
              />
            ) : activeView === "materials" ? (
              <PatientMaterialsPanel
                planSlug={order.planSlug}
                planName={order.planName}
                patientName={order.customerName}
                isPaid={isPaid}
              />
            ) : activeView === "extra" ? (
              <ExtraConsultationPanel
                orderId={supabaseReady ? order.rawOrderId : null}
                patientName={order.customerName}
                onBack={() => goToView("overview")}
              />
            ) : activeView === "schedule" && order.consultationsCount > 0 ? (
              <SchedulePanel
                orderId={order.rawOrderId}
                planSlug={order.planSlug === "lc30" ? "lc30" : "lc60"}
                planName={order.planName}
                patientName={order.customerName}
                patientEmail={order.customerEmail}
                anamnesisSubmitted={anamnesisDone}
                appointments={appointments}
                onBookDemo={handleBookDemoSlot}
                onCancelDemo={handleCancelDemoSlot}
                onBack={() => goToView("overview")}
                onGoToAnamnesis={() => goToView("anamnesis")}
              />
            ) : (
              <>
                {/* Cabeçalho do Plano Ativo + Linha do Tempo */}
                <div className="pnl-card p-6 sm:p-7">
                  <div className="border-b border-cream-200 pb-6">
                    <div>
                      <p className="font-sans text-[10px] font-semibold tracking-[0.14em] text-ink-500 uppercase">
                        {ui.activePlanLabel}
                      </p>
                      <p className="mt-0.5 font-display text-2xl font-semibold text-wine-900">
                        {order.planName} · {formatBRL(order.finalAmountCents)}
                      </p>
                      <span
                        className={cn(
                          "mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-sans text-[10px] font-semibold uppercase",
                          isPaid
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        )}
                      >
                        <ShieldCheck className="h-3 w-3" />
                        {isPaid ? ui.statusPaid : ui.statusPending}
                        {order.couponCode ? ` · ${order.couponCode}` : ""}
                      </span>
                    </div>
                  </div>

                  {/* Linha do Tempo em 4 Etapas */}
                  <div className="mt-7">
                    <p className="font-sans text-xs font-bold tracking-[0.14em] text-wine-900 uppercase">
                      {ui.timelineTitle}
                    </p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {timelineSteps.map((step, idx) => (
                        <div
                          key={step.label}
                          className={cn(
                            "rounded-[22px] border p-4 transition",
                            step.state === "done"
                              ? "border-emerald-200 bg-emerald-50/70"
                              : step.state === "next"
                                ? "border-wine-900 bg-cream-50 ring-1 ring-wine-900/20"
                                : "border-dashed border-cream-300 bg-white"
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={cn(
                                "flex h-7 w-7 items-center justify-center rounded-full font-display text-sm font-semibold",
                                step.state === "done"
                                  ? "bg-emerald-700 text-white"
                                  : step.state === "next"
                                    ? "bg-wine-900 text-cream-50"
                                    : "bg-cream-200 text-ink-500"
                              )}
                            >
                              {step.state === "done" ? "✓" : idx + 1}
                            </span>
                            <span
                              className={cn(
                                "font-sans text-[9.5px] font-semibold tracking-[0.1em] uppercase",
                                step.state === "done"
                                  ? "text-emerald-800"
                                  : step.state === "next"
                                    ? "text-wine-900"
                                    : "text-ink-700"
                              )}
                            >
                              {step.state === "done"
                                ? ui.stepDone
                                : step.state === "next"
                                  ? ui.stepNext
                                  : ui.stepPending}
                            </span>
                          </div>
                          <p className="mt-3 text-xs font-semibold leading-snug text-ink-900">
                            {step.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Grid 2x2 de Módulos do Paciente */}
                <div className="pnl-stagger grid gap-5 md:grid-cols-2">
                  {/* 1. Questionário de Saúde (Ativo!) */}
                  <div className="pnl-card pnl-lift flex flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-wine-900 text-cream-50">
                          <ClipboardCheck className="h-5 w-5" />
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-3 py-1 font-sans text-[9.5px] font-bold uppercase",
                            anamnesisDone
                              ? "bg-emerald-100 text-emerald-900"
                              : "bg-amber-100 text-amber-900"
                          )}
                        >
                          {anamnesisDone
                            ? ui.anamnesisBadgeDone
                            : ui.anamnesisBadgeDraft}
                        </span>
                      </div>
                      <h2 className="mt-4 font-display text-2xl font-medium text-wine-900">
                        {ui.anamnesisCardTitle}
                      </h2>
                      <p className="mt-2 text-xs leading-relaxed text-ink-700">
                        {anamnesisDone
                          ? ui.anamnesisCardBodyDone
                          : ui.anamnesisCardBodyPending}
                      </p>
                    </div>
                    <div className="mt-5">
                      <button
                        type="button"
                        onClick={() => goToView("anamnesis")}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-sans text-[11px] font-semibold tracking-[0.1em] uppercase transition-colors",
                          anamnesisDone
                            ? "bg-cream-200 text-wine-900 hover:bg-wine-900 hover:text-cream-50"
                            : "bg-wine-900 text-cream-50 shadow-soft hover:bg-wine-800"
                        )}
                      >
                        {anamnesisDone
                          ? ui.anamnesisCtaView
                          : ui.anamnesisCtaOpen}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 2. Agendamento de Videochamadas (Ativo para LC30 / LC60!) */}
                  <div className="pnl-card pnl-lift flex flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-wine-900 text-cream-50">
                          <Calendar className="h-5 w-5" />
                        </span>
                        {order.consultationsCount > 0 && (
                          <span
                            className={cn(
                              "rounded-full px-3 py-1 font-sans text-[9.5px] font-bold uppercase",
                              bookedCount > 0
                                ? "bg-emerald-100 text-emerald-900"
                                : "bg-cream-200 text-wine-900"
                            )}
                          >
                            {ui.scheduleBookedSummary(
                              bookedCount,
                              order.consultationsCount
                            )}
                          </span>
                        )}
                      </div>
                      <h2 className="mt-4 font-display text-2xl font-medium text-wine-900">
                        {ui.scheduleCardTitle}
                      </h2>
                      <p className="mt-2 text-xs leading-relaxed text-ink-700">
                        {order.consultationsCount > 0
                          ? ui.scheduleCardBody(order.consultationsCount)
                          : ui.scheduleCardNone}
                      </p>

                      {nextScheduledAppt?.scheduledAt && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            <CalendarCheck2 className="h-4 w-4 text-emerald-700" />
                            {new Date(
                              nextScheduledAppt.scheduledAt
                            ).toLocaleString(locale, {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          {nextScheduledAppt.meetingUrl && (
                            <a
                              href={nextScheduledAppt.meetingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-sans text-[10px] font-bold text-wine-900 uppercase hover:underline"
                            >
                              <Video className="h-3.5 w-3.5" />
                              Meet
                            </a>
                          )}
                        </div>
                      )}
                    </div>

                    {order.consultationsCount > 0 && (
                      <div className="mt-5">
                        <button
                          type="button"
                          onClick={() => goToView("schedule")}
                          className={cn(
                            "inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-sans text-[11px] font-semibold tracking-[0.1em] uppercase transition-colors",
                            bookedCount === 0
                              ? "bg-wine-900 text-cream-50 shadow-soft hover:bg-wine-800"
                              : "bg-cream-200 text-wine-900 hover:bg-wine-900 hover:text-cream-50"
                          )}
                        >
                          {bookedCount > 0
                            ? ui.scheduleCtaManage
                            : ui.scheduleCtaBook}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 3. Materiais Exclusivos do Plano */}
                  <div className="pnl-card pnl-lift flex flex-col justify-between p-6">
                    <div>
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-wine-900 text-cream-50">
                        <FileDown className="h-5 w-5" />
                      </span>
                      <h2 className="mt-4 font-display text-2xl font-medium text-wine-900">
                        {ui.materialsCardTitle}
                      </h2>
                      <p className="mt-2 text-xs leading-relaxed text-ink-700">
                        {ui.materialsCardBody}
                      </p>
                    </div>
                    <div className="mt-5">
                      <button
                        type="button"
                        onClick={() => goToView("materials")}
                        className="inline-flex items-center gap-2 rounded-full bg-cream-200 px-5 py-2.5 font-sans text-[11px] font-semibold tracking-[0.1em] text-wine-900 uppercase transition-colors hover:bg-wine-900 hover:text-cream-50"
                      >
                        {ui.materialsCta}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 4. Suporte WhatsApp Business */}
                  <div className="card-wine-sheen pnl-lift flex flex-col justify-between rounded-[20px] p-6 text-cream-50 shadow-card">
                    <div>
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream-200 text-wine-900">
                        <MessageCircle className="h-5 w-5" />
                      </span>
                      <h2 className="mt-4 font-display text-2xl font-medium text-cream-50">
                        {ui.supportCardTitle}
                      </h2>
                      <p className="mt-2 text-xs leading-relaxed text-cream-200/85">
                        {order.whatsappSupportDays > 0
                          ? ui.supportCardBody(order.whatsappSupportDays)
                          : ui.supportCardAsync}
                      </p>
                    </div>
                    <div className="mt-5">
                      <a
                        href={supportUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full bg-cream-200 px-5 py-2.5 font-sans text-[11px] font-semibold tracking-[0.1em] text-wine-900 uppercase transition-colors hover:bg-cream-50"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        {ui.supportCta}
                      </a>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
    </PanelShell>
  );
}
