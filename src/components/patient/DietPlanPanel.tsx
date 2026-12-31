"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Droplets,
  Heart,
  HelpCircle,
  MessageSquare,
  Printer,
  RefreshCw,
  Send,
  ShoppingCart,
  Sparkles,
  Utensils,
} from "lucide-react";
import {
  buildShoppingList,
  downloadMealPlanPdf,
  downloadShoppingListPdf,
  type MealPlanRecord,
} from "@/lib/diet-pdf";
import {
  loadDemoComments,
  loadDemoMealPlan,
  PORTAL_SYNC_CHANNEL,
  saveDemoComments,
  type MealPlanCommentRecord,
} from "@/lib/portal-store";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface DietPlanPanelProps {
  orderId: string;
  planName: string;
  patientName: string;
  onBack: () => void;
}

export function DietPlanPanel({
  orderId,
  planName,
  patientName,
  onBack,
}: DietPlanPanelProps) {
  // No site real (Supabase), nunca mostrar a dieta de demonstração: o paciente
  // só vê o plano que a Dra. Letícia publicou.
  const [liveMode] = useState(() => isSupabaseConfigured());
  const [livePlanState, setLivePlanState] = useState<"loading" | "ready" | "empty">(
    "loading"
  );
  const [mealPlan, setMealPlan] = useState<MealPlanRecord>(() =>
    loadDemoMealPlan(orderId)
  );
  const [comments, setComments] = useState<MealPlanCommentRecord[]>(() =>
    liveMode ? [] : loadDemoComments(orderId)
  );
  const [subTab, setSubTab] = useState<"diet" | "shopping" | "comments">("diet");
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [selectedMealId, setSelectedMealId] = useState<string>("all");
  const [commentTag, setCommentTag] = useState<
    "swap_request" | "liked" | "question"
  >("swap_request");
  const [commentError, setCommentError] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [livePulse, setLivePulse] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState<string | null>(null);
  // Lista de compras: "all" = plano inteiro; ou o id de uma refeição (ex.: café da manhã)
  const [shopMealId, setShopMealId] = useState<string>("all");

  // Escuta atualizações em tempo real (Supabase Realtime em produção OU BroadcastChannel no Demo)
  useEffect(() => {
    const supabaseReady = isSupabaseConfigured();

    if (supabaseReady) {
      const fetchLive = async () => {
        const res = await fetch(
          `/api/patient/meal-plan?orderId=${encodeURIComponent(orderId)}`
        ).catch(() => null);
        if (!res?.ok) {
          setLivePlanState((prev) => (prev === "ready" ? prev : "empty"));
          return;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          mealPlan?: MealPlanRecord | null;
          comments?: MealPlanCommentRecord[];
        };
        if (data.ok && data.mealPlan) {
          setMealPlan(data.mealPlan);
          setComments(data.comments ?? []);
          setLivePlanState("ready");
        } else {
          setLivePlanState((prev) => (prev === "ready" ? prev : "empty"));
        }
      };

      fetchLive();

      const supabase = createClient();
      if (!supabase) return;
      const rtChannel = supabase
        .channel(`patient-meal-plan-${orderId}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "meal_plans" },
          () => {
            fetchLive();
            setLivePulse(true);
            setTimeout(() => setLivePulse(false), 3500);
          }
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "meal_plan_comments" },
          () => {
            fetchLive();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(rtChannel);
      };
    }

    const refresh = () => {
      setMealPlan(loadDemoMealPlan(orderId));
      setComments(loadDemoComments(orderId));
      setLivePulse(true);
      setTimeout(() => setLivePulse(false), 3500);
    };

    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(PORTAL_SYNC_CHANNEL);
      channel.onmessage = (ev) => {
        if (ev.data?.topic === "meal_plan" || ev.data?.topic === "comments") {
          refresh();
        }
      };
    } catch {
      // fallback abaixo
    }

    const onStorage = () => refresh();
    window.addEventListener("storage", onStorage);
    return () => {
      channel?.close();
      window.removeEventListener("storage", onStorage);
    };
  }, [orderId]);

  const mealsWithIngredients = useMemo(
    () => mealPlan.meals.filter((m) => (m.ingredients ?? []).some((i) => i.item.trim())),
    [mealPlan.meals]
  );

  const shoppingRows = useMemo(
    () => buildShoppingList(mealPlan, shopMealId === "all" ? null : shopMealId),
    [mealPlan, shopMealId]
  );

  const groupedShopping = useMemo(() => {
    const map = new Map<string, MealPlanRecord["shoppingList"]>();
    for (const item of shoppingRows) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return Array.from(map.entries());
  }, [shoppingRows]);

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = commentText.trim();
    if (text.length < 2) return;

    setCommentError(false);
    if (isSupabaseConfigured()) {
      const res = await fetch("/api/patient/meal-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mealPlanId: mealPlan.id,
          mealId: selectedMealId === "all" ? null : selectedMealId,
          tag: commentTag,
          message: text,
        }),
      }).catch(() => null);
      if (res?.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          comment?: MealPlanCommentRecord;
        };
        if (data.ok && data.comment) {
          setComments((prev) => [...prev, data.comment!]);
          setCommentText("");
          return;
        }
      }
      // O texto continua na caixa para ela tentar de novo.
      setCommentError(true);
      return;
    }

    const newEntry: MealPlanCommentRecord = {
      id: `c-${Date.now()}`,
      mealId: selectedMealId === "all" ? null : selectedMealId,
      authorRole: "patient",
      authorName: patientName,
      tag: commentTag,
      message: text,
      resolved: false,
      createdAt: new Date().toISOString(),
    };

    const next = [...comments, newEntry];
    setComments(next);
    saveDemoComments(next);
    setCommentText("");
  };

  const handleDownloadDiet = async () => {
    setDownloadingPdf("diet");
    try {
      await downloadMealPlanPdf({ patientName, planName, mealPlan });
    } finally {
      setDownloadingPdf(null);
    }
  };

  const handleDownloadShopping = async (mealId: string | null = null) => {
    setDownloadingPdf(mealId ? `shop-${mealId}` : "shop");
    try {
      await downloadShoppingListPdf({ patientName, mealPlan, mealId });
    } finally {
      setDownloadingPdf(null);
    }
  };

  const handleDownloadMeal = async (mealId: string) => {
    setDownloadingPdf(`meal-${mealId}`);
    try {
      await downloadMealPlanPdf({ patientName, planName, mealPlan, mealId });
    } finally {
      setDownloadingPdf(null);
    }
  };

  if (liveMode && livePlanState !== "ready") {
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
        <div className="mt-8 flex flex-col items-center gap-3 text-center">
          <Utensils className="h-8 w-8 text-wine-900" />
          <h2 className="font-display text-2xl font-medium text-wine-900">
            {livePlanState === "loading"
              ? "Carregando seu plano alimentar..."
              : "Seu plano alimentar ainda está sendo preparado"}
          </h2>
          {livePlanState === "empty" && (
            <p className="max-w-md text-sm leading-relaxed text-ink-700">
              Assim que a Dra. Letícia publicar a sua dieta, ela aparece aqui
              automaticamente e você recebe um aviso por e-mail.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[30px] bg-white p-6 shadow-card sm:p-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold tracking-[0.12em] text-wine-900 uppercase hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao Painel do Paciente
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadDiet}
            disabled={downloadingPdf !== null}
            className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-4 py-2 font-sans text-[10.5px] font-semibold tracking-[0.08em] text-cream-50 uppercase shadow-soft transition-colors hover:bg-wine-800 disabled:opacity-60"
          >
            <Printer className="h-3.5 w-3.5" />
            {downloadingPdf === "diet" ? "Gerando..." : "Imprimir Dieta (PDF)"}
          </button>

          <button
            type="button"
            onClick={() => handleDownloadShopping(null)}
            disabled={downloadingPdf !== null}
            className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/25 bg-cream-50 px-4 py-2 font-sans text-[10.5px] font-semibold tracking-[0.08em] text-wine-900 uppercase transition-colors hover:bg-cream-200 disabled:opacity-60"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {downloadingPdf === "shop"
              ? "Gerando..."
              : "Imprimir Lista de Compras (PDF)"}
          </button>
        </div>
      </div>

      {/* Cabeçalho da Dieta + Aviso de Sincronização em Tempo Real */}
      <div className="mt-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="font-sans text-[10.5px] font-bold tracking-[0.16em] text-wine-700 uppercase">
            Versão {mealPlan.version} · Sincronizada em tempo real com a Dra. Letícia
          </p>
          <h2 className="mt-1 font-display text-3xl font-medium text-wine-900 sm:text-4xl">
            {mealPlan.title}
          </h2>
          <p className="mt-1 text-xs text-ink-700">{mealPlan.subtitle}</p>
        </div>

        {livePulse && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 font-sans text-[10.5px] font-bold text-emerald-900 uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Atualizado agora pela Dra. Letícia!
          </span>
        )}
      </div>

      {/* Faixa de Metas Diárias */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        <div className="rounded-2xl bg-cream-50 p-3.5 text-center">
          <p className="font-sans text-[9.5px] font-bold text-wine-700 uppercase">
            Calorias
          </p>
          <p className="mt-0.5 font-display text-2xl font-semibold text-wine-900">
            {mealPlan.dailyKcalTarget}
          </p>
          <p className="text-[10px] text-ink-500">kcal / dia</p>
        </div>
        <div className="rounded-2xl bg-cream-50 p-3.5 text-center">
          <p className="font-sans text-[9.5px] font-bold text-wine-700 uppercase">
            Proteínas
          </p>
          <p className="mt-0.5 font-display text-2xl font-semibold text-wine-900">
            {mealPlan.proteinTargetG}g
          </p>
          <p className="text-[10px] text-ink-500">diárias</p>
        </div>
        <div className="rounded-2xl bg-cream-50 p-3.5 text-center">
          <p className="font-sans text-[9.5px] font-bold text-wine-700 uppercase">
            Carboidratos
          </p>
          <p className="mt-0.5 font-display text-2xl font-semibold text-wine-900">
            {mealPlan.carbsTargetG}g
          </p>
          <p className="text-[10px] text-ink-500">diários</p>
        </div>
        <div className="rounded-2xl bg-cream-50 p-3.5 text-center">
          <p className="font-sans text-[9.5px] font-bold text-wine-700 uppercase">
            Gorduras
          </p>
          <p className="mt-0.5 font-display text-2xl font-semibold text-wine-900">
            {mealPlan.fatTargetG}g
          </p>
          <p className="text-[10px] text-ink-500">diárias</p>
        </div>
        <div className="col-span-2 rounded-2xl bg-cream-50 p-3.5 text-center sm:col-span-1">
          <p className="inline-flex items-center gap-1 font-sans text-[9.5px] font-bold text-wine-700 uppercase">
            <Droplets className="h-3 w-3" />
            Água
          </p>
          <p className="mt-0.5 font-display text-2xl font-semibold text-wine-900">
            {mealPlan.waterTargetLiters} L
          </p>
          <p className="text-[10px] text-ink-500">meta diária</p>
        </div>
      </div>

      {/* Sub-abas: Dieta | Lista de Compras | Comentários & Trocas */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-cream-200 pb-4">
        <button
          type="button"
          onClick={() => setSubTab("diet")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-semibold uppercase transition",
            subTab === "diet"
              ? "bg-wine-900 text-cream-50"
              : "bg-cream-100 text-wine-900 hover:bg-cream-200"
          )}
        >
          <Utensils className="h-3.5 w-3.5" />
          Dieta Estruturada ({mealPlan.meals.length} refeições)
        </button>

        <button
          type="button"
          onClick={() => setSubTab("shopping")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-semibold uppercase transition",
            subTab === "shopping"
              ? "bg-wine-900 text-cream-50"
              : "bg-cream-100 text-wine-900 hover:bg-cream-200"
          )}
        >
          <ShoppingCart className="h-3.5 w-3.5" />
          Lista de Compras ({buildShoppingList(mealPlan).length} itens)
        </button>

        <button
          type="button"
          onClick={() => setSubTab("comments")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-semibold uppercase transition",
            subTab === "comments"
              ? "bg-wine-900 text-cream-50"
              : "bg-cream-100 text-wine-900 hover:bg-cream-200"
          )}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Conversar: trocas, elogios e dúvidas ({comments.length})
        </button>
      </div>

      {/* ABA 1: DIETA ESTRUTURADA */}
      {subTab === "diet" && (
        <div className="mt-6 space-y-5">
          {mealPlan.meals.map((meal) => (
            <div
              key={meal.id}
              className="overflow-hidden rounded-[24px] border border-cream-200 bg-cream-50/40"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 bg-wine-900 px-5 py-3 text-cream-50">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 font-sans text-[10.5px] font-bold">
                    <Clock className="h-3 w-3" />
                    {meal.time}
                  </span>
                  <h3 className="font-display text-2xl font-medium">
                    {meal.name}
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-sans text-[11px] font-semibold text-cream-200">
                    ~{meal.kcal} kcal
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDownloadMeal(meal.id)}
                    disabled={downloadingPdf !== null}
                    aria-label={`Baixar o cardápio de ${meal.name} em PDF`}
                    className="inline-flex items-center gap-1 rounded-full border border-cream-200/60 px-3 py-1 font-sans text-[9.5px] font-bold text-cream-50 uppercase hover:bg-white/10 disabled:opacity-60"
                  >
                    <Printer className="h-3 w-3" />
                    {downloadingPdf === `meal-${meal.id}` ? "Gerando..." : "PDF"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMealId(meal.id);
                      setSubTab("comments");
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-cream-200 px-3 py-1 font-sans text-[9.5px] font-bold text-wine-900 uppercase hover:bg-white"
                  >
                    <MessageSquare className="h-3 w-3" />
                    Comentar refeição
                  </button>
                </div>
              </div>

              <div className="divide-y divide-cream-200/80 p-4">
                {meal.items.map((item) => (
                  <div key={item.id} className="py-3 first:pt-1 last:pb-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-wine-900">
                        • {item.food}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.quantity && (
                          <span className="rounded-full bg-cream-200/70 px-3 py-0.5 font-sans text-[11px] font-bold text-wine-900">
                            {item.quantity}
                          </span>
                        )}
                        {item.weightGrams && item.weightGrams > 0 && !item.quantity?.includes(`${item.weightGrams}`) && (
                          <span className="rounded-full bg-white px-2.5 py-0.5 font-sans text-[10px] font-semibold text-ink-700 border border-cream-300">
                            {item.weightGrams} g
                          </span>
                        )}
                        {item.kcal && item.kcal > 0 && (
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-sans text-[10px] font-bold text-amber-900 border border-amber-200">
                            {item.kcal} kcal
                          </span>
                        )}
                      </div>
                    </div>
                    {(item.proteinG || item.carbsG || item.fatG) ? (
                      <p className="mt-1 pl-3 font-sans text-[10.5px] font-medium text-ink-500">
                        Macros: P {item.proteinG ?? 0}g · C {item.carbsG ?? 0}g · G {item.fatG ?? 0}g
                      </p>
                    ) : null}
                    {item.substitutions && (
                      <p className="mt-1 pl-3 text-xs italic text-ink-600">
                        Substituições: {item.substitutions}
                      </p>
                    )}
                  </div>
                ))}
                {meal.notes && (
                  <p className="pt-2.5 text-xs font-medium text-wine-800">
                    Obs.: {meal.notes}
                  </p>
                )}
                {(meal.ingredients ?? []).some((i) => i.item.trim()) && (
                  <div className="pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="inline-flex items-center gap-1.5 font-sans text-[10px] font-bold tracking-[0.12em] text-wine-900 uppercase">
                        <ShoppingCart className="h-3.5 w-3.5" />
                        Insumos para compra
                      </p>
                      <button
                        type="button"
                        onClick={() => handleDownloadShopping(meal.id)}
                        disabled={downloadingPdf !== null}
                        className="inline-flex items-center gap-1 rounded-full border border-wine-900/25 bg-white px-3 py-1 font-sans text-[9.5px] font-bold text-wine-900 uppercase hover:bg-cream-100 disabled:opacity-60"
                      >
                        <Printer className="h-3 w-3" />
                        {downloadingPdf === `shop-${meal.id}`
                          ? "Gerando..."
                          : "Lista desta refeição (PDF)"}
                      </button>
                    </div>
                    <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                      {(meal.ingredients ?? [])
                        .filter((i) => i.item.trim())
                        .map((ing) => (
                          <li
                            key={ing.id}
                            className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-1.5 text-xs text-ink-800"
                          >
                            <span>{ing.item}</span>
                            <span className="shrink-0 font-sans text-[11px] font-bold text-wine-900">
                              {ing.quantity}
                            </span>
                          </li>
                        ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ))}

          {mealPlan.generalNotes && (
            <div className="rounded-[22px] border border-wine-900/15 bg-cream-50 p-5">
              <p className="font-sans text-[10.5px] font-bold tracking-[0.14em] text-wine-900 uppercase">
                Orientações da Dra. Letícia Cabeça
              </p>
              <p className="mt-2 text-xs leading-relaxed text-ink-800">
                {mealPlan.generalNotes}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ABA 2: LISTA DE COMPRAS INTERATIVA */}
      {subTab === "shopping" && (
        <div className="mt-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <label className="block">
              <span className="font-sans text-[10.5px] font-bold tracking-[0.12em] text-wine-900 uppercase">
                Ver lista de
              </span>
              <select
                value={shopMealId}
                onChange={(e) => setShopMealId(e.target.value)}
                className="mt-1 block rounded-xl border border-cream-300 bg-white px-3.5 py-2 text-xs text-ink-900 focus:border-wine-900 focus:outline-none"
              >
                <option value="all">Todas as refeições</option>
                {mealsWithIngredients.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => handleDownloadShopping(shopMealId === "all" ? null : shopMealId)}
              disabled={downloadingPdf !== null || shoppingRows.length === 0}
              className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-4 py-2 font-sans text-[10.5px] font-semibold tracking-[0.08em] text-cream-50 uppercase shadow-soft hover:bg-wine-800 disabled:opacity-60"
            >
              <Printer className="h-3.5 w-3.5" />
              {downloadingPdf?.startsWith("shop") ? "Gerando..." : "Baixar esta lista (PDF)"}
            </button>
          </div>
          {shoppingRows.length === 0 && (
            <p className="mt-4 rounded-2xl bg-cream-50 p-4 text-xs text-ink-700">
              A Dra. Letícia ainda não informou os insumos de compra desta lista.
              Se precisar, peça na aba de conversa.
            </p>
          )}
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {groupedShopping.map(([category, items]) => (
            <div
              key={category}
              className="rounded-[24px] border border-cream-200 bg-cream-50/50 p-5"
            >
              <h3 className="font-sans text-xs font-bold tracking-[0.14em] text-wine-900 uppercase">
                {category}
              </h3>
              <ul className="mt-3 space-y-2.5">
                {items.map((item) => {
                  const done = Boolean(checkedItems[item.id]);
                  return (
                    <li key={item.id}>
                      <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2.5 text-xs shadow-2xs transition-colors hover:bg-cream-50">
                        <span className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={done}
                            onChange={(e) =>
                              setCheckedItems((prev) => ({
                                ...prev,
                                [item.id]: e.target.checked,
                              }))
                            }
                            className="h-4 w-4 rounded border-wine-900 text-wine-900 focus:ring-wine-900"
                          />
                          <span
                            className={cn(
                              "font-medium",
                              done
                                ? "text-ink-400 line-through"
                                : "text-ink-900"
                            )}
                          >
                            {item.item}
                          </span>
                        </span>
                        <span className="shrink-0 font-sans text-[11px] font-bold text-wine-900">
                          {item.quantity}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        </div>
      )}

      {/* ABA 3: COMENTÁRIOS E NEGOCIAÇÃO DE INGREDIENTES EM TEMPO REAL */}
      {subTab === "comments" && (
        <div className="mt-6 space-y-5">
          <div className="space-y-3">
            {comments.map((c) => {
              const isNutri = c.authorRole === "admin";
              const mealName = c.mealId
                ? mealPlan.meals.find((m) => m.id === c.mealId)?.name
                : null;
              return (
                <div
                  key={c.id}
                  className={cn(
                    "rounded-2xl border p-4",
                    isNutri
                      ? "border-wine-900/20 bg-cream-50"
                      : "border-cream-200 bg-white"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-sans text-xs font-bold text-wine-900">
                        {c.authorName}
                      </span>
                      {mealName && (
                        <span className="rounded-full bg-cream-200 px-2.5 py-0.5 font-sans text-[9.5px] font-bold text-wine-900 uppercase">
                          {mealName}
                        </span>
                      )}
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 font-sans text-[9.5px] font-bold uppercase",
                          c.tag === "liked"
                            ? "bg-emerald-100 text-emerald-900"
                            : c.tag === "swap_request"
                              ? "bg-amber-100 text-amber-900"
                              : c.tag === "nutritionist_reply"
                                ? "bg-wine-900 text-cream-50"
                                : "bg-sky-100 text-sky-900"
                        )}
                      >
                        {c.tag === "liked"
                          ? "Gostei"
                          : c.tag === "swap_request"
                            ? "Pedido de troca"
                            : c.tag === "nutritionist_reply"
                              ? "Resposta Dra. Letícia"
                              : "Dúvida"}
                      </span>
                    </div>
                    <span className="text-[10.5px] text-ink-500">
                      {new Date(c.createdAt).toLocaleString("pt-BR")}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-ink-800">
                    {c.message}
                  </p>
                  {c.resolved && (
                    <p className="mt-2 inline-flex items-center gap-1 font-sans text-[10px] font-bold text-emerald-700 uppercase">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Ajuste aplicado pela Dra. Letícia
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Formulário de Novo Comentário / Pedido de Troca */}
          <form
            onSubmit={handleSendComment}
            className="rounded-[24px] border border-wine-900/15 bg-cream-50/70 p-5"
          >
            <p className="font-sans text-xs font-bold tracking-[0.1em] text-wine-900 uppercase">
              Pedir troca, elogiar uma refeição ou tirar dúvida
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <select
                value={selectedMealId}
                onChange={(e) => setSelectedMealId(e.target.value)}
                className="rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-xs text-ink-900 focus:border-wine-900 focus:outline-none"
              >
                <option value="all">Sobre o plano geral</option>
                {mealPlan.meals.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.time} · {m.name}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setCommentTag("swap_request")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-[10.5px] font-semibold",
                    commentTag === "swap_request"
                      ? "border-wine-900 bg-wine-900 text-cream-50"
                      : "border-cream-300 bg-white text-ink-700"
                  )}
                >
                  <RefreshCw className="h-3 w-3" />
                  Pedir troca
                </button>
                <button
                  type="button"
                  onClick={() => setCommentTag("liked")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-[10.5px] font-semibold",
                    commentTag === "liked"
                      ? "border-emerald-700 bg-emerald-700 text-white"
                      : "border-cream-300 bg-white text-ink-700"
                  )}
                >
                  <Heart className="h-3 w-3" />
                  Gostei
                </button>
                <button
                  type="button"
                  onClick={() => setCommentTag("question")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-[10.5px] font-semibold",
                    commentTag === "question"
                      ? "border-wine-900 bg-wine-900 text-cream-50"
                      : "border-cream-300 bg-white text-ink-700"
                  )}
                >
                  <HelpCircle className="h-3 w-3" />
                  Dúvida
                </button>
              </div>
            </div>

            <textarea
              rows={3}
              required
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Ex.: Dra., não encontrei mamão essa semana, posso trocar por melão ou morango no café da manhã?"
              className="mt-3 w-full rounded-2xl border border-cream-300 bg-white px-4 py-3 text-xs text-ink-900 focus:border-wine-900 focus:outline-none"
            />

            {commentError && (
              <p role="alert" className="mt-2 text-xs font-semibold text-red-700">
                Sua mensagem não foi enviada. Confira a conexão e tente de novo.
              </p>
            )}

            <div className="mt-3 flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-wine-900 px-5 py-2.5 font-sans text-[11px] font-semibold tracking-[0.1em] text-cream-50 uppercase shadow-soft hover:bg-wine-800"
              >
                <Send className="h-3.5 w-3.5" />
                Enviar para a Dra. Letícia
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
