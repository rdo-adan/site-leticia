"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  CreditCard,
  FolderArchive,
  Lock,
  MessageSquare,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Utensils,
  Video,
} from "lucide-react";
import { SectionEyebrow } from "@/components/ui/EditorialElements";
import {
  EMPTY_ANAMNESIS_ANSWERS,
  type AnamnesisRecord,
} from "@/lib/anamnesis-schema";
import {
  downloadMealPlanPdf,
  downloadShoppingListPdf,
  type InvoiceRecord,
  type MealPlanRecord,
} from "@/lib/diet-pdf";
import { downloadPatientDossierZip } from "@/lib/patient-dossier-export";
import {
  buildGoogleCalendarUrl,
  loadDemoComments,
  loadDemoInvoices,
  loadDemoMealPlan,
  PORTAL_SYNC_CHANNEL,
  saveDemoComments,
  saveDemoInvoices,
  saveDemoMealPlan,
  type AdminAgendaItem,
  type MealPlanCommentRecord,
} from "@/lib/portal-store";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { cn, formatBRL } from "@/lib/utils";

type AdminTab = "invoices" | "diet" | "agenda" | "folders";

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
      patientName: "Mariana Silva (Exemplo)",
      patientEmail: "mariana@exemplo.com",
      planName: "LC30",
      consultationNumber: 1,
      scheduledAt: d2.toISOString(),
      meetingUrl: "https://meet.google.com/demo-lc-2",
      status: "scheduled",
    },
    {
      id: "ag-3",
      patientName: "Rafael Costa (Exemplo)",
      patientEmail: "rafael@exemplo.com",
      planName: "LC60",
      consultationNumber: 2,
      scheduledAt: d3.toISOString(),
      meetingUrl: "https://meet.google.com/demo-lc-3",
      status: "scheduled",
    },
  ];
}

