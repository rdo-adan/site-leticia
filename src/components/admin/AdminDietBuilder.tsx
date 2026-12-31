"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Download,
  Flame,
  MessageCircle,
  MessageSquare,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Send,
  ShoppingCart,
  Sparkles,
  Trash2,
  User,
  Utensils,
} from "lucide-react";
import {
  downloadMealPlanPdf,
  downloadShoppingListPdf,
  type MealBlockRecord,
  type MealItemRecord,
  type MealPlanRecord,
} from "@/lib/diet-pdf";
import { MealIngredientsEditor } from "@/components/admin/MealIngredientsEditor";
import { CustomFoodsPanel } from "@/components/admin/diet/CustomFoodsPanel";
import { FoodSearchInput } from "@/components/admin/diet/FoodSearchInput";
import { RestrictionsBanner } from "@/components/admin/diet/RestrictionsBanner";
import { SwapPicker } from "@/components/admin/diet/SwapPicker";
import { useFoodTable } from "@/components/admin/diet/useFoodTable";
import {
  applyItemPatch,
  buildAutoShopping,
  findPlanAlerts,
  FOOD_SOURCE_LABEL,
  selectFood,
  type FoodRecord,
  type MealAlert,
  type PatientRestrictions,
} from "@/lib/foods/food-table";
import {
  loadDemoComments,
  loadDemoMealPlan,
  loadDemoRestrictions,
  PORTAL_SYNC_CHANNEL,
  saveDemoComments,
  saveDemoMealPlan,
  type AdminPatientRecord,
  type MealPlanCommentRecord,
} from "@/lib/portal-store";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const UNITS = [
  "g",
  "mL",
  "unid",
  "col. sopa",
  "col. chá",
  "xícara",
  "fatia",
  "concha",
  "scoop",
  "porção",
  "pote",
  "à vontade",
];

const MEAL_PRESETS: Array<{ name: string; time: string }> = [
  { name: "Café da Manhã", time: "07:30" },
  { name: "Colação / Lanche da Manhã", time: "10:00" },
  { name: "Almoço", time: "12:30" },
  { name: "Lanche da Tarde", time: "16:00" },
  { name: "Pré-Treino", time: "18:00" },
  { name: "Jantar", time: "20:00" },
  { name: "Ceia", time: "22:00" },
  { name: "Refeição Extra", time: "21:30" },
];

function createEmptyFoodItem(): MealItemRecord {
  return {
    id: `food-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    food: "",
    quantity: "",
    qty: 1,
    unit: "porção",
    weightGrams: 100,
    kcal: 0,
    proteinG: 0,
    carbsG: 0,
    fatG: 0,
    substitutions: "",
  };
}

function createEmptyMeal(index: number): MealBlockRecord {
  const preset = MEAL_PRESETS[index % MEAL_PRESETS.length];
  return {
    id: `meal-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
    time: preset.time,
    name: preset.name,
    kcal: 0,
    notes: "",
    items: [createEmptyFoodItem()],
  };
}

/** Unidades da tabela primeiro, sem perder a que já está salva no item. */
function unitOptions(item: MealItemRecord, food?: FoodRecord): string[] {
  return Array.from(
    new Set([
      ...(food?.measures.map(([label]) => label) ?? []),
      ...UNITS,
      ...(item.unit ? [item.unit] : []),
    ])
  );
}

function formatStructuredQuantity(item: MealItemRecord): string {
  const parts: string[] = [];
  if (item.qty !== undefined && item.qty > 0 && item.unit) {
    parts.push(`${item.qty} ${item.unit}`);
  } else if (item.unit === "à vontade") {
    parts.push("À vontade");
  }
  if (
    item.weightGrams !== undefined &&
    item.weightGrams > 0 &&
    item.unit !== "g" &&
    item.unit !== "mL"
  ) {
    parts.push(`(${item.weightGrams} g)`);
  } else if (parts.length === 0 && item.weightGrams && item.weightGrams > 0) {
    parts.push(`${item.weightGrams} g`);
  }
  return parts.join(" ") || item.quantity || "";
}

function calcMealKcal(meal: MealBlockRecord): number {
  const sum = meal.items.reduce((acc, it) => acc + (Number(it.kcal) || 0), 0);
  return sum > 0 ? Math.round(sum) : Math.round(Number(meal.kcal) || 0);
}

/** Dieta nova no site real: nada preenchido, para nunca publicar um exemplo como prescrição. */
function createBlankMealPlan(orderId: string, patientName: string): MealPlanRecord {
  return {
    id: `new-${orderId}`,
    orderId,
    title: `Plano Alimentar — ${patientName}`,
    subtitle: "",
    dailyKcalTarget: 0,
    proteinTargetG: 0,
    carbsTargetG: 0,
    fatTargetG: 0,
    waterTargetLiters: 0,
    generalNotes: "",
    version: 0,
    updatedAt: new Date().toISOString(),
    meals: [createEmptyMeal(0)],
    shoppingList: [],
  };
}

/** O que falta para publicar (os mínimos são os mesmos que o servidor exige). */
function findMissingField(plan: MealPlanRecord): string | null {
  if (!(plan.dailyKcalTarget >= 800)) return "a meta calórica (mínimo de 800 kcal)";
  if (!(plan.proteinTargetG >= 20)) return "a meta de proteínas (mínimo de 20 g)";
  if (!(plan.carbsTargetG >= 20)) return "a meta de carboidratos (mínimo de 20 g)";
  if (!(plan.fatTargetG >= 15)) return "a meta de gorduras (mínimo de 15 g)";
  if (!(plan.waterTargetLiters >= 0.5)) return "a meta de água (mínimo de 0,5 L)";
  if (!plan.meals.some((m) => m.items.some((it) => it.food.trim()))) {
    return "pelo menos uma refeição com um alimento";
  }
  return null;
}

function ItemStatus({ item, alerts }: { item: MealItemRecord; alerts: MealAlert[] }) {
  if (!item.foodRef && alerts.length === 0) return null;
  return (
    <div className="mt-2 space-y-1 text-[11px]">
      {alerts.map((a, i) => (
        <p
          key={`${a.kind}-${a.label}-${i}`}
          className={cn(
            "flex items-start gap-1.5 rounded-xl px-2.5 py-1.5 font-semibold",
            a.kind === "allergy" ? "bg-red-50 text-red-900" : "bg-amber-50 text-amber-900"
          )}
        >
          <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
          {a.kind === "allergy"
            ? `Confira: pode conter ${a.label} (${a.where}).`
            : `O paciente disse que não gosta de ${a.label} (${a.where}).`}
        </p>
      ))}
      {item.foodRef && (
        <p className="text-ink-500">
          Cálculo automático: {item.foodBase}
          {item.foodRef.startsWith("own:") ? " (meus alimentos)" : " (TACO)"}
        </p>
      )}
    </div>
  );
}

