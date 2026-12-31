"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CalendarPlus,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FolderArchive,
  KeyRound,
  Inbox,
  LineChart,
  Lock,
  LogOut,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  UserPlus,
  UserRound,
  Users,
  Utensils,
  Video,
  FileSignature,
} from "lucide-react";
import { AdminAccountStudio } from "@/components/admin/AdminAccountStudio";
import { AdminAgendaStudio } from "@/components/admin/AdminAgendaStudio";
import { AdminDietBuilder } from "@/components/admin/AdminDietBuilder";
import { AdminDocumentsStudio } from "@/components/admin/AdminDocumentsStudio";
import { AdminExtraConsultations } from "@/components/admin/AdminExtraConsultations";
import { ConfirmedRing, StatCard } from "@/components/admin/AdminFinanceVisuals";
import { AdminLeads, readLeadsSeenAt, type AdminLead } from "@/components/admin/AdminLeads";
import { AdminFollowUp } from "@/components/admin/AdminFollowUp";
import { AdminMaterialsStudio } from "@/components/admin/AdminMaterialsStudio";
import { AdminNewsManager } from "@/components/admin/AdminNewsManager";
import { AdminPatientProfile } from "@/components/admin/AdminPatientProfile";
import {
  PanelShell,
  PanelShellLoading,
  type PanelAlert,
  type PanelNavGroup,
} from "@/components/panel/PanelShell";
import { useHashTab } from "@/components/panel/useHashTab";
import {
  EMPTY_ANAMNESIS_ANSWERS,
  type AnamnesisRecord,
  type PatientUploadedFile,
} from "@/lib/anamnesis-schema";
import {
  clearDemoSession,
  evaluatePasswordStrength,
  getDemoAdminCreds,
  getDemoSession,
  updateDemoAdminCreds,
} from "@/lib/demo-auth";
import {
  downloadMealPlanPdf,
  downloadShoppingListPdf,
  type InvoiceRecord,
  type MealPlanRecord,
} from "@/lib/diet-pdf";
import { DEFAULT_MATERIALS } from "@/lib/materials-data";
import { downloadPatientDossierZip } from "@/lib/patient-dossier-export";
import {
  buildGoogleCalendarUrl,
  loadDemoComments,
  loadDemoCoupons,
  loadDemoCustomMaterials,
  loadDemoInvoices,
  loadDemoMealPlan,
  loadDemoPatients,
  PORTAL_SYNC_CHANNEL,
  saveDemoComments,
  saveDemoCoupons,
  saveDemoCustomMaterials,
  saveDemoInvoices,
  saveDemoMealPlan,
  saveDemoPatients,
  type AdminAgendaItem,
  type AdminCouponRecord,
  type AdminCustomMaterial,
  type AdminPatientRecord,
  type MealPlanCommentRecord,
} from "@/lib/portal-store";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { buildWhatsAppUrl, cn, formatBRL } from "@/lib/utils";

type AdminTab =
  | "patients"
  | "finance"
  | "diet"
  | "followup"
  | "materials"
  | "news"
  | "agenda"
  | "extra"
  | "leads"
  | "documents"
  | "coupons"
  | "account";

/** Endereço de cada seção (/admin#financeiro): recarregar e "voltar" mantêm o lugar. */
const TAB_HASH: Record<AdminTab, string> = {
  patients: "pacientes",
  diet: "dieta",
  followup: "acompanhamento",
  agenda: "agenda",
  extra: "consultas-avulsas",
  leads: "contatos",
  documents: "documentos",
  finance: "financeiro",
  coupons: "cupons",
  materials: "materiais",
  news: "noticias",
  account: "conta",
};

const MONTHS_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const STATUS_LABELS: Record<AdminPatientRecord["clinicalStatus"], string> = {
  awaiting_payment: "Aguardando pagamento",
  awaiting_anamnesis: "Aguardando anamnese",
  awaiting_schedule: "Aguardando agendamento",
  in_preparation: "Em elaboração",
  delivered_dietsystem: "Liberado no DietSystem",
  completed: "Concluído",
};

const PLAN_PRICES_CENTS: Record<"start-nutri" | "lc30" | "lc60", number> = {
  "start-nutri": 10000,
  lc30: 20000,
  lc60: 36000,
};

function DeliveryDue({ iso }: { iso: string }) {
  const overdue = new Date(iso).getTime() < Date.now();
  const when = new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <p
      className={cn(
        "mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        overdue ? "bg-red-100 text-red-900" : "bg-amber-100 text-amber-950"
      )}
    >
      <Clock className="h-3 w-3" aria-hidden="true" />
      {overdue ? `Entrega atrasada: era até ${when}` : `Entregar o plano até ${when}`}
    </p>
  );
}

function buildSampleAgenda(): AdminAgendaItem[] {
  const now = new Date();
  const d1 = new Date(now);
  d1.setDate(d1.getDate() + 1);
  d1.setHours(10, 0, 0, 0);

  const d2 = new Date(now);
  d2.setDate(d2.getDate() + 2);
  d2.setHours(15, 30, 0, 0);

  const d3 = new Date(now);
  d3.setDate(d3.getDate() + 3);
  d3.setHours(14, 0, 0, 0);

  return [
    {
      id: "ag-1",
      patientName: "Paciente Demonstração",
      patientEmail: "paciente@exemplo.com",
      planName: "LC60",
      consultationNumber: 1,
      scheduledAt: d1.toISOString(),
      meetingUrl: "https://meet.google.com/demo-lc-1",
      status: "scheduled",
    },
    {
      id: "ag-2",
      patientName: "Mariana Silva",
      patientEmail: "mariana.silva@exemplo.com",
      planName: "LC30",
      consultationNumber: 1,
      scheduledAt: d2.toISOString(),
      meetingUrl: "https://meet.google.com/demo-lc-2",
      status: "scheduled",
    },
    {
      id: "ag-3",
      patientName: "Rafael Costa",
      patientEmail: "rafael.costa@exemplo.com",
      planName: "LC60",
      consultationNumber: 2,
      scheduledAt: d3.toISOString(),
      meetingUrl: "https://meet.google.com/demo-lc-3",
      status: "scheduled",
    },
  ];
}