export function AdminContent() {
  const supabaseReady = isSupabaseConfigured();

  // Verificação de segurança (Em produção exige Supabase Auth + role === 'admin')
  const [authChecking, setAuthChecking] = useState(supabaseReady);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(!supabaseReady);

  const [activeTab, setActiveTab] = useState<AdminTab>("invoices");
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(() =>
    loadDemoInvoices("DEMO-LC60-01", "LC60", 32400)
  );
  const [mealPlan, setMealPlan] = useState<MealPlanRecord>(() =>
    loadDemoMealPlan("DEMO-LC60-01")
  );
  const [comments, setComments] = useState<MealPlanCommentRecord[]>(() =>
    loadDemoComments()
  );
  const [replyText, setReplyText] = useState("");
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [newShoppingCat, setNewShoppingCat] = useState("Frutas e Verduras");
  const [newShoppingItem, setNewShoppingItem] = useState("");
  const [newShoppingQty, setNewShoppingQty] = useState("");
  const [agendaItems] = useState<AdminAgendaItem[]>(() => buildSampleAgenda());

  useEffect(() => {
    if (!supabaseReady) return;
    const supabase = createClient();
    if (!supabase) return;

    const verifyAdmin = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setIsAuthorizedAdmin(false);
        setAuthChecking(false);
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      setIsAuthorizedAdmin(profile?.role === "admin");
      setAuthChecking(false);
    };

    verifyAdmin();
  }, [supabaseReady]);

  // Escuta eventos em tempo real enviados pelo paciente (comprovantes, comentários, etc.)
  useEffect(() => {
    const syncAll = () => {
      setInvoices(loadDemoInvoices("DEMO-LC60-01", "LC60", 32400));
      setMealPlan(loadDemoMealPlan("DEMO-LC60-01"));
      setComments(loadDemoComments());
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
  }, []);

  if (authChecking) {
    return (
      <section className="bg-cream-editorial py-20 text-center">
        <p className="text-sm text-ink-700">Verificando credenciais...</p>
      </section>
    );
  }

  if (supabaseReady && !isAuthorizedAdmin) {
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
              Esta área é protegida por autenticação e políticas RLS do banco de
              dados. Apenas a conta administrativa da Dra. Letícia Cabeça tem
              permissão de acesso.
            </p>
            <div className="mt-6">
              <Link
                href="/paciente"
                className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-6 py-3 font-sans text-xs font-semibold text-cream-50 uppercase"
              >
                Ir para Área do Paciente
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

  const handleToggleInvoiceOk = (invoiceId: string) => {
    const next = invoices.map((inv) => {
      if (inv.id !== invoiceId) return inv;
      const nextVerified = !inv.nutritionistVerified;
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
    setSaveNotice("Status da fatura atualizado em tempo real na Área do Paciente!");
    setTimeout(() => setSaveNotice(null), 4000);
  };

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

  const handlePublishMealPlan = () => {
    const published: MealPlanRecord = {
      ...mealPlan,
      version: mealPlan.version + 1,
      updatedAt: new Date().toISOString(),
    };
    setMealPlan(published);
    saveDemoMealPlan(published);
    setSaveNotice(
      `Dieta v${published.version} publicada! O paciente já vê a mudança em tempo real.`
    );
    setTimeout(() => setSaveNotice(null), 4500);
  };

  const handleReplyComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (replyText.trim().length < 2) return;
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
    setSaveNotice("Resposta enviada em tempo real ao paciente!");
    setTimeout(() => setSaveNotice(null), 3500);
  };

  const handleDownloadDemoPatientZip = async () => {
    let savedRecord: AnamnesisRecord | null = null;
    try {
      const raw =
        window.localStorage.getItem("dra-leticia-demo-anamnesis-lc60") ||
        window.localStorage.getItem("dra-leticia-demo-anamnesis-lc30") ||
        window.localStorage.getItem("dra-leticia-demo-anamnesis-start-nutri");
      if (raw) savedRecord = JSON.parse(raw) as AnamnesisRecord;
    } catch {
      // noop
    }

    await downloadPatientDossierZip({
      patientName: "Paciente Demonstração",
      patientEmail: "paciente@exemplo.com",
      planName: "LC60",
      orderId: "DEMO-LC60-01",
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

  return (
    <section className="bg-cream-editorial py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold tracking-[0.12em] text-wine-900 uppercase hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao site
          </Link>

          <Link
            href="/paciente"
            className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/20 bg-white px-4 py-1.5 font-sans text-[10.5px] font-semibold text-wine-900 uppercase hover:bg-wine-900 hover:text-cream-50"
          >
            Abrir Área do Paciente (Testar tempo real)
          </Link>
        </div>

        {/* Cabeçalho do Consultório */}
        <div className="mt-6 rounded-[30px] bg-white p-7 shadow-card sm:p-9">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <SectionEyebrow label="Área Exclusiva · Dra. Letícia Cabeça (CRN-7 20308)" />
              <h1 className="mt-3 font-display text-4xl font-medium text-wine-900">
                Consultório Digital & Gestão de Pacientes
              </h1>
              <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-ink-700 sm:text-sm">
                Somente você visualiza todos os pacientes, agendas completas,
                comprovantes de pagamento e pastas clínicas. Alterações feitas
                aqui refletem em tempo real na Área do Paciente.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {awaitingOkCount > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1.5 font-sans text-[10.5px] font-bold text-amber-950 uppercase">
                  <Bell className="h-3.5 w-3.5" />
                  {awaitingOkCount} comprovante(s) aguardando seu OK
                </span>
              )}
              {openSwapRequests > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-wine-900/10 px-3.5 py-1.5 font-sans text-[10.5px] font-bold text-wine-900 uppercase">
                  <MessageSquare className="h-3.5 w-3.5" />
                  {openSwapRequests} comentário(s) na dieta
                </span>
              )}
            </div>
          </div>

          {!supabaseReady && (
            <div className="mt-5 flex items-start gap-2 rounded-2xl border border-wine-900/15 bg-cream-50 px-4 py-3 text-xs text-ink-700">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-wine-900" />
              <span>
                <strong>Modo Demonstração Local:</strong> abra{" "}
                <code className="font-semibold text-wine-900">/paciente</code> em
                outra aba do navegador. Ao dar <strong>OK</strong> em uma fatura
                ou alterar um ingrediente da dieta aqui, a aba do paciente
                atualiza na mesma hora! Em produção (com Supabase), apenas a
                conta <code>role = &apos;admin&apos;</code> da Dra. Letícia entra
                nesta rota.
              </span>
            </div>
          )}

          {saveNotice && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
              <Sparkles className="h-4 w-4 shrink-0 text-emerald-700" />
              {saveNotice}
            </div>
          )}

          {/* Abas do Consultório */}
          <div className="mt-6 flex flex-wrap gap-2 border-t border-cream-200 pt-5">
            <button
              type="button"
              onClick={() => setActiveTab("invoices")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-semibold uppercase transition-all",
                activeTab === "invoices"
                  ? "bg-wine-900 text-cream-50"
                  : "bg-cream-100 text-wine-900 hover:bg-cream-200"
              )}
            >
              <CreditCard className="h-3.5 w-3.5" />
              Faturas & OK (2 Etapas)
              {awaitingOkCount > 0 && (
                <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] text-white">
                  {awaitingOkCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("diet")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-semibold uppercase transition-all",
                activeTab === "diet"
                  ? "bg-wine-900 text-cream-50"
                  : "bg-cream-100 text-wine-900 hover:bg-cream-200"
              )}
            >
              <Utensils className="h-3.5 w-3.5" />
              Editar Dieta & Comentários
              {openSwapRequests > 0 && (
                <span className="rounded-full bg-wine-700 px-1.5 py-0.5 text-[9px] text-white">
                  {openSwapRequests}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("agenda")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-semibold uppercase transition-all",
                activeTab === "agenda"
                  ? "bg-wine-900 text-cream-50"
                  : "bg-cream-100 text-wine-900 hover:bg-cream-200"
              )}
            >
              <Calendar className="h-3.5 w-3.5" />
              Agenda Completa (Todos os Pacientes)
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("folders")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-semibold uppercase transition-all",
                activeTab === "folders"
                  ? "bg-wine-900 text-cream-50"
                  : "bg-cream-100 text-wine-900 hover:bg-cream-200"
              )}
            >
              <FolderArchive className="h-3.5 w-3.5" />
              Pastas Clínicas (.ZIP)
            </button>
          </div>
        </div>

        {/* ================================================================= */}
        {/* ABA 1: FATURAS & VERIFICAÇÃO EM 2 ETAPAS (DAR OK VERDINHO)        */}
        {/* ================================================================= */}
        {activeTab === "invoices" && (
          <div className="mt-6 rounded-[30px] bg-white p-7 shadow-card sm:p-9">
            <h2 className="font-display text-3xl font-medium text-wine-900">
              Conferência de Pagamentos (Verificação em 2 Etapas)
            </h2>
            <p className="mt-1 text-xs text-ink-700">
              Confira o comprovante enviado pelo paciente e seu extrato no Asaas.
              Ao clicar em <strong>Dar OK (Confirmar)</strong>, o status muda de
              vermelho/âmbar para <strong>OK verdinho</strong> instantaneamente
              para o paciente.
            </p>

            <div className="mt-6 space-y-3">
              {invoices.map((inv) => {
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
                          · Paciente Demonstração ({inv.planName})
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
                        <strong>{inv.receiptFileName || "Ainda não enviado"}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleInvoiceOk(inv.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 font-sans text-[11px] font-semibold tracking-[0.08em] uppercase transition-colors",
                          isOk
                            ? "border border-wine-900/20 bg-white text-wine-900 hover:bg-cream-100"
                            : "bg-emerald-700 text-white shadow-soft hover:bg-emerald-800"
                        )}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {isOk ? "Reverter para Pendente" : "Dar OK (Valor Recebido)"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* ABA 2: EDITOR DE DIETA, LISTA DE COMPRAS E COMENTÁRIOS TEMPO REAL */}
        {/* ================================================================= */}
        {activeTab === "diet" && (
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {/* Coluna esquerda (2/3): Editor da Dieta + Lista de Compras */}
            <div className="space-y-5 rounded-[30px] bg-white p-6 shadow-card sm:p-8 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-3xl font-medium text-wine-900">
                    Editor de Dieta (v{mealPlan.version})
                  </h2>
                  <p className="text-xs text-ink-600">
                    Edite alimentos, quantidades ou substituições e publique em
                    tempo real para o paciente.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadMealPlanPdf({
                        patientName: "Paciente Demonstração",
                        planName: "LC60",
                        mealPlan,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/20 px-3.5 py-2 font-sans text-[10px] font-semibold text-wine-900 uppercase hover:bg-cream-100"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    PDF Dieta
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadShoppingListPdf({
                        patientName: "Paciente Demonstração",
                        mealPlan,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/20 px-3.5 py-2 font-sans text-[10px] font-semibold text-wine-900 uppercase hover:bg-cream-100"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    PDF Compras
                  </button>
                  <button
                    type="button"
                    onClick={handlePublishMealPlan}
                    className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-5 py-2 font-sans text-[10.5px] font-semibold text-cream-50 uppercase shadow-soft hover:bg-wine-800"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Publicar em Tempo Real
                  </button>
                </div>
              </div>

              {mealPlan.meals.map((meal) => (
                <div
                  key={meal.id}
                  className="rounded-2xl border border-cream-200 bg-cream-50/50 p-4"
                >
                  <p className="font-sans text-xs font-bold tracking-[0.1em] text-wine-900 uppercase">
                    {meal.time} · {meal.name} (~{meal.kcal} kcal)
                  </p>
                  <div className="mt-3 space-y-3">
                    {meal.items.map((item) => (
                      <div
                        key={item.id}
                        className="grid gap-2 rounded-xl bg-white p-3 sm:grid-cols-12"
                      >
                        <input
                          type="text"
                          value={item.food}
                          onChange={(e) =>
                            handleUpdateMealItem(
                              meal.id,
                              item.id,
                              "food",
                              e.target.value
                            )
                          }
                          className="rounded-lg border border-cream-300 px-2.5 py-1.5 text-xs font-semibold text-wine-900 focus:border-wine-900 focus:outline-none sm:col-span-5"
                        />
                        <input
                          type="text"
                          value={item.quantity}
                          onChange={(e) =>
                            handleUpdateMealItem(
                              meal.id,
                              item.id,
                              "quantity",
                              e.target.value
                            )
                          }
                          className="rounded-lg border border-cream-300 px-2.5 py-1.5 text-xs text-ink-800 focus:border-wine-900 focus:outline-none sm:col-span-3"
                        />
                        <input
                          type="text"
                          value={item.substitutions}
                          onChange={(e) =>
                            handleUpdateMealItem(
                              meal.id,
                              item.id,
                              "substitutions",
                              e.target.value
                            )
                          }
                          placeholder="Substituições..."
                          className="rounded-lg border border-cream-300 px-2.5 py-1.5 text-xs italic text-ink-600 focus:border-wine-900 focus:outline-none sm:col-span-4"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Adicionar item rápido na Lista de Compras */}
              <div className="rounded-2xl border border-cream-200 bg-cream-50/50 p-4">
                <p className="font-sans text-xs font-bold tracking-[0.1em] text-wine-900 uppercase">
                  Lista de Compras ({mealPlan.shoppingList.length} itens)
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-12">
                  <select
                    value={newShoppingCat}
                    onChange={(e) => setNewShoppingCat(e.target.value)}
                    className="rounded-xl border border-cream-300 bg-white px-2.5 py-2 text-xs sm:col-span-4"
                  >
                    <option>Proteínas</option>
                    <option>Frutas e Verduras</option>
                    <option>Carboidratos e Grãos</option>
                    <option>Laticínios e Gorduras Boas</option>
                  </select>
                  <input
                    type="text"
                    value={newShoppingItem}
                    onChange={(e) => setNewShoppingItem(e.target.value)}
                    placeholder="Novo ingrediente..."
                    className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs sm:col-span-4"
                  />
                  <input
                    type="text"
                    value={newShoppingQty}
                    onChange={(e) => setNewShoppingQty(e.target.value)}
                    placeholder="Qtd. (ex: 500g)"
                    className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs sm:col-span-2"
                  />
                  <button
                    type="button"
                    onClick={handleAddShoppingItem}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-wine-900 px-3 py-2 font-sans text-[10px] font-semibold text-cream-50 uppercase sm:col-span-2"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {mealPlan.shoppingList.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-cream-300 bg-white px-3 py-1 text-[11px] text-ink-800"
                    >
                      {s.item} ({s.quantity})
                      <button
                        type="button"
                        onClick={() => handleRemoveShoppingItem(s.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Coluna direita (1/3): Comentários & Negociação do Paciente */}
            <div className="flex flex-col justify-between rounded-[30px] bg-white p-6 shadow-card">
              <div>
                <h3 className="font-display text-2xl font-medium text-wine-900">
                  Comentários do Paciente
                </h3>
                <p className="mt-1 text-xs text-ink-600">
                  Negocie trocas de ingredientes e responda aqui.
                </p>

                <div className="mt-4 max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
                  {comments.map((c) => (
                    <div
                      key={c.id}
                      className={cn(
                        "rounded-2xl border p-3.5 text-xs",
                        c.authorRole === "admin"
                          ? "border-wine-900/20 bg-cream-50"
                          : "border-amber-200 bg-amber-50/40"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-wine-900">
                          {c.authorName}
                        </span>
                        <span className="text-[10px] text-ink-500">
                          {c.tag === "swap_request" && (
                            <span className="inline-flex items-center gap-0.5 font-bold text-amber-800">
                              <RefreshCw className="h-3 w-3" /> Troca
                            </span>
                          )}
                        </span>
                      </div>
                      <p className="mt-1.5 leading-relaxed text-ink-800">
                        {c.message}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleReplyComment} className="mt-4 space-y-2">
                <textarea
                  rows={3}
                  required
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Responder ao paciente (ex.: Troquei o mamão por melão na versão atualizada!)..."
                  className="w-full rounded-2xl border border-cream-300 bg-cream-50/50 p-3 text-xs text-ink-900 focus:border-wine-900 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-wine-900 px-4 py-2.5 font-sans text-[10.5px] font-semibold text-cream-50 uppercase hover:bg-wine-800"
                >
                  <Send className="h-3.5 w-3.5" />
                  Responder e Marcar Resolvido
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* ABA 3: AGENDA COMPLETA EXCLUSIVA DA DRA. LETÍCIA (GOOGLE MEET)    */}
        {/* ================================================================= */}
        {activeTab === "agenda" && (
          <div className="mt-6 rounded-[30px] bg-white p-7 shadow-card sm:p-9">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-3xl font-medium text-wine-900">
                  Agenda Completa de Consultas (Visão da Nutricionista)
                </h2>
                <p className="mt-1 text-xs text-ink-700">
                  Somente você visualiza os nomes e planos de cada horário. Os
                  pacientes enxergam apenas &quot;Disponível&quot; ou
                  &quot;Indisponível&quot;.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {agendaItems.map((item) => {
                const gCal = buildGoogleCalendarUrl({
                  title: `Consulta ${item.planName} — ${item.patientName}`,
                  startIso: item.scheduledAt,
                  durationMinutes: 60,
                  details: `Paciente: ${item.patientName} (${item.patientEmail}) · ${item.consultationNumber}ª consulta · Google Meet: ${item.meetingUrl}`,
                  location: item.meetingUrl,
                });

                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-[24px] border border-cream-200 bg-cream-50/60 p-5"
                  >
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-wine-900 px-3 py-0.5 font-sans text-[9.5px] font-bold text-cream-50 uppercase">
                        {item.planName} · {item.consultationNumber}ª Consulta
                      </span>
                      <h3 className="mt-3 font-display text-2xl font-semibold text-wine-900">
                        {item.patientName}
                      </h3>
                      <p className="text-xs text-ink-600">{item.patientEmail}</p>
                      <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                        <CalendarCheck2 className="h-4 w-4 text-emerald-700" />
                        {new Date(item.scheduledAt).toLocaleString("pt-BR", {
                          weekday: "short",
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <a
                        href={item.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-wine-900 px-3.5 py-2 font-sans text-[10px] font-semibold text-cream-50 uppercase hover:bg-wine-800"
                      >
                        <Video className="h-3.5 w-3.5" />
                        Google Meet
                      </a>
                      <a
                        href={gCal}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-wine-900/20 bg-white px-3.5 py-2 font-sans text-[10px] font-semibold text-wine-900 uppercase hover:bg-cream-100"
                      >
                        <Calendar className="h-3.5 w-3.5" />
                        Google Agenda
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* ABA 4: PASTAS INDIVIDUAIS DOS PACIENTES (.ZIP + PDF + FOTOS)      */}
        {/* ================================================================= */}
        {activeTab === "folders" && (
          <div className="mt-6 rounded-[30px] bg-white p-7 shadow-card sm:p-9">
            <h2 className="font-display text-3xl font-medium text-wine-900">
              Pastas Clínicas dos Pacientes
            </h2>
            <p className="mt-1 text-xs text-ink-700">
              Cada paciente possui uma pasta isolada contendo o Relatório
              Estilizado com logo LC, gráficos, lista numerada Chave:Valor,
              fotos enviadas e exames laboratoriais.
            </p>

            <div className="mt-6 rounded-[24px] border border-cream-200 bg-cream-50/60 p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="font-sans text-[10px] font-bold tracking-[0.14em] text-wine-700 uppercase">
                    Pasta Individual · Pedido #DEMO-LC60-01
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-semibold text-wine-900">
                    Paciente Demonstração (Plano LC60)
                  </h3>
                  <p className="mt-1 text-xs text-ink-700">
                    Inclui: <code>01_Relatorio_Clinico_Completo_Dra_Leticia.pdf</code> ·{" "}
                    <code>02_Formulario_Anamnese_Dados.json</code> ·{" "}
                    <code>03_Resumo_Prontuario_DietSystem.txt</code> ·{" "}
                    <code>fotos/</code> · <code>exames/</code>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadDemoPatientZip}
                  className="inline-flex shrink-0 items-center gap-2 rounded-full bg-wine-900 px-6 py-3 font-sans text-xs font-semibold tracking-[0.1em] text-cream-50 uppercase shadow-soft hover:bg-wine-800"
                >
                  <FolderArchive className="h-4 w-4" />
                  Baixar Pasta Completa (.ZIP)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