interface AdminDietBuilderProps {
  patients: AdminPatientRecord[];
  /** Paciente escolhido na lista (botão "Dieta"). */
  initialOrderId?: string;
  onFlashSuccess: (msg: string) => void;
  onFlashError: (msg: string) => void;
}

export function AdminDietBuilder({
  patients,
  initialOrderId,
  onFlashSuccess,
  onFlashError,
}: AdminDietBuilderProps) {
  const supabaseReady = isSupabaseConfigured();
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    () => initialOrderId ?? patients[0]?.orderId ?? (supabaseReady ? "" : "DEMO-LC60-01")
  );

  // Mantém seleção válida caso a lista de pacientes mude
  useEffect(() => {
    if (
      patients.length > 0 &&
      !patients.some((p) => p.orderId === selectedOrderId)
    ) {
      setSelectedOrderId(patients[0].orderId);
    }
  }, [patients, selectedOrderId]);

  const selectedPatient = useMemo(
    () =>
      patients.find((p) => p.orderId === selectedOrderId) ?? patients[0] ?? null,
    [patients, selectedOrderId]
  );

  const [mealPlan, setMealPlan] = useState<MealPlanRecord>(() =>
    supabaseReady ? createBlankMealPlan("", "") : loadDemoMealPlan(selectedOrderId)
  );
  const [comments, setComments] = useState<MealPlanCommentRecord[]>(() =>
    supabaseReady ? [] : loadDemoComments(selectedOrderId)
  );
  // Pedido cuja dieta está na tela. Enquanto for outro, nada pode ser editado nem
  // publicado: a dieta de uma paciente não pode ir para outra.
  const [loadedOrderId, setLoadedOrderId] = useState(supabaseReady ? "" : selectedOrderId);
  const [loadFailed, setLoadFailed] = useState(false);
  const requestedOrderRef = useRef("");
  const isReady = loadedOrderId === selectedOrderId && selectedOrderId !== "";
  const [sendingReply, setSendingReply] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [replyMealId, setReplyMealId] = useState<string>("all");
  const [liveBadge, setLiveBadge] = useState(false);

  // Lista de compras quick add
  const [newShopCat, setNewShopCat] = useState("Proteínas");
  const [newShopItem, setNewShopItem] = useState("");
  const [newShopQty, setNewShopQty] = useState("");
  const [shopDays, setShopDays] = useState(7);

  const foodTable = useFoodTable();
  const [restrictions, setRestrictions] = useState<PatientRestrictions | null>(null);
  const [publishError, setPublishError] = useState("");
  const [confirmAllergy, setConfirmAllergy] = useState(false);
  const planAlerts = useMemo(
    () => findPlanAlerts(mealPlan.meals, restrictions),
    [mealPlan.meals, restrictions]
  );

  // Um aviso novo ou corrigido pede nova confirmação antes de publicar.
  useEffect(() => setConfirmAllergy(false), [planAlerts]);

  /** `commentsOnly`: chegou mensagem nova; não mexe na dieta que está sendo editada. */
  const loadPatientPlanAndComments = useCallback(
    async (orderId: string, commentsOnly = false) => {
      if (!supabaseReady) {
        setMealPlan(loadDemoMealPlan(orderId));
        setComments(loadDemoComments(orderId));
        setRestrictions(loadDemoRestrictions(orderId));
        setLoadedOrderId(orderId);
        return;
      }

      if (!commentsOnly) {
        requestedOrderRef.current = orderId;
        setLoadedOrderId("");
        setLoadFailed(false);
        setRestrictions(null);
        setPublishError("");
      }
      const res = await fetch(`/api/admin/meal-plan?orderId=${encodeURIComponent(orderId)}`, {
        cache: "no-store",
      }).catch(() => null);
      const data = (res?.ok ? await res.json().catch(() => null) : null) as {
        ok?: boolean;
        restrictions?: PatientRestrictions | null;
        mealPlan?: MealPlanRecord | null;
        comments?: MealPlanCommentRecord[];
      } | null;

      // Trocaram de paciente antes de esta resposta chegar.
      if (requestedOrderRef.current !== orderId) return;
      if (!data?.ok) {
        if (!commentsOnly) setLoadFailed(true);
        return;
      }
      setComments(data.comments ?? []);
      if (commentsOnly) return;
      setRestrictions(data.restrictions ?? null);
      setMealPlan(
        data.mealPlan ?? createBlankMealPlan(orderId, selectedPatient?.fullName ?? "Paciente")
      );
      setReplyMealId("all");
      setLoadedOrderId(orderId);
    },
    [supabaseReady, selectedPatient?.fullName]
  );

  useEffect(() => {
    if (!selectedOrderId) return;
    loadPatientPlanAndComments(selectedOrderId);

    if (supabaseReady) {
      const supabase = createClient();
      if (!supabase) return;
      const ch = supabase
        .channel(`admin-diet-rt-${selectedOrderId}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "meal_plan_comments" },
          () => {
            loadPatientPlanAndComments(selectedOrderId, true);
            setLiveBadge(true);
            setTimeout(() => setLiveBadge(false), 3000);
          }
        )
        .subscribe();
      return () => {
        supabase.removeChannel(ch);
      };
    }

    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel(PORTAL_SYNC_CHANNEL);
      bc.onmessage = (ev) => {
        if (ev.data?.topic === "comments") {
          setComments(loadDemoComments(selectedOrderId));
          setLiveBadge(true);
          setTimeout(() => setLiveBadge(false), 3000);
        }
      };
    } catch {
      // noop
    }
    return () => {
      bc?.close();
    };
  }, [selectedOrderId, supabaseReady, loadPatientPlanAndComments]);

  // Totais calculados ao vivo de todas as refeições/alimentos
  const liveTotals = useMemo(() => {
    let kcal = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;
    let totalFoods = 0;
    for (const meal of mealPlan.meals) {
      kcal += calcMealKcal(meal);
      for (const it of meal.items) {
        totalFoods += 1;
        protein += Number(it.proteinG) || 0;
        carbs += Number(it.carbsG) || 0;
        fat += Number(it.fatG) || 0;
      }
    }
    return {
      kcal: Math.round(kcal),
      protein: Math.round(protein),
      carbs: Math.round(carbs),
      fat: Math.round(fat),
      totalFoods,
    };
  }, [mealPlan.meals]);

  // Ajusta o número total de refeições em 1 clique
  const handleSetMealCount = (count: number) => {
    setMealPlan((prev) => {
      const current = prev.meals;
      if (count === current.length) return prev;
      if (count < current.length) {
        return { ...prev, meals: current.slice(0, count) };
      }
      const extras: MealBlockRecord[] = [];
      for (let i = current.length; i < count; i++) {
        extras.push(createEmptyMeal(i));
      }
      return { ...prev, meals: [...current, ...extras] };
    });
  };

  const handleAddMeal = () => {
    setMealPlan((prev) => ({
      ...prev,
      meals: [...prev.meals, createEmptyMeal(prev.meals.length)],
    }));
  };

  const handleDuplicateMeal = (mealId: string) => {
    setMealPlan((prev) => {
      const idx = prev.meals.findIndex((m) => m.id === mealId);
      if (idx < 0) return prev;
      const orig = prev.meals[idx];
      const clone: MealBlockRecord = {
        ...orig,
        id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: `${orig.name} (cópia)`,
        items: orig.items.map((it, j) => ({
          ...it,
          id: `food-${Date.now()}-${j}`,
        })),
      };
      const copy = [...prev.meals];
      copy.splice(idx + 1, 0, clone);
      return { ...prev, meals: copy };
    });
  };

  const handleRemoveMeal = (mealId: string) => {
    setMealPlan((prev) => ({
      ...prev,
      meals: prev.meals.filter((m) => m.id !== mealId),
    }));
  };

  const handleMoveMeal = (idx: number, dir: -1 | 1) => {
    setMealPlan((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.meals.length) return prev;
      const next = [...prev.meals];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, meals: next };
    });
  };

  const handleUpdateMealField = (
    mealId: string,
    field: "name" | "time" | "kcal" | "notes",
    value: string | number
  ) => {
    setMealPlan((prev) => ({
      ...prev,
      meals: prev.meals.map((m) =>
        m.id === mealId ? { ...m, [field]: value } : m
      ),
    }));
  };

  const handleAddFoodItem = (mealId: string) => {
    setMealPlan((prev) => ({
      ...prev,
      meals: prev.meals.map((m) =>
        m.id === mealId
          ? { ...m, items: [...m.items, createEmptyFoodItem()] }
          : m
      ),
    }));
  };

  const handleRemoveFoodItem = (mealId: string, itemId: string) => {
    setMealPlan((prev) => ({
      ...prev,
      meals: prev.meals.map((m) => {
        if (m.id !== mealId) return m;
        const remaining = m.items.filter((it) => it.id !== itemId);
        const kcalSum = remaining.reduce(
          (acc, it) => acc + (Number(it.kcal) || 0),
          0
        );
        return {
          ...m,
          items: remaining,
          kcal: kcalSum > 0 ? Math.round(kcalSum) : m.kcal,
        };
      }),
    }));
  };

  const handleUpdateFoodItem = (
    mealId: string,
    itemId: string,
    patch: Partial<MealItemRecord>
  ) => {
    setMealPlan((prev) => ({
      ...prev,
      meals: prev.meals.map((m) => {
        if (m.id !== mealId) return m;
        const nextItems = m.items.map((it) => {
          if (it.id !== itemId) return it;
          const merged = applyItemPatch(it, patch, foodTable.byRef.get(it.foodRef ?? "")?.measures);
          // Atualiza texto amigável `quantity` sempre que mexer em qty/unit/weightGrams
          if (
            "qty" in patch ||
            "unit" in patch ||
            "weightGrams" in patch
          ) {
            merged.quantity = formatStructuredQuantity(merged);
          }
          return merged;
        });
        const sumKcal = nextItems.reduce(
          (acc, it) => acc + (Number(it.kcal) || 0),
          0
        );
        return {
          ...m,
          items: nextItems,
          kcal: sumKcal > 0 ? Math.round(sumKcal) : m.kcal,
        };
      }),
    }));
  };

  const handleSelectFood = (mealId: string, item: MealItemRecord, food: FoodRecord) => {
    const next = selectFood(item, food);
    setMealPlan((prev) => ({
      ...prev,
      meals: prev.meals.map((m) => {
        if (m.id !== mealId) return m;
        const items = m.items.map((it) =>
          it.id === item.id ? { ...next, quantity: formatStructuredQuantity(next) } : it
        );
        return { ...m, items, kcal: Math.round(items.reduce((a, it) => a + (it.kcal ?? 0), 0)) };
      }),
    }));
  };

  const handleSyncTargetsFromFoods = () => {
    if (liveTotals.kcal === 0) {
      onFlashError("Preencha as calorias dos alimentos antes de calcular as metas.");
      return;
    }
    setMealPlan((prev) => ({
      ...prev,
      dailyKcalTarget: Math.max(800, liveTotals.kcal || prev.dailyKcalTarget),
      proteinTargetG: Math.max(20, liveTotals.protein || prev.proteinTargetG),
      carbsTargetG: Math.max(20, liveTotals.carbs || prev.carbsTargetG),
      fatTargetG: Math.max(15, liveTotals.fat || prev.fatTargetG),
    }));
    onFlashSuccess("Metas diárias sincronizadas com a soma dos alimentos!");
  };

  const handleAutoBuildShoppingList = () => {
    const next = buildAutoShopping(
      mealPlan.meals,
      mealPlan.shoppingList,
      shopDays,
      foodTable.foods
    );
    setMealPlan((prev) => ({ ...prev, shoppingList: next }));
    onFlashSuccess(
      `Lista somada para ${shopDays} dia(s): ${next.filter((i) => i.auto).length} alimento(s) das refeições.`
    );
  };

  const handleAddShoppingItem = () => {
    if (!newShopItem.trim()) return;
    setMealPlan((prev) => ({
      ...prev,
      shoppingList: [
        ...prev.shoppingList,
        {
          id: `s-${Date.now()}`,
          category: newShopCat,
          item: newShopItem.trim(),
          quantity: newShopQty.trim() || "1 unid.",
        },
      ],
    }));
    setNewShopItem("");
    setNewShopQty("");
  };

  const handlePublish = async () => {
    if (!isReady) return;
    const missing = findMissingField(mealPlan);
    if (missing) {
      onFlashError(`Para publicar, preencha ${missing}.`);
      return;
    }

    const allergyAlerts = planAlerts.filter((a) => a.kind === "allergy").length;
    if (allergyAlerts > 0 && !confirmAllergy) {
      setConfirmAllergy(true);
      return;
    }
    setConfirmAllergy(false);
    setPublishError("");
    setPublishing(true);
    const normalizedMeals = mealPlan.meals.map((m) => ({
      ...m,
      kcal: calcMealKcal(m),
      items: m.items.map((it) => ({
        ...it,
        quantity: it.quantity?.trim() || formatStructuredQuantity(it),
      })),
    }));
    const published: MealPlanRecord = {
      ...mealPlan,
      orderId: selectedOrderId,
      title: mealPlan.title.trim() || "Plano Alimentar Individualizado",
      meals: normalizedMeals,
      version: mealPlan.version + 1,
      updatedAt: new Date().toISOString(),
    };

    if (supabaseReady) {
      const res = await fetch("/api/admin/meal-plan", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrderId,
          title: published.title,
          subtitle: published.subtitle,
          dailyKcalTarget: published.dailyKcalTarget,
          proteinTargetG: published.proteinTargetG,
          carbsTargetG: published.carbsTargetG,
          fatTargetG: published.fatTargetG,
          waterTargetLiters: published.waterTargetLiters,
          generalNotes: published.generalNotes,
          meals: normalizedMeals,
          shoppingList: published.shoppingList,
        }),
      }).catch(() => null);
      const data = (await res?.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        mealPlan?: { id: string; version: number };
      } | null;
      if (!res?.ok || !data?.ok || !data.mealPlan) {
        setPublishing(false);
        setPublishError(
          `A dieta NÃO foi publicada. ${data?.error ?? "Sem resposta do servidor."} O que você montou continua nesta tela: tente de novo.`
        );
        return;
      }
      published.id = data.mealPlan.id;
      published.version = data.mealPlan.version;
    } else {
      saveDemoMealPlan(published);
    }

    setPublishing(false);
    // Se ela trocou de paciente durante o envio, a tela já é de outra dieta.
    if (!supabaseReady || requestedOrderRef.current === published.orderId) {
      setMealPlan(published);
    }
    onFlashSuccess(
      `Dieta v${published.version} publicada para ${selectedPatient?.fullName ?? "o paciente"}! Atualizada em tempo real.`
    );
  };

  const handleReplyComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isReady || replyText.trim().length < 2) return;
    const targetMeal = replyMealId === "all" ? null : replyMealId;

    if (supabaseReady) {
      setSendingReply(true);
      const res = await fetch("/api/admin/meal-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mealPlanId: mealPlan.id.startsWith("new-") ? undefined : mealPlan.id,
          orderId: selectedOrderId,
          mealId: targetMeal,
          message: replyText.trim(),
        }),
      }).catch(() => null);
      const data = await res?.json().catch(() => null);
      setSendingReply(false);
      if (!res?.ok || !data?.ok) {
        onFlashError(
          `A mensagem não foi enviada. ${data?.error ?? "Confira a conexão e tente de novo."}`
        );
        return;
      }
    }

    const updated: MealPlanCommentRecord[] = [
      ...comments.map((c) =>
        c.authorRole === "patient" ? { ...c, resolved: true } : c
      ),
      {
        id: `c-admin-${Date.now()}`,
        mealId: targetMeal,
        authorRole: "admin",
        authorName: "Dra. Letícia Cabeça",
        tag: "nutritionist_reply",
        message: replyText.trim(),
        resolved: false,
        createdAt: new Date().toISOString(),
      },
    ];
    setComments(updated);
    if (!supabaseReady) saveDemoComments(updated, selectedOrderId);
    setReplyText("");
    onFlashSuccess(
      `Mensagem enviada em tempo real para ${selectedPatient?.fullName ?? "o paciente"}!`
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. SELETOR DE PACIENTE + AÇÕES PRINCIPAIS */}
      <div className="rounded-[26px] border border-wine-900/15 bg-gradient-to-br from-white via-cream-50 to-cream-100/70 p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-[260px] flex-1">
            <p className="inline-flex items-center gap-1.5 font-sans text-[10px] font-bold tracking-[0.16em] text-wine-700 uppercase">
              <User className="h-3.5 w-3.5" />
              Prescrição Individualizada em Tempo Real
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <select
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                className="min-w-[260px] rounded-2xl border border-wine-900/20 bg-white px-4 py-2.5 text-sm font-semibold text-wine-900 shadow-xs focus:border-wine-900 focus:outline-none"
              >
                {patients.map((p) => (
                  <option key={p.orderId} value={p.orderId}>
                    {p.fullName} · {p.planName} ({p.email})
                  </option>
                ))}
              </select>
              {selectedPatient && (
                <span className="rounded-full bg-emerald-100 px-3 py-1 font-sans text-[10px] font-bold text-emerald-900 uppercase">
                  Plano {selectedPatient.planName} · {!isReady ? "..." : mealPlan.version > 0 ? `v${mealPlan.version}` : "dieta nova"}
                </span>
              )}
              {!isReady && !loadFailed && selectedPatient && (
                <span className="inline-flex items-center gap-1 text-xs text-ink-500">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Carregando dieta...
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!isReady}
              onClick={() =>
                downloadMealPlanPdf({
                  patientName: selectedPatient?.fullName ?? "Paciente",
                  planName: selectedPatient?.planName ?? "Plano",
                  mealPlan,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/20 bg-white px-4 py-2 font-sans text-[10px] font-semibold tracking-[0.1em] text-wine-900 uppercase hover:bg-cream-200 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              PDF Dieta
            </button>
            <button
              type="button"
              disabled={!isReady}
              onClick={() =>
                downloadShoppingListPdf({
                  patientName: selectedPatient?.fullName ?? "Paciente",
                  mealPlan,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-wine-900/20 bg-white px-4 py-2 font-sans text-[10px] font-semibold tracking-[0.1em] text-wine-900 uppercase hover:bg-cream-200 disabled:opacity-50"
            >
              <Printer className="h-3.5 w-3.5" />
              PDF Compras
            </button>
            <button
              type="button"
              disabled={publishing || !isReady}
              onClick={handlePublish}
              className="inline-flex items-center gap-1.5 rounded-full bg-wine-900 px-5 py-2 font-sans text-[10px] font-bold tracking-[0.12em] text-cream-50 uppercase shadow-soft hover:bg-wine-800 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {publishing
                ? "Publicando..."
                : confirmAllergy
                  ? "Publicar mesmo assim"
                  : "Publicar Dieta ao Paciente"}
            </button>
          </div>
        </div>

        {supabaseReady && !selectedPatient && (
          <p className="mt-5 text-xs text-ink-600">
            Nenhuma paciente cadastrada ainda. Assim que houver um pedido, a dieta é montada aqui.
          </p>
        )}
        {loadFailed && (
          <div role="alert" className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
            <p>
              Não foi possível carregar a dieta desta paciente. A edição fica bloqueada para não apagar o que já existe.
            </p>
            <button
              type="button"
              onClick={() => void loadPatientPlanAndComments(selectedOrderId)}
              className="mt-2 font-bold underline"
            >
              Tentar de novo
            </button>
          </div>
        )}
        {(publishError || confirmAllergy) && (
          <p
            role="alert"
            className="mt-4 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-900"
          >
            {publishError ||
              "Há alimentos que podem conflitar com a alergia ou intolerância do paciente. Confira os avisos abaixo. Se estiver tudo certo, clique em “Publicar mesmo assim”."}
          </p>
        )}

        <RestrictionsBanner
          loading={!isReady && !loadFailed && Boolean(selectedPatient)}
          unavailable={loadFailed}
          restrictions={restrictions}
          alerts={planAlerts}
        />

        {/* BARRA DE METAS VS SOMA AO VIVO DOS ALIMENTOS */}
        <div className={cn("mt-5 gap-3 sm:grid-cols-2 lg:grid-cols-6", isReady ? "grid" : "hidden")}>
          <div className="rounded-2xl border border-cream-300 bg-white p-3">
            <label className="text-[10px] font-bold text-ink-500 uppercase">
              Meta Calórica (kcal)
            </label>
            <input
              type="number"
              value={mealPlan.dailyKcalTarget}
              onChange={(e) =>
                setMealPlan((p) => ({
                  ...p,
                  dailyKcalTarget: Number(e.target.value) || 0,
                }))
              }
              className="mt-1 w-full rounded-xl border border-cream-200 bg-cream-50/40 px-2.5 py-1.5 text-sm font-bold text-wine-900"
            />
            <p className="mt-1 text-[10px] text-ink-500">
              Soma atual:{" "}
              <strong
                className={
                  Math.abs(liveTotals.kcal - mealPlan.dailyKcalTarget) <= 120
                    ? "text-emerald-700"
                    : "text-amber-700"
                }
              >
                {liveTotals.kcal} kcal
              </strong>
            </p>
          </div>

          <div className="rounded-2xl border border-cream-300 bg-white p-3">
            <label className="text-[10px] font-bold text-ink-500 uppercase">
              Proteínas (g/dia)
            </label>
            <input
              type="number"
              value={mealPlan.proteinTargetG}
              onChange={(e) =>
                setMealPlan((p) => ({
                  ...p,
                  proteinTargetG: Number(e.target.value) || 0,
                }))
              }
              className="mt-1 w-full rounded-xl border border-cream-200 bg-cream-50/40 px-2.5 py-1.5 text-sm font-bold text-wine-900"
            />
            <p className="mt-1 text-[10px] text-ink-500">
              Soma: <strong className="text-wine-900">{liveTotals.protein} g</strong>
            </p>
          </div>

          <div className="rounded-2xl border border-cream-300 bg-white p-3">
            <label className="text-[10px] font-bold text-ink-500 uppercase">
              Carboidratos (g/dia)
            </label>
            <input
              type="number"
              value={mealPlan.carbsTargetG}
              onChange={(e) =>
                setMealPlan((p) => ({
                  ...p,
                  carbsTargetG: Number(e.target.value) || 0,
                }))
              }
              className="mt-1 w-full rounded-xl border border-cream-200 bg-cream-50/40 px-2.5 py-1.5 text-sm font-bold text-wine-900"
            />
            <p className="mt-1 text-[10px] text-ink-500">
              Soma: <strong className="text-wine-900">{liveTotals.carbs} g</strong>
            </p>
          </div>

          <div className="rounded-2xl border border-cream-300 bg-white p-3">
            <label className="text-[10px] font-bold text-ink-500 uppercase">
              Gorduras (g/dia)
            </label>
            <input
              type="number"
              value={mealPlan.fatTargetG}
              onChange={(e) =>
                setMealPlan((p) => ({
                  ...p,
                  fatTargetG: Number(e.target.value) || 0,
                }))
              }
              className="mt-1 w-full rounded-xl border border-cream-200 bg-cream-50/40 px-2.5 py-1.5 text-sm font-bold text-wine-900"
            />
            <p className="mt-1 text-[10px] text-ink-500">
              Soma: <strong className="text-wine-900">{liveTotals.fat} g</strong>
            </p>
          </div>

          <div className="rounded-2xl border border-cream-300 bg-white p-3">
            <label className="text-[10px] font-bold text-ink-500 uppercase">
              Água (L/dia)
            </label>
            <input
              type="number"
              step="0.1"
              value={mealPlan.waterTargetLiters}
              onChange={(e) =>
                setMealPlan((p) => ({
                  ...p,
                  waterTargetLiters: Number(e.target.value) || 0,
                }))
              }
              className="mt-1 w-full rounded-xl border border-cream-200 bg-cream-50/40 px-2.5 py-1.5 text-sm font-bold text-wine-900"
            />
            <p className="mt-1 text-[10px] text-ink-500">
              {mealPlan.meals.length} ref. · {liveTotals.totalFoods} itens
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-wine-900/15 bg-wine-900/5 p-3">
            <p className="text-[10px] font-bold text-wine-900 uppercase">
              Cálculo Automático
            </p>
            <button
              type="button"
              onClick={handleSyncTargetsFromFoods}
              className="mt-2 inline-flex items-center justify-center gap-1 rounded-xl bg-wine-900 px-3 py-2 text-[10px] font-bold text-cream-50 uppercase hover:bg-wine-800"
            >
              <Sparkles className="h-3 w-3" />
              Sincronizar Metas
            </button>
          </div>
        </div>
      </div>

      {/* 2. CORPO PRINCIPAL: CONSTRUTOR DE CAIXAS (8 cols) + CHAT TEMPO REAL (4 cols) */}
      <div className={cn("gap-6 lg:grid-cols-12", isReady ? "grid" : "hidden")}>
        <div className="space-y-5 lg:col-span-8">
          {/* CONTROLE DE QUANTIDADE DE REFEIÇÕES */}
          <div className="rounded-[24px] bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-2xl font-medium text-wine-900">
                  <Utensils className="h-5 w-5 text-wine-700" />
                  Refeições & Alimentos (em Caixas)
                </h2>
                <p className="text-xs text-ink-500">
                  Escolha quantas refeições o paciente faz no dia ou adicione/remova caixas livremente.
                </p>
                <p className="mt-1 text-[11px] text-ink-500">
                  Busque o alimento para calcular calorias e macros. Fonte: {FOOD_SOURCE_LABEL}.
                </p>
                {foodTable.error && (
                  <p role="alert" className="mt-1 text-[11px] font-semibold text-red-800">
                    {foodTable.error}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[10px] font-bold text-ink-500 uppercase">
                  Qtd. Refeições:
                </span>
                {[2, 3, 4, 5, 6, 7].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleSetMealCount(n)}
                    className={cn(
                      "h-8 w-8 rounded-full font-sans text-xs font-bold transition",
                      mealPlan.meals.length === n
                        ? "bg-wine-900 text-cream-50 shadow-xs"
                        : "border border-cream-300 bg-cream-50 text-wine-900 hover:bg-cream-200"
                    )}
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleAddMeal}
                  className="ml-1 inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3.5 py-2 font-sans text-[10px] font-bold text-white uppercase hover:bg-emerald-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Nova Refeição
                </button>
              </div>
            </div>

            {/* TÍTULO & SUBTÍTULO DO PLANO */}
            <div className="mt-4 grid gap-3 border-t border-cream-200 pt-4 sm:grid-cols-2">
              <div>
                <label className="text-[10px] font-bold text-ink-500 uppercase">
                  Título do Plano Alimentar
                </label>
                <input
                  type="text"
                  value={mealPlan.title}
                  onChange={(e) =>
                    setMealPlan((p) => ({ ...p, title: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50/40 px-3 py-2 text-xs font-semibold text-wine-900"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-ink-500 uppercase">
                  Foco / Estratégia Clínica
                </label>
                <input
                  type="text"
                  value={mealPlan.subtitle}
                  onChange={(e) =>
                    setMealPlan((p) => ({ ...p, subtitle: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50/40 px-3 py-2 text-xs text-ink-900"
                />
              </div>
            </div>
          </div>

          {/* CAIXAS INDIVIDUAIS DE REFEIÇÃO */}
          {mealPlan.meals.map((meal, mealIdx) => {
            const mealKcal = calcMealKcal(meal);
            // Alimento sem calorias preenchidas fica fora da soma: melhor dizer.
            const uncounted = meal.items.filter(
              (it) => it.food.trim() && !it.kcal && !it.per100 && it.unit !== "à vontade"
            ).length;
            return (
              <div
                key={meal.id}
                className="overflow-hidden rounded-[24px] border border-cream-300 bg-white shadow-card"
              >
                {/* CABEÇALHO DA CAIXA DE REFEIÇÃO */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-wine-900 px-5 py-3.5 text-cream-50">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cream-50/15 font-sans text-[11px] font-bold">
                      {mealIdx + 1}
                    </span>
                    <input
                      type="time"
                      value={meal.time}
                      onChange={(e) =>
                        handleUpdateMealField(meal.id, "time", e.target.value)
                      }
                      className="rounded-lg border border-cream-100/20 bg-white/10 px-2 py-1 text-xs font-semibold text-cream-50 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={meal.name}
                      onChange={(e) =>
                        handleUpdateMealField(meal.id, "name", e.target.value)
                      }
                      placeholder="Nome da refeição"
                      className="min-w-[180px] rounded-lg border border-cream-100/20 bg-white/10 px-2.5 py-1 text-sm font-semibold text-cream-50 placeholder:text-cream-100/50 focus:outline-none"
                    />
                    <span className="inline-flex items-center gap-1 rounded-full bg-cream-50/15 px-2.5 py-1 font-sans text-[10px] font-bold">
                      <Flame className="h-3 w-3 text-amber-300" />
                      {mealKcal} kcal · {meal.items.length} alimento(s)
                      {uncounted > 0 && ` · ${uncounted} sem calorias`}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Mover para cima"
                      onClick={() => handleMoveMeal(mealIdx, -1)}
                      disabled={mealIdx === 0}
                      className="rounded-lg p-1.5 hover:bg-white/15 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Mover para baixo"
                      onClick={() => handleMoveMeal(mealIdx, 1)}
                      disabled={mealIdx === mealPlan.meals.length - 1}
                      className="rounded-lg p-1.5 hover:bg-white/15 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Duplicar refeição"
                      onClick={() => handleDuplicateMeal(meal.id)}
                      className="rounded-lg p-1.5 hover:bg-white/15"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Excluir refeição"
                      onClick={() => handleRemoveMeal(meal.id)}
                      className="rounded-lg p-1.5 text-red-200 hover:bg-red-500/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* ALIMENTOS DENTRO DA REFEIÇÃO */}
                <div className="space-y-3 p-4 sm:p-5">
                  {meal.items.map((item, itemIdx) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-cream-300/90 bg-cream-50/60 p-3.5 transition hover:border-wine-900/30"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-sans text-[10px] font-bold tracking-[0.12em] text-wine-700 uppercase">
                          Alimento #{itemIdx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveFoodItem(meal.id, item.id)}
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          Remover
                        </button>
                      </div>

                      {/* LINHA 1: ALIMENTO + QTD + UNIDADE + PESO */}
                      <div className="mt-2 grid gap-2 sm:grid-cols-12">
                        <div className="sm:col-span-5">
                          <label className="text-[10px] font-semibold text-ink-500">
                            Alimento *
                          </label>
                          <FoodSearchInput
                            value={item.food}
                            foods={foodTable.foods}
                            label={`Alimento ${itemIdx + 1} de ${meal.name}`}
                            onChange={(food) =>
                              handleUpdateFoodItem(meal.id, item.id, { food })
                            }
                            onSelect={(food) => handleSelectFood(meal.id, item, food)}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="text-[10px] font-semibold text-ink-500">
                            Qtd.
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            aria-label={`Quantidade do alimento ${itemIdx + 1} de ${meal.name}`}
                            value={item.qty ?? ""}
                            onChange={(e) =>
                              handleUpdateFoodItem(meal.id, item.id, {
                                qty: Number(e.target.value) || 0,
                              })
                            }
                            placeholder="2"
                            className="mt-0.5 w-full rounded-xl border border-cream-300 bg-white px-2.5 py-2 text-xs font-semibold text-ink-900"
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="text-[10px] font-semibold text-ink-500">
                            Unidade
                          </label>
                          <select
                            aria-label={`Unidade do alimento ${itemIdx + 1} de ${meal.name}`}
                            value={item.unit ?? "porção"}
                            onChange={(e) =>
                              handleUpdateFoodItem(meal.id, item.id, {
                                unit: e.target.value,
                              })
                            }
                            className="mt-0.5 w-full rounded-xl border border-cream-300 bg-white px-2.5 py-2 text-xs text-ink-900"
                          >
                            {unitOptions(item, foodTable.byRef.get(item.foodRef ?? "")).map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="text-[10px] font-semibold text-ink-500">
                            Peso (g/mL)
                          </label>
                          <input
                            type="number"
                            min={0}
                            aria-label={`Peso do alimento ${itemIdx + 1} de ${meal.name}`}
                            value={item.weightGrams ?? ""}
                            onChange={(e) =>
                              handleUpdateFoodItem(meal.id, item.id, {
                                weightGrams: Number(e.target.value) || 0,
                              })
                            }
                            placeholder="120"
                            className="mt-0.5 w-full rounded-xl border border-cream-300 bg-white px-2.5 py-2 text-xs text-ink-900"
                          />
                        </div>
                      </div>

                      {/* LINHA 2: CALORIAS + MACROS + EXIBIÇÃO TEXTUAL */}
                      <div className="mt-2 grid gap-2 sm:grid-cols-12">
                        <div className="sm:col-span-2">
                          <label className="text-[10px] font-semibold text-amber-800">
                            Kcal
                          </label>
                          <input
                            type="number"
                            min={0}
                            aria-label={`Kcal do alimento ${itemIdx + 1} de ${meal.name}`}
                            value={item.kcal ?? ""}
                            onChange={(e) =>
                              handleUpdateFoodItem(meal.id, item.id, {
                                kcal: Number(e.target.value) || 0,
                              })
                            }
                            placeholder="180"
                            className="mt-0.5 w-full rounded-xl border border-amber-200 bg-amber-50/40 px-2.5 py-1.5 text-xs font-bold text-wine-900"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[10px] font-semibold text-ink-500">
                            Prot (g)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="0.1"
                            aria-label={`Proteína do alimento ${itemIdx + 1} de ${meal.name}`}
                            value={item.proteinG ?? ""}
                            onChange={(e) =>
                              handleUpdateFoodItem(meal.id, item.id, {
                                proteinG: Number(e.target.value) || 0,
                              })
                            }
                            placeholder="24"
                            className="mt-0.5 w-full rounded-xl border border-cream-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[10px] font-semibold text-ink-500">
                            Carb (g)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="0.1"
                            aria-label={`Carboidrato do alimento ${itemIdx + 1} de ${meal.name}`}
                            value={item.carbsG ?? ""}
                            onChange={(e) =>
                              handleUpdateFoodItem(meal.id, item.id, {
                                carbsG: Number(e.target.value) || 0,
                              })
                            }
                            placeholder="15"
                            className="mt-0.5 w-full rounded-xl border border-cream-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[10px] font-semibold text-ink-500">
                            Gord (g)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="0.1"
                            aria-label={`Gordura do alimento ${itemIdx + 1} de ${meal.name}`}
                            value={item.fatG ?? ""}
                            onChange={(e) =>
                              handleUpdateFoodItem(meal.id, item.id, {
                                fatG: Number(e.target.value) || 0,
                              })
                            }
                            placeholder="5"
                            className="mt-0.5 w-full rounded-xl border border-cream-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <label className="text-[10px] font-semibold text-ink-500">
                            Texto exibido na dieta
                          </label>
                          <input
                            type="text"
                            aria-label={`Texto exibido do alimento ${itemIdx + 1} de ${meal.name}`}
                            value={item.quantity}
                            onChange={(e) =>
                              handleUpdateFoodItem(meal.id, item.id, {
                                quantity: e.target.value,
                              })
                            }
                            placeholder="Ex.: 2 unid (100 g)"
                            className="mt-0.5 w-full rounded-xl border border-cream-300 bg-white px-2.5 py-1.5 text-xs text-wine-900"
                          />
                        </div>
                      </div>

                      <ItemStatus
                        item={item}
                        alerts={planAlerts.filter((a) => a.itemId === item.id)}
                      />

                      {/* LINHA 3: SUBSTITUIÇÕES */}
                      <div className="mt-2">
                        <input
                          type="text"
                          aria-label={`Substituições do alimento ${itemIdx + 1} de ${meal.name}`}
                            value={item.substitutions}
                          onChange={(e) =>
                            handleUpdateFoodItem(meal.id, item.id, {
                              substitutions: e.target.value,
                            })
                          }
                          placeholder="Substituições equivalentes (ex.: 130 g de tilápia ou 150 g de tofu firme)"
                          className="w-full rounded-xl border border-cream-200 bg-white px-3 py-1.5 text-[11px] text-ink-700"
                        />
                        <SwapPicker
                          item={item}
                          source={foodTable.byRef.get(item.foodRef ?? "")}
                          foods={foodTable.foods}
                          restrictions={restrictions}
                          onChange={(substitutions) =>
                            handleUpdateFoodItem(meal.id, item.id, { substitutions })
                          }
                        />
                      </div>
                    </div>
                  ))}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleAddFoodItem(meal.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-wine-900/40 bg-cream-50 px-4 py-2 font-sans text-[10px] font-bold text-wine-900 uppercase hover:bg-cream-200"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Adicionar Alimento nesta Refeição
                    </button>

                    <input
                      type="text"
                      value={meal.notes ?? ""}
                      onChange={(e) =>
                        handleUpdateMealField(meal.id, "notes", e.target.value)
                      }
                      placeholder="Nota opcional desta refeição (ex.: temperos livres, modo de preparo)"
                      className="min-w-[240px] flex-1 rounded-xl border border-cream-200 bg-cream-50/40 px-3 py-1.5 text-[11px] text-ink-700"
                    />
                  </div>

                  <MealIngredientsEditor
                    mealName={meal.name}
                    ingredients={meal.ingredients ?? []}
                    mealItems={meal.items}
                    onChange={(next) =>
                      setMealPlan((prev) => ({
                        ...prev,
                        meals: prev.meals.map((m) =>
                          m.id === meal.id ? { ...m, ingredients: next } : m
                        ),
                      }))
                    }
                  />
                </div>
              </div>
            );
          })}

          <CustomFoodsPanel table={foodTable} />

          {/* ORIENTAÇÕES GERAIS + LISTA DE COMPRAS */}
          <div className="rounded-[24px] bg-white p-5 shadow-card">
            <label className="text-xs font-bold text-wine-900">
              Orientações Gerais da Dra. Letícia (aparecem na dieta e no PDF)
            </label>
            <textarea
              rows={3}
              value={mealPlan.generalNotes}
              onChange={(e) =>
                setMealPlan((p) => ({ ...p, generalNotes: e.target.value }))
              }
              className="mt-1.5 w-full rounded-2xl border border-cream-300 bg-cream-50/40 p-3 text-xs text-ink-900"
            />

            <div className="mt-5 border-t border-cream-200 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-display text-xl font-medium text-wine-900">
                  <ShoppingCart className="h-4 w-4 text-wine-700" />
                  Lista de Compras ({mealPlan.shoppingList.length} itens)
                </h3>
                <label className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-ink-700">
                  Comprar para
                  <select
                    value={shopDays}
                    onChange={(e) => setShopDays(Number(e.target.value))}
                    className="rounded-xl border border-cream-300 bg-white px-2 py-1.5 text-xs"
                  >
                    {[1, 3, 7, 15, 30].map((d) => (
                      <option key={d} value={d}>
                        {d === 1 ? "1 dia" : `${d} dias`}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={handleAutoBuildShoppingList}
                  className="inline-flex items-center gap-1 rounded-full bg-cream-200 px-3 py-1.5 font-sans text-[10px] font-bold text-wine-900 uppercase hover:bg-cream-300"
                >
                  <Sparkles className="h-3 w-3" />
                  Somar Alimentos das Refeições
                </button>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-12">
                <select
                  value={newShopCat}
                  onChange={(e) => setNewShopCat(e.target.value)}
                  className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs sm:col-span-3"
                >
                  <option>Proteínas</option>
                  <option>Hortifruti</option>
                  <option>Mercearia & Grãos</option>
                  <option>Laticínios & Bebidas</option>
                  <option>Temperos & Extras</option>
                </select>
                <input
                  type="text"
                  value={newShopItem}
                  onChange={(e) => setNewShopItem(e.target.value)}
                  placeholder="Item de supermercado"
                  className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs sm:col-span-5"
                />
                <input
                  type="text"
                  value={newShopQty}
                  onChange={(e) => setNewShopQty(e.target.value)}
                  placeholder="Qtd. semanal"
                  className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs sm:col-span-2"
                />
                <button
                  type="button"
                  onClick={handleAddShoppingItem}
                  className="rounded-xl bg-wine-900 px-3 py-2 text-xs font-bold text-cream-50 hover:bg-wine-800 sm:col-span-2"
                >
                  + Item
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {mealPlan.shoppingList.map((s) => (
                  <span
                    key={s.id}
                    className="inline-flex items-center gap-2 rounded-full border border-cream-300 bg-cream-50 px-3 py-1 text-xs text-ink-900"
                  >
                    <span className="text-[10px] font-bold text-wine-700 uppercase">
                      {s.category}:
                    </span>
                    {s.item} ({s.quantity})
                    <button
                      type="button"
                      onClick={() =>
                        setMealPlan((p) => ({
                          ...p,
                          shoppingList: p.shoppingList.filter(
                            (x) => x.id !== s.id
                          ),
                        }))
                      }
                      className="text-red-600 hover:text-red-800"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* COLUNA DIREITA (4 cols): CHAT EM TEMPO REAL COM O PACIENTE SELECIONADO */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 rounded-[24px] bg-white p-5 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-2xl font-medium text-wine-900">
                <MessageSquare className="h-5 w-5 text-wine-700" />
                Chat da Dieta
              </h3>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-sans text-[9px] font-bold uppercase",
                  liveBadge
                    ? "bg-emerald-600 text-white"
                    : "bg-emerald-50 text-emerald-800"
                )}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                Tempo real
              </span>
            </div>
            <p className="mt-1 text-[11px] text-ink-500">
              Conversa direta com{" "}
              <strong className="text-wine-900">
                {selectedPatient?.fullName ?? "Paciente"}
              </strong>{" "}
              sobre trocas de ingredientes, quantidades e dúvidas.
            </p>

            {selectedPatient?.whatsapp && (
              <a
                href={`https://wa.me/${selectedPatient.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
                  `Olá ${selectedPatient.fullName}! Acabei de atualizar o seu plano alimentar na plataforma.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-emerald-700/25 bg-emerald-50 px-3 py-2 font-sans text-[10px] font-bold text-emerald-900 uppercase hover:bg-emerald-100"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Avisar no WhatsApp do Paciente
              </a>
            )}

            <div className="mt-4 max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
              {comments.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-cream-300 bg-cream-50/60 p-5 text-center text-xs text-ink-500">
                  Nenhuma mensagem ainda neste plano. Quando o paciente comentar ou você enviar um recado, aparece aqui ao vivo!
                </div>
              ) : (
                comments.map((c) => {
                  const isNutri = c.authorRole === "admin";
                  const refMeal = c.mealId
                    ? mealPlan.meals.find((m) => m.id === c.mealId)?.name
                    : null;
                  return (
                    <div
                      key={c.id}
                      className={cn(
                        "rounded-2xl p-3 text-xs",
                        isNutri
                          ? "ml-4 bg-wine-900 text-cream-50"
                          : "mr-4 border border-cream-300 bg-cream-50 text-ink-900"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] opacity-80">
                        <span className="font-bold">{c.authorName}</span>
                        <span>
                          {new Date(c.createdAt).toLocaleTimeString("pt-BR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      {refMeal && (
                        <p className="mt-1 text-[10px] font-semibold underline opacity-85">
                          Ref.: {refMeal}
                        </p>
                      )}
                      <p className="mt-1 leading-relaxed">{c.message}</p>
                      {!isNutri && c.resolved && (
                        <p className="mt-1 inline-flex items-center gap-1 text-[9px] font-bold text-emerald-700 uppercase">
                          <CheckCircle2 className="h-3 w-3" />
                          Respondido
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleReplyComment} className="mt-4 space-y-2">
              <select
                value={replyMealId}
                onChange={(e) => setReplyMealId(e.target.value)}
                className="w-full rounded-xl border border-cream-300 bg-cream-50/40 px-3 py-1.5 text-[11px] text-ink-700"
              >
                <option value="all">Assunto geral da dieta</option>
                {mealPlan.meals.map((m) => (
                  <option key={m.id} value={m.id}>
                    Sobre: {m.time} · {m.name}
                  </option>
                ))}
              </select>
              <textarea
                rows={2}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Responder paciente ou sugerir substituição..."
                className="w-full rounded-2xl border border-cream-300 bg-cream-50/40 p-3 text-xs focus:border-wine-900 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={sendingReply}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-wine-900 py-2.5 font-sans text-[10px] font-bold tracking-[0.12em] text-cream-50 uppercase hover:bg-wine-800 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                Enviar resposta ao vivo
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