export function AdminContent() {
  const router = useRouter();
  const supabaseReady = isSupabaseConfigured();

  // Verificação de autenticação (Supabase real OU sessão admin de demonstração)
  const [authChecking, setAuthChecking] = useState(true);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [adminEmail, setAdminEmail] = useState("draleticiacabeca@gmail.com");
  const [isDefaultDemoPwd, setIsDefaultDemoPwd] = useState(false);

  // Navegação e estado global sincronizado
  const [activeTab, goToTab] = useHashTab<AdminTab>(TAB_HASH, "patients");
  const [extraRequestsCount, setExtraRequestsCount] = useState(0);
  const [leads, setLeads] = useState<AdminLead[] | null>(supabaseReady ? null : []);
  const [leadsFailed, setLeadsFailed] = useState(false);
  const [leadsSeenAt, setLeadsSeenAt] = useState(0);

  // No site real (Supabase) a lista começa vazia e é preenchida pelas APIs:
  // pacientes, faturas e cupons de demonstração nunca aparecem para a Dra. Letícia.
  const [patients, setPatients] = useState<AdminPatientRecord[]>(() =>
    supabaseReady ? [] : loadDemoPatients()
  );
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(() =>
    supabaseReady ? [] : loadDemoInvoices("DEMO-LC60-01", "LC60", 32400)
  );
  const [mealPlan, setMealPlan] = useState<MealPlanRecord>(() =>
    loadDemoMealPlan("DEMO-LC60-01")
  );
  const [comments, setComments] = useState<MealPlanCommentRecord[]>(() =>
    supabaseReady ? [] : loadDemoComments()
  );
  const [customMaterials, setCustomMaterials] = useState<AdminCustomMaterial[]>(
    () => (supabaseReady ? [] : loadDemoCustomMaterials())
  );
  const [coupons, setCoupons] = useState<AdminCouponRecord[]>(() =>
    supabaseReady ? [] : loadDemoCoupons()
  );
  const [agendaItems] = useState<AdminAgendaItem[]>(() =>
    supabaseReady ? [] : buildSampleAgenda()
  );
  // Incrementar recarrega pacientes/faturas/cupons reais depois de uma alteração.
  const [liveReloadKey, setLiveReloadKey] = useState(0);

  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  // Estados: Pacientes
  const [patientSearch, setPatientSearch] = useState("");
  const [openProfileId, setOpenProfileId] = useState<string | null>(null);
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [newPatName, setNewPatName] = useState("");
  const [newPatEmail, setNewPatEmail] = useState("");
  const [newPatWhatsapp, setNewPatWhatsapp] = useState("");
  const [newPatPlan, setNewPatPlan] = useState<"start-nutri" | "lc30" | "lc60">(
    "lc30"
  );
  const [newPatAmount, setNewPatAmount] = useState("200");
  const [newPatNotes, setNewPatNotes] = useState("");
  const [dietOrderId, setDietOrderId] = useState<string | undefined>();

  // Estados: Financeiro
  const [invoiceFilter, setInvoiceFilter] = useState<
    "all" | "awaiting" | "pending" | "ok"
  >("all");
  const [showAddInvoice, setShowAddInvoice] = useState(false);
  const [invPatientId, setInvPatientId] = useState(supabaseReady ? "" : "pat-demo-1");
  const [invMonth, setInvMonth] = useState(new Date().getMonth() + 1);
  const [invYear, setInvYear] = useState(new Date().getFullYear());
  const [invAmount, setInvAmount] = useState("200");

  // Estados: Dieta
  const [replyText, setReplyText] = useState("");
  const [newShoppingCat, setNewShoppingCat] = useState("Frutas e Verduras");
  const [newShoppingItem, setNewShoppingItem] = useState("");
  const [newShoppingQty, setNewShoppingQty] = useState("");

  // Estados: Materiais
  const [showAddMaterial, setShowAddMaterial] = useState(false);
  const [matTitle, setMatTitle] = useState("");
  const [matCategory, setMatCategory] = useState("Guia Prático");
  const [matDesc, setMatDesc] = useState("");
  const [matIsFree, setMatIsFree] = useState(true);
  const [matHighlights, setMatHighlights] = useState("");
  const [matExternalUrl, setMatExternalUrl] = useState("");

  // Estados: Cupons
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponPct, setNewCouponPct] = useState("10");
  const [newCouponScope, setNewCouponScope] = useState<
    "all" | "start-nutri" | "lc30" | "lc60"
  >("all");

  // Estados: Minha Conta & Segurança (Login e Senha da Dra. Letícia)
  const [accountEmail, setAccountEmail] = useState("draleticiacabeca@gmail.com");
  const [accountNewPassword, setAccountNewPassword] = useState("");
  const [accountConfirmPassword, setAccountConfirmPassword] = useState("");
  const [showAccPwd, setShowAccPwd] = useState(false);
  const [updatingAccount, setUpdatingAccount] = useState(false);

  const flashSuccess = (msg: string) => {
    setErrorNotice(null);
    setSaveNotice(msg);
    setTimeout(() => setSaveNotice(null), 4500);
  };

  const flashError = (msg: string) => {
    setSaveNotice(null);
    setErrorNotice(msg);
    setTimeout(() => setErrorNotice(null), 5000);
  };

  /** Chama uma rota /api/admin e só considera sucesso se o servidor confirmar. */
  const callAdminApi = async (url: string, init?: RequestInit): Promise<boolean> => {
    const res = await fetch(url, { cache: "no-store", ...init }).catch(() => null);
    const data = res
      ? ((await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null)
      : null;
    if (res?.ok && data?.ok !== false) return true;
    flashError(
      data?.error ||
        "Não foi possível salvar no servidor. Confira a conexão e tente de novo."
    );
    return false;
  };

  // Auto-bloqueio de segurança: encerra sessão após 30 minutos de inatividade no /admin
  useEffect(() => {
    if (!isAuthorizedAdmin) return;
    const TIMEOUT_MS = 30 * 60 * 1000;
    let timer = window.setTimeout(async () => {
      if (supabaseReady) {
        const supabase = createClient();
        await supabase?.auth.signOut();
      } else {
        clearDemoSession();
      }
      router.push("/entrar");
    }, TIMEOUT_MS);

    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(async () => {
        if (supabaseReady) {
          const supabase = createClient();
          await supabase?.auth.signOut();
        } else {
          clearDemoSession();
        }
        router.push("/entrar");
      }, TIMEOUT_MS);
    };

    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [isAuthorizedAdmin, supabaseReady, router]);

  // Verifica sessão admin (Supabase Auth em produção OU sessão local no Demo)
  useEffect(() => {
    if (!supabaseReady) {
      const sess = getDemoSession();
      getDemoAdminCreds().then((creds) => {
        setAdminEmail(creds.email);
        setAccountEmail(creds.email);
        setIsDefaultDemoPwd(creds.isDefaultPassword);
        setIsAuthorizedAdmin(sess?.role === "admin");
        setAuthChecking(false);
      });
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) {
        setIsAuthorizedAdmin(false);
        setAuthChecking(false);
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, email")
        .eq("id", user.id)
        .maybeSingle();

      const ok = profile?.role === "admin";
      setIsAuthorizedAdmin(ok);
      if (user.email) {
        setAdminEmail(user.email);
        setAccountEmail(user.email);
      }
      setAuthChecking(false);
    });
  }, [supabaseReady]);

  const loadLeads = useCallback(async () => {
    setLeadsFailed(false);
    const res = await fetch("/api/admin/leads", { cache: "no-store" }).catch(() => null);
    const data = res?.ok ? await res.json().catch(() => null) : null;
    if (data?.ok) setLeads(data.leads);
    else setLeadsFailed(true);
  }, []);

  useEffect(() => {
    if (!supabaseReady || !isAuthorizedAdmin) return;
    setLeadsSeenAt(readLeadsSeenAt());
    void loadLeads();
  }, [supabaseReady, isAuthorizedAdmin, loadLeads]);

  // Carrega dados REAIS do Supabase quando logada como admin em produção;
  // caso contrário, sincroniza dados de demonstração via localStorage/BroadcastChannel.
  useEffect(() => {
    if (supabaseReady) {
      if (!isAuthorizedAdmin) return;

      const loadLiveAdminData = async () => {
        const [resPat, resInv, resCoup] = await Promise.all([
          fetch("/api/admin/patients", { cache: "no-store" }).catch(() => null),
          fetch("/api/admin/invoices", { cache: "no-store" }).catch(() => null),
          fetch("/api/admin/coupons", { cache: "no-store" }).catch(() => null),
        ]);

        if (resPat?.ok) {
          const data = (await resPat.json()) as {
            ok?: boolean;
            patients?: Array<{
              id: string;
              user_id: string;
              final_amount_cents: number;
              clinical_status: string;
              created_at: string;
              admin_notes?: string | null;
              delivery_due_at?: string | null;
              profiles?:
                | { full_name?: string; email?: string; whatsapp?: string }
                | Array<{ full_name?: string; email?: string; whatsapp?: string }>;
              plans?:
                | { slug?: string; name?: string }
                | Array<{ slug?: string; name?: string }>;
            }>;
          };
          if (data.ok && Array.isArray(data.patients)) {
            const mapped: AdminPatientRecord[] = data.patients.map((row) => {
              const prof = Array.isArray(row.profiles)
                ? row.profiles[0]
                : row.profiles;
              const plan = Array.isArray(row.plans) ? row.plans[0] : row.plans;
              const slug =
                plan?.slug === "lc30" || plan?.slug === "lc60"
                  ? plan.slug
                  : "start-nutri";
              const status = (
                [
                  "awaiting_payment",
                  "awaiting_anamnesis",
                  "awaiting_schedule",
                  "in_preparation",
                  "delivered_dietsystem",
                  "completed",
                ].includes(row.clinical_status)
                  ? row.clinical_status
                  : "awaiting_anamnesis"
              ) as AdminPatientRecord["clinicalStatus"];
              return {
                id: row.id,
                orderId: row.id,
                fullName: prof?.full_name || prof?.email || "Paciente",
                email: prof?.email || "",
                whatsapp: prof?.whatsapp || "",
                planSlug: slug,
                planName: plan?.name || slug.toUpperCase(),
                amountCents: row.final_amount_cents ?? 0,
                clinicalStatus: status,
                createdAt: row.created_at,
                deliveryDueAt: row.delivery_due_at ?? null,
                notes: row.admin_notes ?? "",
              };
            });
            setPatients(mapped);
          }
        }

        if (resInv?.ok) {
          const data = (await resInv.json()) as {
            ok?: boolean;
            invoices?: InvoiceRecord[];
          };
          if (data.ok && Array.isArray(data.invoices)) {
            setInvoices(data.invoices);
          }
        }

        if (resCoup?.ok) {
          const data = (await resCoup.json()) as {
            ok?: boolean;
            coupons?: AdminCouponRecord[];
          };
          if (data.ok && Array.isArray(data.coupons)) {
            setCoupons(data.coupons);
          }
        }
      };

      loadLiveAdminData();
      return;
    }

    const syncAll = () => {
      setPatients(loadDemoPatients());
      setInvoices(loadDemoInvoices("DEMO-LC60-01", "LC60", 32400));
      setMealPlan(loadDemoMealPlan("DEMO-LC60-01"));
      setComments(loadDemoComments());
      setCustomMaterials(loadDemoCustomMaterials());
      setCoupons(loadDemoCoupons());
    };

    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(PORTAL_SYNC_CHANNEL);
      channel.onmessage = () => syncAll();
    } catch {
      // noop
    }

    window.addEventListener("storage", syncAll);
    return () => {
      channel?.close();
      window.removeEventListener("storage", syncAll);
    };
  }, [supabaseReady, isAuthorizedAdmin, liveReloadKey]);

  // Cálculos Financeiros da Dra. Letícia
  const financeStats = useMemo(() => {
    let confirmedCents = 0;
    let awaitingCents = 0;
    let pendingCents = 0;
    const byMonth = new Map<
      string,
      { label: string; confirmed: number; pending: number }
    >();
    const byPlan = new Map<string, number>();

    for (const inv of invoices) {
      const mKey = `${inv.referenceYear}-${String(inv.referenceMonth).padStart(2, "0")}`;
      const mLabel = `${MONTHS_PT[inv.referenceMonth - 1]?.slice(0, 3) ?? inv.referenceMonth}/${String(
        inv.referenceYear
      ).slice(-2)}`;
      const entry = byMonth.get(mKey) ?? {
        label: mLabel,
        confirmed: 0,
        pending: 0,
      };

      if (inv.nutritionistVerified) {
        confirmedCents += inv.amountCents;
        entry.confirmed += inv.amountCents;
        byPlan.set(
          inv.planName,
          (byPlan.get(inv.planName) ?? 0) + inv.amountCents
        );
      } else if (
        inv.gatewayStatus === "receipt_submitted" ||
        inv.gatewayStatus === "paid_gateway"
      ) {
        awaitingCents += inv.amountCents;
        entry.pending += inv.amountCents;
      } else {
        pendingCents += inv.amountCents;
        entry.pending += inv.amountCents;
      }
      byMonth.set(mKey, entry);
    }

    const monthlySeries = Array.from(byMonth.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v);
    const maxMonthCents = Math.max(
      1,
      ...monthlySeries.map((m) => m.confirmed + m.pending)
    );
    const confirmedCount = invoices.filter((i) => i.nutritionistVerified).length;
    const avgTicketCents =
      confirmedCount > 0 ? Math.round(confirmedCents / confirmedCount) : 0;

    return {
      confirmedCents,
      awaitingCents,
      pendingCents,
      avgTicketCents,
      confirmedCount,
      confirmedPct: Math.round(
        (confirmedCents / Math.max(1, confirmedCents + awaitingCents + pendingCents)) * 100
      ),
      monthlySeries,
      maxMonthCents,
      byPlan: Array.from(byPlan.entries()),
    };
  }, [invoices]);

  const filteredPatients = useMemo(() => {
    const q = patientSearch.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.planName.toLowerCase().includes(q)
    );
  }, [patients, patientSearch]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (invoiceFilter === "ok") return inv.nutritionistVerified;
      if (invoiceFilter === "awaiting")
        return (
          !inv.nutritionistVerified &&
          (inv.gatewayStatus === "receipt_submitted" ||
            inv.gatewayStatus === "paid_gateway")
        );
      if (invoiceFilter === "pending")
        return (
          !inv.nutritionistVerified &&
          inv.gatewayStatus !== "receipt_submitted" &&
          inv.gatewayStatus !== "paid_gateway"
        );
      return true;
    });
  }, [invoices, invoiceFilter]);

  if (authChecking) {
    return <PanelShellLoading />;
  }

  if (!isAuthorizedAdmin) {
    return (
      <section className="bg-cream-editorial py-20">
        <div className="mx-auto max-w-lg px-4">
          <div className="rounded-[30px] bg-white p-8 text-center shadow-card">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-wine-900 text-cream-50">
              <Lock className="h-5 w-5" />
            </span>
            <h1 className="mt-4 font-display text-3xl font-medium text-wine-900">
              Acesso Restrito à Nutricionista
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-ink-700">
              Faça login com a conta da Dra. Letícia Cabeça na página de acesso
              para abrir o Consultório Digital.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/entrar"
                className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-6 py-3 font-sans text-xs font-semibold text-cream-50 uppercase shadow-soft hover:bg-wine-800"
              >
                <KeyRound className="h-4 w-4" />
                Fazer Login
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full border border-wine-900/20 px-5 py-3 font-sans text-xs font-semibold text-wine-900 uppercase hover:bg-cream-100"
              >
                Voltar ao site
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const awaitingOkCount = invoices.filter(
    (i) =>
      !i.nutritionistVerified &&
      (i.gatewayStatus === "receipt_submitted" ||
        i.gatewayStatus === "paid_gateway")
  ).length;

  const openSwapRequests = comments.filter(
    (c) => c.authorRole === "patient" && !c.resolved
  ).length;

  // =========================================================================
  // HANDLERS: PACIENTES (ADICIONAR / STATUS / EXCLUIR)
  // =========================================================================
  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountCents = Math.round(
      (Number.parseFloat(newPatAmount.replace(",", ".")) || 0) * 100
    );
    const planLabel =
      newPatPlan === "start-nutri"
        ? "Start Nutri"
        : newPatPlan.toUpperCase();
    const orderId = `LC-${Date.now().toString(36).toUpperCase().slice(-5)}`;

    const created: AdminPatientRecord = {
      id: `pat-${Date.now()}`,
      orderId,
      fullName: newPatName.trim(),
      email: newPatEmail.trim().toLowerCase(),
      whatsapp: newPatWhatsapp.replace(/\D/g, ""),
      planSlug: newPatPlan,
      planName: planLabel,
      amountCents,
      clinicalStatus: "awaiting_anamnesis",
      createdAt: new Date().toISOString(),
      notes: newPatNotes.trim(),
    };

    if (supabaseReady) {
      const ok = await callAdminApi("/api/admin/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: created.fullName,
          email: created.email,
          whatsapp: created.whatsapp,
          planSlug: created.planSlug,
          amountCents: created.amountCents,
          notes: created.notes,
        }),
      });
      if (!ok) return;
      setNewPatName("");
      setNewPatEmail("");
      setNewPatWhatsapp("");
      setNewPatNotes("");
      setShowAddPatient(false);
      setLiveReloadKey((k) => k + 1);
      flashSuccess(`Paciente ${created.fullName} adicionado(a)!`);
      return;
    }

    const nextPatients = [created, ...patients];
    setPatients(nextPatients);
    saveDemoPatients(nextPatients);

    // Gera automaticamente a fatura inicial do mês atual para o novo paciente
    const now = new Date();
    const newInv: InvoiceRecord = {
      id: `INV-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${orderId}`,
      orderId,
      patientName: created.fullName,
      patientEmail: created.email,
      referenceYear: now.getFullYear(),
      referenceMonth: now.getMonth() + 1,
      planName: planLabel,
      amountCents,
      dueDate: new Date(now.getTime() + 3 * 86400_000).toISOString().slice(0, 10),
      asaasInvoiceUrl: "https://www.asaas.com/000/c/xng9q48da1zw9ox4",
      gatewayStatus: "pending",
      nutritionistVerified: false,
    };
    const nextInvs = [newInv, ...invoices];
    setInvoices(nextInvs);
    saveDemoInvoices(nextInvs);

    setNewPatName("");
    setNewPatEmail("");
    setNewPatWhatsapp("");
    setNewPatNotes("");
    setShowAddPatient(false);
    flashSuccess(
      `Paciente ${created.fullName} adicionado(a) e fatura inicial lançada no Financeiro!`
    );
  };

  const handleUpdatePatientStatus = async (
    patientId: string,
    clinicalStatus: AdminPatientRecord["clinicalStatus"]
  ) => {
    if (supabaseReady) {
      const target = patients.find((p) => p.id === patientId);
      if (!target) return;
      const ok = await callAdminApi("/api/admin/patients", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: target.orderId, clinicalStatus }),
      });
      if (!ok) return;
    }
    const next = patients.map((p) =>
      p.id === patientId ? { ...p, clinicalStatus } : p
    );
    setPatients(next);
    saveDemoPatients(next);
    flashSuccess("Status clínico do paciente atualizado.");
  };

  const handleDeletePatient = async (patient: AdminPatientRecord) => {
    const ok = window.confirm(
      `Tem certeza que deseja excluir ${patient.fullName} (${patient.email}) da sua lista de pacientes?`
    );
    if (!ok) return;

    if (supabaseReady) {
      const okDel = await callAdminApi(
        `/api/admin/patients?orderId=${encodeURIComponent(patient.orderId)}`,
        { method: "DELETE" }
      );
      if (!okDel) return;
    }

    const next = patients.filter((p) => p.id !== patient.id);
    setPatients(next);
    saveDemoPatients(next);
    flashSuccess(`Paciente ${patient.fullName} removido(a).`);
  };

  // =========================================================================
  // HANDLERS: FINANCEIRO & FATURAS 2 ETAPAS
  // =========================================================================
  const handleToggleInvoiceOk = async (invoiceId: string) => {
    const target = invoices.find((i) => i.id === invoiceId);
    const nextVerified = !target?.nutritionistVerified;

    if (supabaseReady && target) {
      const ok = await callAdminApi("/api/admin/invoices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, verified: nextVerified }),
      });
      if (!ok) return;
    }

    const next = invoices.map((inv) => {
      if (inv.id !== invoiceId) return inv;
      return {
        ...inv,
        nutritionistVerified: nextVerified,
        nutritionistVerifiedAt: nextVerified ? new Date().toISOString() : null,
        nutritionistNotes: nextVerified
          ? "Recebimento conferido e confirmado pela Dra. Letícia."
          : null,
      };
    });
    setInvoices(next);
    saveDemoInvoices(next);
    flashSuccess(
      nextVerified
        ? "Fatura marcada como OK verdinho! Atualizado em tempo real para o paciente."
        : "Status da fatura revertido para pendente."
    );
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const pat = patients.find((p) => p.id === invPatientId) ?? patients[0];
    if (!pat) return;
    const cents = Math.round(
      (Number.parseFloat(invAmount.replace(",", ".")) || 0) * 100
    );
    if (supabaseReady) {
      const ok = await callAdminApi("/api/admin/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: pat.orderId,
          referenceYear: invYear,
          referenceMonth: invMonth,
          amountCents: cents,
        }),
      });
      if (!ok) return;
      setShowAddInvoice(false);
      setLiveReloadKey((k) => k + 1);
      flashSuccess(`Fatura de ${MONTHS_PT[invMonth - 1]}/${invYear} criada para ${pat.fullName}!`);
      return;
    }
    const dueDate = `${invYear}-${String(invMonth).padStart(2, "0")}-10`;
    const created: InvoiceRecord = {
      id: `INV-${invYear}-${String(invMonth).padStart(2, "0")}-${Date.now().toString(36).slice(-4).toUpperCase()}`,
      orderId: pat.orderId,
      patientName: pat.fullName,
      patientEmail: pat.email,
      referenceYear: invYear,
      referenceMonth: invMonth,
      planName: pat.planName,
      amountCents: cents,
      dueDate,
      asaasInvoiceUrl: "https://www.asaas.com/000/c/xng9q48da1zw9ox4",
      gatewayStatus: "pending",
      nutritionistVerified: false,
    };
    const next = [created, ...invoices];
    setInvoices(next);
    saveDemoInvoices(next);
    setShowAddInvoice(false);
    flashSuccess(`Fatura de ${MONTHS_PT[invMonth - 1]}/${invYear} criada para ${pat.fullName}!`);
  };

  const handleExportFinanceCsv = () => {
    const header = [
      "ID Fatura",
      "Paciente",
      "Plano",
      "Ano",
      "Mes",
      "Valor (R$)",
      "Status 2 Etapas",
      "Vencimento",
    ];
    const rows = invoices.map((inv) => [
      inv.id,
      inv.patientName || "Paciente Demonstração",
      inv.planName,
      inv.referenceYear,
      inv.referenceMonth,
      (inv.amountCents / 100).toFixed(2).replace(".", ","),
      inv.nutritionistVerified
        ? "OK Confirmado"
        : inv.gatewayStatus === "receipt_submitted" ||
            inv.gatewayStatus === "paid_gateway"
          ? "Aguardando OK"
          : "Pendente",
      inv.dueDate,
    ]);
    const csv = [header, ...rows]
      .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";"))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `faturamento-dra-leticia-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // =========================================================================
  // HANDLERS: DIETA & COMENTÁRIOS
  // =========================================================================
  const handleUpdateMealItem = (
    mealId: string,
    itemId: string,
    field: "food" | "quantity" | "substitutions",
    value: string
  ) => {
    setMealPlan((prev) => ({
      ...prev,
      meals: prev.meals.map((m) =>
        m.id === mealId
          ? {
              ...m,
              items: m.items.map((it) =>
                it.id === itemId ? { ...it, [field]: value } : it
              ),
            }
          : m
      ),
    }));
  };

  const handleAddShoppingItem = () => {
    if (!newShoppingItem.trim()) return;
    const updated: MealPlanRecord = {
      ...mealPlan,
      shoppingList: [
        ...mealPlan.shoppingList,
        {
          id: `s-${Date.now()}`,
          category: newShoppingCat,
          item: newShoppingItem.trim(),
          quantity: newShoppingQty.trim() || "1 unid.",
        },
      ],
    };
    setMealPlan(updated);
    setNewShoppingItem("");
    setNewShoppingQty("");
  };

  const handleRemoveShoppingItem = (id: string) => {
    setMealPlan((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.filter((s) => s.id !== id),
    }));
  };

  const handlePublishMealPlan = async () => {
    if (supabaseReady) {
      await fetch("/api/admin/meal-plan", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: mealPlan.orderId,
          title: mealPlan.title,
          subtitle: mealPlan.subtitle,
          dailyKcalTarget: mealPlan.dailyKcalTarget,
          proteinTargetG: mealPlan.proteinTargetG,
          carbsTargetG: mealPlan.carbsTargetG,
          fatTargetG: mealPlan.fatTargetG,
          waterTargetLiters: mealPlan.waterTargetLiters,
          generalNotes: mealPlan.generalNotes,
          meals: mealPlan.meals,
          shoppingList: mealPlan.shoppingList,
        }),
      }).catch(() => null);
    }
    const published: MealPlanRecord = {
      ...mealPlan,
      version: mealPlan.version + 1,
      updatedAt: new Date().toISOString(),
    };
    setMealPlan(published);
    saveDemoMealPlan(published);
    flashSuccess(
      `Dieta v${published.version} publicada! O paciente já vê a mudança em tempo real.`
    );
  };

  const handleReplyComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (replyText.trim().length < 2) return;
    if (supabaseReady) {
      await fetch("/api/admin/meal-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mealPlanId: mealPlan.id,
          message: replyText.trim(),
        }),
      }).catch(() => null);
    }
    const updated: MealPlanCommentRecord[] = [
      ...comments.map((c) =>
        c.authorRole === "patient" ? { ...c, resolved: true } : c
      ),
      {
        id: `c-admin-${Date.now()}`,
        mealId: null,
        authorRole: "admin",
        authorName: "Dra. Letícia Cabeça",
        tag: "nutritionist_reply",
        message: replyText.trim(),
        resolved: false,
        createdAt: new Date().toISOString(),
      },
    ];
    setComments(updated);
    saveDemoComments(updated);
    setReplyText("");
    flashSuccess("Resposta enviada em tempo real ao paciente!");
  };

  // =========================================================================
  // HANDLERS: MATERIAIS (CRIAR / PUBLICAR / EXCLUIR)
  // =========================================================================
  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    const highlightsArr = matHighlights
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const created: AdminCustomMaterial = {
      id: `mat-${Date.now()}`,
      slug:
        matTitle
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") +
        "-" +
        Date.now().toString(36).slice(-3),
      title: matTitle.trim(),
      description: matDesc.trim(),
      category: matCategory.trim() || "Guia Prático",
      isFree: matIsFree,
      allowedPlans: ["start-nutri", "lc30", "lc60"],
      isPublished: true,
      highlights:
        highlightsArr.length > 0
          ? highlightsArr
          : ["Orientações práticas elaboradas pela Dra. Letícia Cabeça."],
      externalUrl: matExternalUrl.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    if (supabaseReady) {
      await fetch("/api/admin/materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: created.title,
          description: created.description,
          category: created.category,
          isFree: created.isFree,
          allowedPlans: created.allowedPlans,
          externalUrl: created.externalUrl || "",
        }),
      });
    }

    const next = [created, ...customMaterials];
    setCustomMaterials(next);
    saveDemoCustomMaterials(next);
    setMatTitle("");
    setMatDesc("");
    setMatHighlights("");
    setMatExternalUrl("");
    setShowAddMaterial(false);
    flashSuccess(
      `Material "${created.title}" publicado! Já está disponível em /materiais.`
    );
  };

  const handleToggleMaterialPublish = (id: string) => {
    const next = customMaterials.map((m) =>
      m.id === id ? { ...m, isPublished: !m.isPublished } : m
    );
    setCustomMaterials(next);
    saveDemoCustomMaterials(next);
    flashSuccess("Visibilidade do material atualizada.");
  };

  const handleDeleteMaterial = async (id: string) => {
    if (supabaseReady) {
      await fetch(`/api/admin/materials?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    }
    const next = customMaterials.filter((m) => m.id !== id);
    setCustomMaterials(next);
    saveDemoCustomMaterials(next);
    flashSuccess("Material excluído.");
  };

  // =========================================================================
  // HANDLERS: CUPONS
  // =========================================================================
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = newCouponCode.trim().toUpperCase().replace(/\s+/g, "");
    const pct = Math.max(1, Math.min(80, Number(newCouponPct) || 10));
    if (!code) return;
    if (supabaseReady) {
      const ok = await callAdminApi("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          discountPercent: pct,
          appliesTo: newCouponScope,
        }),
      });
      if (!ok) return;
      setNewCouponCode("");
      setLiveReloadKey((k) => k + 1);
      flashSuccess(`Cupom ${code} (${pct}% OFF) criado!`);
      return;
    }
    const next: AdminCouponRecord[] = [
      {
        id: `coup-${Date.now()}`,
        code,
        discountPercent: pct,
        appliesTo: newCouponScope,
        currentUses: 0,
        isActive: true,
      },
      ...coupons,
    ];
    setCoupons(next);
    saveDemoCoupons(next);
    setNewCouponCode("");
    flashSuccess(`Cupom ${code} (${pct}% OFF) criado!`);
  };

  const handleToggleCoupon = async (id: string) => {
    const target = coupons.find((c) => c.id === id);
    if (supabaseReady && target) {
      const ok = await callAdminApi("/api/admin/coupons", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive: !target.isActive }),
      });
      if (!ok) return;
    }
    const next = coupons.map((c) =>
      c.id === id ? { ...c, isActive: !c.isActive } : c
    );
    setCoupons(next);
    saveDemoCoupons(next);
  };

  const handleDeleteCoupon = async (id: string) => {
    if (supabaseReady) {
      const ok = await callAdminApi(`/api/admin/coupons?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!ok) return;
    }
    const next = coupons.filter((c) => c.id !== id);
    setCoupons(next);
    saveDemoCoupons(next);
  };

  // =========================================================================
  // HANDLERS: MINHA CONTA & SEGURANÇA (TROCAR LOGIN E SENHA DA DRA. LETÍCIA)
  // =========================================================================
  const pwdStrength = evaluatePasswordStrength(accountNewPassword);

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (accountNewPassword && accountNewPassword !== accountConfirmPassword) {
      flashError("As duas senhas digitadas não conferem.");
      return;
    }

    setUpdatingAccount(true);

    if (supabaseReady) {
      const supabase = createClient();
      if (supabase) {
        const updatePayload: { email?: string; password?: string } = {};
        if (accountEmail.trim().toLowerCase() !== adminEmail.toLowerCase()) {
          updatePayload.email = accountEmail.trim().toLowerCase();
        }
        if (accountNewPassword.trim()) {
          if (!pwdStrength.valid) {
            setUpdatingAccount(false);
            flashError(
              "A nova senha precisa ter pelo menos 8 caracteres, 1 letra maiúscula e 1 número."
            );
            return;
          }
          updatePayload.password = accountNewPassword;
        }
        const { error } = await supabase.auth.updateUser(updatePayload);
        setUpdatingAccount(false);
        if (error) {
          flashError("Erro ao atualizar credenciais no Supabase Auth.");
        } else {
          setAdminEmail(accountEmail.trim().toLowerCase());
          setAccountNewPassword("");
          setAccountConfirmPassword("");
          flashSuccess("Login e senha da Dra. Letícia atualizados com sucesso!");
        }
        return;
      }
    }

    const res = await updateDemoAdminCreds({
      newEmail: accountEmail,
      newPassword: accountNewPassword || undefined,
    });
    setUpdatingAccount(false);

    if (!res.ok) {
      flashError(res.error || "Erro ao atualizar credenciais.");
      return;
    }

    setAdminEmail(accountEmail.trim().toLowerCase());
    if (accountNewPassword) setIsDefaultDemoPwd(false);
    setAccountNewPassword("");
    setAccountConfirmPassword("");
    flashSuccess(
      "Seu login e senha foram atualizados! Use os novos dados no próximo acesso em /entrar."
    );
  };

  const handleSignOut = async () => {
    if (supabaseReady) {
      const supabase = createClient();
      if (supabase) await supabase.auth.signOut();
    } else {
      clearDemoSession();
    }
    router.push("/entrar");
  };

  const handleDownloadPatientZip = async (patient: AdminPatientRecord) => {
    if (supabaseReady) {
      // Site real: baixa a anamnese e os arquivos verdadeiros do paciente.
      const res = await fetch(
        `/api/admin/dossier?orderId=${encodeURIComponent(patient.orderId)}`,
        { cache: "no-store" }
      ).catch(() => null);
      const data = res
        ? ((await res.json().catch(() => null)) as {
            ok?: boolean;
            error?: string;
            anamnesis?: {
              answers?: Partial<AnamnesisRecord["answers"]>;
              aiBodyAnalysis?: AnamnesisRecord["aiAnalysis"];
              submittedAt?: string | null;
            } | null;
            files?: Array<{
              id: string;
              category: PatientUploadedFile["category"];
              fileName: string;
              mimeType: string;
              sizeBytes: number;
              storagePath: string;
              uploadedAt: string;
              signedUrl: string | null;
            }>;
          } | null)
        : null;
      if (!data?.ok) {
        flashError(data?.error || "Não foi possível carregar a pasta do paciente.");
        return;
      }
      if (!data.anamnesis) {
        flashError("Este paciente ainda não preencheu o questionário de saúde.");
        return;
      }
      const files: PatientUploadedFile[] = [];
      for (const f of data.files ?? []) {
        let dataUrl: string | undefined;
        if (f.signedUrl) {
          const blob = await fetch(f.signedUrl)
            .then((r) => (r.ok ? r.blob() : null))
            .catch(() => null);
          if (blob) {
            dataUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.readAsDataURL(blob);
            });
          }
        }
        files.push({
          id: f.id,
          category: f.category,
          fileName: f.fileName,
          mimeType: f.mimeType,
          sizeBytes: f.sizeBytes,
          storagePath: f.storagePath,
          uploadedAt: f.uploadedAt,
          dataUrl,
        });
      }
      await downloadPatientDossierZip({
        patientName: patient.fullName,
        patientEmail: patient.email,
        planName: patient.planName,
        orderId: patient.orderId,
        answers: { ...EMPTY_ANAMNESIS_ANSWERS, ...(data.anamnesis.answers ?? {}) },
        aiAnalysis: data.anamnesis.aiBodyAnalysis ?? null,
        files,
        submittedAt: data.anamnesis.submittedAt ?? new Date().toISOString(),
        locale: "pt-BR",
      });
      return;
    }

    let savedRecord: AnamnesisRecord | null = null;
    try {
      const raw =
        window.localStorage.getItem(`dra-leticia-demo-anamnesis-${patient.planSlug}`) ||
        window.localStorage.getItem("dra-leticia-demo-anamnesis-lc60");
      if (raw) savedRecord = JSON.parse(raw) as AnamnesisRecord;
    } catch {
      // noop
    }

    await downloadPatientDossierZip({
      patientName: patient.fullName,
      patientEmail: patient.email,
      planName: patient.planName,
      orderId: patient.orderId,
      answers: savedRecord?.answers ?? {
        ...EMPTY_ANAMNESIS_ANSWERS,
        ageYears: "29",
        weightKg: "66",
        heightCm: "165",
        waistCm: "76",
        hipCm: "99",
        neckCm: "33",
        goalDetails: "Emagrecimento sustentável com ganho de disposição.",
        currentEatingRecall:
          "Café com ovos e pão, almoço arroz feijão frango e salada, lanche iogurte, jantar leve.",
      },
      aiAnalysis: savedRecord?.aiAnalysis ?? null,
      files: savedRecord?.files ?? [],
      submittedAt: savedRecord?.submittedAt ?? new Date().toISOString(),
      locale: "pt-BR",
    });
  };

  const newLeadsCount = (leads ?? []).filter(
    (l) => new Date(l.created_at).getTime() > leadsSeenAt
  ).length;
  // Entregas atrasadas ou que vencem nas próximas 24 horas.
  const dueSoonCount = patients.filter(
    (p) =>
      p.deliveryDueAt && new Date(p.deliveryDueAt).getTime() < Date.now() + 24 * 60 * 60 * 1000
  ).length;

  const navGroups: PanelNavGroup<AdminTab>[] = [
    {
      label: "Atendimento",
      items: [
        {
          id: "patients",
          label: "Pacientes",
          title: "Pacientes",
          subtitle:
            "Adicione clientes, atualize o andamento clínico, baixe a pasta completa (.ZIP) ou exclua registros.",
          icon: Users,
          count: patients.length,
        },
        {
          id: "diet",
          label: "Dieta e chat",
          title: "Dieta e chat com o paciente",
          subtitle: "Monte o plano alimentar e responda aos comentários em tempo real.",
          icon: Utensils,
          alerts: openSwapRequests,
        },
        {
          id: "followup",
          label: "Acompanhamento",
          title: "Acompanhamento",
          subtitle:
            "Quem precisa de retorno, quem ainda não respondeu a semana e a evolução de cada paciente.",
          icon: LineChart,
        },
        {
          id: "agenda",
          label: "Agenda e regras",
          title: "Agenda e regras",
          subtitle: "Dias e horários de atendimento, bloqueios e próximas consultas.",
          icon: Calendar,
        },
        {
          id: "extra",
          label: "Consultas avulsas",
          title: "Consultas avulsas",
          subtitle:
            "Pedidos fora das consultas incluídas nos planos. Aprove informando o valor, combine o dia pela conversa e registre o horário: o paciente vê tudo no painel dele, sem poder alterar.",
          icon: CalendarPlus,
          alerts: extraRequestsCount,
        },
        {
          id: "leads",
          label: "Contatos do site",
          title: "Contatos do site",
          subtitle: "Quem escreveu pelo formulário ou baixou um guia gratuito.",
          icon: Inbox,
          alerts: newLeadsCount,
        },
        {
          id: "documents",
          label: "Documentos timbrados",
          title: "Documentos timbrados",
          subtitle:
            "Atestados, declarações, receituários, pedidos de exame e avisos no papel timbrado oficial. O PDF é gerado aqui no navegador e não fica salvo no site.",
          icon: FileSignature,
        },
      ],
    },
    {
      label: "Negócio",
      items: [
        {
          id: "finance",
          label: "Financeiro",
          title: "Financeiro",
          subtitle: "Faturamento, comprovantes e faturas com verificação em 2 etapas.",
          icon: BarChart3,
          alerts: awaitingOkCount,
        },
        {
          id: "coupons",
          label: "Cupons",
          title: "Cupons de desconto",
          subtitle: "Crie, pause ou exclua cupons usados na inscrição.",
          icon: Tag,
        },
      ],
    },
    {
      label: "Site",
      items: [
        {
          id: "materials",
          label: "Materiais e loja",
          title: "Materiais e loja",
          subtitle: "Crie materiais gratuitos ou à venda para a página de materiais.",
          icon: BookOpen,
        },
        {
          id: "news",
          label: "Notícias e home",
          title: "Notícias e home",
          subtitle: "Novidades e destaques exibidos na página inicial.",
          icon: Megaphone,
        },
      ],
    },
    {
      label: "Sistema",
      items: [
        {
          id: "account",
          label: "Minha conta",
          title: "Minha conta",
          subtitle: "Perfil profissional, identidade, aviso do site, login e segurança.",
          icon: KeyRound,
        },
      ],
    },
  ];

  const alerts: PanelAlert[] = [
    awaitingOkCount > 0 && {
      label: `${awaitingOkCount} comprovante(s) para dar OK`,
      onOpen: () => goToTab("finance"),
    },
    openSwapRequests > 0 && {
      label: `${openSwapRequests} comentário(s) na dieta`,
      onOpen: () => goToTab("diet"),
    },
    dueSoonCount > 0 && {
      label: `${dueSoonCount} plano(s) para entregar até amanhã`,
      onOpen: () => goToTab("patients"),
    },
    newLeadsCount > 0 && {
      label: `${newLeadsCount} contato(s) novo(s) pelo site`,
      onOpen: () => goToTab("leads"),
    },
    extraRequestsCount > 0 && {
      label: `${extraRequestsCount} pedido(s) de consulta avulsa`,
      onOpen: () => goToTab("extra"),
    },
    isDefaultDemoPwd && {
      label: "Personalize sua senha inicial",
      onOpen: () => goToTab("account"),
    },
  ].filter((a): a is PanelAlert => Boolean(a));

  return (
    <PanelShell
      groups={navGroups}
      activeTab={activeTab}
      onSelectTab={goToTab}
      panelName="Consultório Digital"
      hideSiteChat
      searchPeople={patients.map((p) => ({
        key: p.id,
        label: p.fullName,
        hint: p.planName,
        keywords: p.email,
        onOpen: () => {
          setPatientSearch(p.email || p.fullName);
          goToTab("patients");
        },
      }))}
      alerts={alerts}
      user={{ initials: "LC", name: "Dra. Letícia Cabeça", email: adminEmail }}
      onOpenAccount={() => goToTab("account")}
      sidebarFooter={
        <>
          {invoices.length > 0 && (
            <div className="mb-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5">
              <p className="flex justify-between gap-2 text-[11px] font-semibold text-white">
                Faturas confirmadas
                <span className="font-normal text-cream-100/90">
                  {financeStats.confirmedCount} de {invoices.length}
                </span>
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/30">
                <div
                  className="h-full rounded-full bg-cream-50"
                  style={{ width: `${(financeStats.confirmedCount / invoices.length) * 100}%` }}
                />
              </div>
            </div>
          )}
          <Link href="/paciente" className="pnl-nav-item">
            <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
            Ver área do paciente
          </Link>
          <Link href="/" className="pnl-nav-item">
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            Voltar ao site
          </Link>
          <button type="button" onClick={handleSignOut} className="pnl-nav-item">
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            Sair
          </button>
        </>
      }
      saveNotice={saveNotice}
      errorNotice={errorNotice}
      actions={
        activeTab === "patients" ? (
          <button
            type="button"
            onClick={() => setShowAddPatient((v) => !v)}
            aria-expanded={showAddPatient}
            className="inline-flex items-center gap-1.5 rounded-full bg-wine-950 px-5 py-2.5 text-[13px] font-semibold text-cream-50 shadow-soft hover:bg-wine-800"
          >
            <UserPlus className="h-4 w-4" />
            {showAddPatient ? "Fechar formulário" : "Adicionar paciente"}
          </button>
        ) : activeTab === "finance" ? (
          <button
            type="button"
            onClick={handleExportFinanceCsv}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-5 py-2.5 text-[13px] font-semibold text-wine-950 shadow-soft hover:bg-white"
          >
            <Download className="h-4 w-4" />
            Exportar CSV
          </button>
        ) : null
      }
    >
        {/* ================================================================= */}
        {/* ABA 1: PACIENTES (ADICIONAR, INTERAGIR, PASTA ZIP, EXCLUIR)       */}
        {/* ================================================================= */}
        {activeTab === "followup" && <AdminFollowUp />}
        {activeTab === "patients" && (
          <div>
            {showAddPatient && (
              <form
                onSubmit={handleAddPatient}
                className="pnl-card mb-5 grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3"
              >
                <input
                  type="text"
                  required
                  value={newPatName}
                  onChange={(e) => setNewPatName(e.target.value)}
                  placeholder="Nome completo do paciente *"
                  className="rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-xs text-ink-900 focus:border-wine-900 focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={newPatEmail}
                  onChange={(e) => setNewPatEmail(e.target.value)}
                  placeholder="E-mail do paciente *"
                  className="rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-xs text-ink-900 focus:border-wine-900 focus:outline-none"
                />
                <input
                  type="tel"
                  value={newPatWhatsapp}
                  onChange={(e) => setNewPatWhatsapp(e.target.value)}
                  placeholder="WhatsApp (ex: 5591988887777)"
                  className="rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-xs text-ink-900 focus:border-wine-900 focus:outline-none"
                />
                <select
                  value={newPatPlan}
                  onChange={(e) => {
                    const slug = e.target.value as "start-nutri" | "lc30" | "lc60";
                    setNewPatPlan(slug);
                    setNewPatAmount(String(PLAN_PRICES_CENTS[slug] / 100));
                  }}
                  className="rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-xs text-ink-900 focus:border-wine-900 focus:outline-none"
                >
                  <option value="start-nutri">Start Nutri (R$ 100)</option>
                  <option value="lc30">LC30 — Mensal (R$ 200)</option>
                  <option value="lc60">LC60 — Bimestral (R$ 360)</option>
                </select>
                <input
                  type="text"
                  value={newPatAmount}
                  onChange={(e) => setNewPatAmount(e.target.value)}
                  placeholder="Valor (R$)"
                  className="rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-xs text-ink-900 focus:border-wine-900 focus:outline-none"
                />
                <input
                  type="text"
                  value={newPatNotes}
                  onChange={(e) => setNewPatNotes(e.target.value)}
                  placeholder="Observação clínica breve"
                  className="rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-xs text-ink-900 focus:border-wine-900 focus:outline-none"
                />
                <div className="sm:col-span-2 lg:col-span-3">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-6 py-2.5 font-sans text-[11px] font-semibold text-cream-50 uppercase hover:bg-wine-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Cadastrar Paciente e Gerar Fatura
                  </button>
                </div>
              </form>
            )}

            {/* Busca */}
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-500" />
              <input
                type="text"
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
                placeholder="Buscar paciente por nome, e-mail ou plano..."
                className="w-full rounded-full border border-white/80 bg-white/75 py-2.5 pr-4 pl-10 text-xs text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
              />
            </div>

            {/* Lista de Pacientes */}
            <div className="pnl-stagger mt-5 space-y-3">
              {filteredPatients.length === 0 && (
                <p className="pnl-card p-5 text-[13px] text-ink-700">
                  {patients.length === 0
                    ? "Nenhum paciente cadastrado ainda."
                    : "Nenhum paciente encontrado com essa busca."}
                </p>
              )}
              {filteredPatients.map((pat) => (
                <div
                  key={pat.id}
                  className="pnl-card pnl-lift p-5"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-2xl font-semibold text-wine-900">
                          {pat.fullName}
                        </h3>
                        <span className="rounded-full bg-wine-900 px-2.5 py-0.5 font-sans text-[9.5px] font-bold text-cream-50 uppercase">
                          {pat.planName} · {formatBRL(pat.amountCents)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-600">
                        {pat.email} · Pedido #{pat.orderId}
                      </p>
                      {pat.deliveryDueAt && <DeliveryDue iso={pat.deliveryDueAt} />}
                      {pat.notes && (
                        <p className="mt-1 text-xs italic text-ink-700">
                          {pat.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={pat.clinicalStatus}
                        onChange={(e) =>
                          handleUpdatePatientStatus(
                            pat.id,
                            e.target.value as AdminPatientRecord["clinicalStatus"]
                          )
                        }
                        className="rounded-full border border-cream-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-wine-900 focus:border-wine-900 focus:outline-none"
                      >
                        {(
                          Object.entries(STATUS_LABELS) as Array<
                            [AdminPatientRecord["clinicalStatus"], string]
                          >
                        ).map(([val, lbl]) => (
                          <option key={val} value={val}>
                            {lbl}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          setDietOrderId(pat.orderId);
                          goToTab("diet");
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-wine-900 px-3.5 py-1.5 font-sans text-[10px] font-semibold text-cream-50 uppercase hover:bg-wine-800"
                      >
                        <Utensils className="h-3 w-3" />
                        Dieta
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadPatientZip(pat)}
                        className="inline-flex items-center gap-1 rounded-full border border-wine-900/20 bg-white px-3.5 py-1.5 font-sans text-[10px] font-semibold text-wine-900 uppercase hover:bg-cream-100"
                      >
                        <FolderArchive className="h-3 w-3" />
                        Pasta .ZIP
                      </button>

                      <button
                        type="button"
                        aria-expanded={openProfileId === pat.id}
                        onClick={() =>
                          setOpenProfileId((id) => (id === pat.id ? null : pat.id))
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-wine-900/20 bg-white px-3.5 py-1.5 font-sans text-[10px] font-semibold text-wine-900 uppercase hover:bg-cream-100"
                      >
                        <UserRound className="h-3 w-3" />
                        Perfil
                      </button>

                      {pat.whatsapp && (
                        <a
                          href={buildWhatsAppUrl(
                            `Olá, ${pat.fullName}! Aqui é a Dra. Letícia Cabeça falando sobre o seu plano ${pat.planName}.`
                          ).replace("559181124178", pat.whatsapp)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3.5 py-1.5 font-sans text-[10px] font-semibold text-white uppercase hover:bg-emerald-800"
                        >
                          <MessageCircle className="h-3 w-3" />
                          WhatsApp
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDeletePatient(pat)}
                        aria-label={`Excluir ${pat.fullName}`}
                        className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-white px-3 py-1.5 font-sans text-[10px] font-semibold text-red-700 uppercase hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                        Excluir
                      </button>
                    </div>
                  </div>
                  {openProfileId === pat.id && <AdminPatientProfile patient={pat} />}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* ABA 2: FINANCEIRO, FATURAMENTO DA DRA. LETÍCIA & FATURAS 2 ETAPAS */}
        {/* ================================================================= */}
        {activeTab === "finance" && (
          <div className="space-y-4">
            {/* KPIs de Faturamento */}
            <div className="pnl-stagger grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <StatCard
                icon={CheckCircle2}
                label="Faturamento confirmado"
                hint="Verificado em 2 etapas"
                cents={financeStats.confirmedCents}
              />
              <StatCard
                icon={Clock}
                label="Aguardando seu OK"
                hint="Comprovantes enviados"
                cents={financeStats.awaitingCents}
              />
              <StatCard
                icon={AlertCircle}
                label="Em aberto"
                hint="Faturas futuras ou pendentes"
                cents={financeStats.pendingCents}
              />
              <StatCard
                icon={BarChart3}
                label="Ticket médio"
                hint={`${invoices.length} fatura(s) no histórico`}
                cents={financeStats.avgTicketCents}
              />
            </div>

            {/* Gráfico Visual de Faturamento Mensal + Por Plano */}
            <div className="pnl-stagger grid gap-4 xl:grid-cols-3">
              <div className="pnl-card p-6 xl:col-span-2">
                <h2 className="text-base font-semibold text-wine-950">Faturamento por mês</h2>
                <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-700">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-wine-700" /> Confirmado
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#D9A47C]" /> A receber
                  </span>
                </p>

                <div className="mt-5 flex h-44 items-end gap-4 border-b border-cream-200 pb-3">
                  {financeStats.monthlySeries.map((m) => {
                    const confPct = Math.round(
                      (m.confirmed / financeStats.maxMonthCents) * 100
                    );
                    const pendPct = Math.round(
                      (m.pending / financeStats.maxMonthCents) * 100
                    );
                    return (
                      <div
                        key={m.label}
                        className="flex flex-1 flex-col items-center gap-1.5"
                      >
                        <span className="font-sans text-[10px] font-semibold text-wine-900">
                          {formatBRL(m.confirmed + m.pending)}
                        </span>
                        <div className="flex h-28 w-full max-w-16 flex-col justify-end overflow-hidden rounded-t-xl bg-wine-900/5">
                          {pendPct > 0 && (
                            <div
                              className="pnl-bar w-full bg-[#D9A47C]"
                              style={{ height: `${Math.max(8, pendPct)}%` }}
                              title={`A receber: ${formatBRL(m.pending)}`}
                            />
                          )}
                          {confPct > 0 && (
                            <div
                              className="pnl-bar w-full bg-wine-700"
                              style={{ height: `${Math.max(10, confPct)}%` }}
                              title={`Confirmado OK: ${formatBRL(m.confirmed)}`}
                            />
                          )}
                        </div>
                        <span className="font-sans text-[10px] font-bold text-ink-600 uppercase">
                          {m.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pnl-card p-6">
                <h2 className="text-base font-semibold text-wine-950">Receita por plano</h2>
                <p className="mt-1 mb-4 text-xs text-ink-700">Quanto do total faturado já foi confirmado</p>
                <ConfirmedRing percent={financeStats.confirmedPct} />
                <div className="mt-4 space-y-2">
                  {financeStats.byPlan.length === 0 ? (
                    <p className="text-xs text-ink-500">
                      Dê OK em faturas para ver a distribuição por plano.
                    </p>
                  ) : (
                    financeStats.byPlan.map(([plan, cents]) => (
                      <div
                        key={plan}
                        className="flex items-center justify-between rounded-xl bg-white/80 px-4 py-2.5 text-xs"
                      >
                        <span className="font-bold text-wine-900">{plan}</span>
                        <span className="font-semibold text-emerald-800">
                          {formatBRL(cents)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Gestão de Faturas (2 Etapas) + Lançar Nova Fatura */}
            <div className="pnl-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-wine-950">
                    Faturas e verificação em 2 etapas
                  </h2>
                  <p className="mt-1 text-xs text-ink-600">
                    Confira os comprovantes e clique em <strong>Dar OK</strong>{" "}
                    para liberar o selo verde ao paciente.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddInvoice((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-4 py-2 font-sans text-[10.5px] font-semibold text-cream-50 uppercase hover:bg-wine-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Nova Fatura
                </button>
              </div>

              {showAddInvoice && (
                <form
                  onSubmit={handleCreateInvoice}
                  className="mt-4 grid gap-3 rounded-2xl border border-wine-900/15 bg-cream-50 p-4 sm:grid-cols-5"
                >
                  <select
                    value={invPatientId}
                    onChange={(e) => setInvPatientId(e.target.value)}
                    className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs sm:col-span-2"
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName} ({p.planName})
                      </option>
                    ))}
                  </select>
                  <select
                    value={invMonth}
                    onChange={(e) => setInvMonth(Number(e.target.value))}
                    className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
                  >
                    {MONTHS_PT.map((m, idx) => (
                      <option key={m} value={idx + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={invYear}
                    onChange={(e) => setInvYear(Number(e.target.value))}
                    className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={invAmount}
                    onChange={(e) => setInvAmount(e.target.value)}
                    placeholder="Valor (R$)"
                    className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-wine-900 px-5 py-2 font-sans text-[10.5px] font-semibold text-cream-50 uppercase sm:col-span-5 sm:justify-self-start"
                  >
                    Lançar Fatura
                  </button>
                </form>
              )}

              {/* Filtros */}
              <div className="pnl-segment mt-5">
                {(
                  [
                    ["all", "Todas"],
                    ["awaiting", "Aguardando OK"],
                    ["pending", "Pendentes"],
                    ["ok", "OK Confirmadas"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={invoiceFilter === key}
                    onClick={() => setInvoiceFilter(key)}
                    className={cn(
                      "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
                      invoiceFilter === key
                        ? "bg-wine-950 text-cream-50"
                        : "text-wine-900 hover:bg-white/60"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="mt-5 space-y-3">
                {filteredInvoices.map((inv) => {
                  const monthName =
                    MONTHS_PT[inv.referenceMonth - 1] ?? inv.referenceMonth;
                  const isOk = inv.nutritionistVerified;
                  const hasReceipt =
                    inv.gatewayStatus === "receipt_submitted" ||
                    inv.gatewayStatus === "paid_gateway";

                  return (
                    <div
                      key={inv.id}
                      className={cn(
                        "flex flex-col justify-between gap-4 rounded-[22px] border p-5 md:flex-row md:items-center",
                        isOk
                          ? "border-emerald-200 bg-emerald-50/40"
                          : hasReceipt
                            ? "border-amber-300 bg-amber-50/50"
                            : "border-red-200 bg-white"
                      )}
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-2xl font-semibold text-wine-900">
                            {monthName}/{inv.referenceYear}
                          </span>
                          <span className="text-xs font-semibold text-ink-700">
                            · {inv.patientName || "Paciente Demonstração"} (
                            {inv.planName})
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-3 py-0.5 font-sans text-[10px] font-bold uppercase",
                              isOk
                                ? "bg-emerald-600 text-white"
                                : hasReceipt
                                  ? "bg-amber-500 text-white"
                                  : "bg-red-600 text-white"
                            )}
                          >
                            {isOk ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" />
                                OK · Confirmado
                              </>
                            ) : hasReceipt ? (
                              <>
                                <Clock className="h-3 w-3" />
                                Comprovante recebido — dar OK
                              </>
                            ) : (
                              <>
                                <AlertCircle className="h-3 w-3" />
                                Pendente
                              </>
                            )}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-ink-700">
                          Valor: <strong>{formatBRL(inv.amountCents)}</strong> ·
                          Comprovante:{" "}
                          <strong>
                            {inv.receiptFileName || "Ainda não enviado"}
                          </strong>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleInvoiceOk(inv.id)}
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1.5 rounded-full px-5 py-2.5 font-sans text-[11px] font-semibold tracking-[0.08em] uppercase transition-colors",
                          isOk
                            ? "border border-wine-900/20 bg-white text-wine-900 hover:bg-cream-100"
                            : "bg-emerald-700 text-white shadow-soft hover:bg-emerald-800"
                        )}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {isOk ? "Reverter Status" : "Dar OK (Valor Recebido)"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* ABA 3: CONSTRUTOR MODULAR DE DIETA POR PACIENTE + CHAT TEMPO REAL */}
        {activeTab === "diet" && (
          <AdminDietBuilder
            patients={patients}
            initialOrderId={dietOrderId}
            onFlashSuccess={flashSuccess}
            onFlashError={flashError}
          />
        )}

        {/* ABA 4: ESTÚDIO DE MATERIAIS RECURSIVOS & LOJA AVULSA ASAAS */}
        {activeTab === "materials" && (
          <AdminMaterialsStudio onFlashSuccess={flashSuccess} onFlashError={flashError} />
        )}

        {/* ABA 4B: GESTÃO DE NOTÍCIAS & PAINEL ROLLERCOASTER DA HOME */}
        {activeTab === "news" && (
          <AdminNewsManager onFlashSuccess={flashSuccess} onFlashError={flashError} />
        )}

        {/* ABA 5: ESTÚDIO DE AGENDA & REGRAS PERSONALIZÁVEIS */}
        {activeTab === "agenda" && (
          <AdminAgendaStudio patients={patients} onFlashSuccess={flashSuccess} onFlashError={flashError} />
        )}

        {activeTab === "leads" && (
          <AdminLeads
            leads={leads}
            failed={leadsFailed}
            onRetry={() => void loadLeads()}
            onSeen={setLeadsSeenAt}
          />
        )}

        {/* ABA 5B: CONSULTAS AVULSAS (fora dos planos) */}
        {activeTab === "extra" && (
          <AdminExtraConsultations
            onFlashSuccess={flashSuccess}
            onFlashError={flashError}
            onOpenCountChange={setExtraRequestsCount}
          />
        )}

        {/* ABA 5C: DOCUMENTOS NO PAPEL TIMBRADO */}
        {activeTab === "documents" && (
          <AdminDocumentsStudio patients={patients} onFlashError={flashError} />
        )}

        {/* ================================================================= */}
        {/* ABA 6: GESTÃO DE CUPONS                                           */}
        {/* ================================================================= */}
        {activeTab === "coupons" && (
          <div>
            <form
              onSubmit={handleCreateCoupon}
              className="pnl-card grid gap-3 p-4 sm:grid-cols-4"
            >
              <input
                type="text"
                required
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value)}
                placeholder="Código (ex: VERAO15)"
                className="rounded-xl border border-cream-300 bg-white px-3.5 py-2 text-xs uppercase focus:border-wine-900 focus:outline-none"
              />
              <input
                type="number"
                min={1}
                max={80}
                value={newCouponPct}
                onChange={(e) => setNewCouponPct(e.target.value)}
                placeholder="% OFF"
                className="rounded-xl border border-cream-300 bg-white px-3.5 py-2 text-xs focus:border-wine-900 focus:outline-none"
              />
              <select
                value={newCouponScope}
                onChange={(e) =>
                  setNewCouponScope(
                    e.target.value as "all" | "start-nutri" | "lc30" | "lc60"
                  )
                }
                className="rounded-xl border border-cream-300 bg-white px-3.5 py-2 text-xs"
              >
                <option value="all">Todos os planos</option>
                <option value="start-nutri">Apenas Start Nutri</option>
                <option value="lc30">Apenas LC30</option>
                <option value="lc60">Apenas LC60</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-full bg-wine-900 px-4 py-2 font-sans text-[10.5px] font-semibold text-cream-50 uppercase hover:bg-wine-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Criar Cupom
              </button>
            </form>

            <div className="pnl-stagger mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="pnl-card pnl-lift flex items-center justify-between p-4"
                >
                  <div>
                    <p className="font-display text-2xl font-semibold text-wine-900">
                      {c.code}{" "}
                      <span className="text-sm text-emerald-700">
                        ({c.discountPercent}% OFF)
                      </span>
                    </p>
                    <p className="text-[11px] text-ink-600">
                      Escopo: {c.appliesTo === "all" ? "Todos" : c.appliesTo} ·{" "}
                      {c.currentUses} uso(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleCoupon(c.id)}
                      className={cn(
                        "rounded-full px-3 py-1 font-sans text-[9.5px] font-bold uppercase",
                        c.isActive
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-stone-200 text-stone-600"
                      )}
                    >
                      {c.isActive ? "Ativo" : "Pausado"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(c.id)}
                      aria-label={`Excluir cupom ${c.code}`}
                      className="p-1 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* ABA 7: CONTA, IDENTIDADE, BANNER GLOBAL & SEGURANÇA */}
        {activeTab === "account" && (
          <AdminAccountStudio
            currentLoginEmail={adminEmail}
            onLoginEmailUpdated={(email) => setAdminEmail(email)}
            onFlashSuccess={flashSuccess}
            onFlashError={flashError}
          />
        )}
    </PanelShell>
  );
}
