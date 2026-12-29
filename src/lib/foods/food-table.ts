import type { MealBlockRecord, MealItemRecord, ShoppingItemRecord } from "@/lib/diet-pdf";

/** Nutrientes por 100 g. */
export interface Per100 {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export type SwapGroup =
  | "cereais"
  | "paes"
  | "leguminosas"
  | "proteinas"
  | "laticinios"
  | "frutas"
  | "vegetais"
  | "gorduras";

export type SwapBasis = keyof Per100;

export interface FoodRecord {
  /** "taco:3" ou "own:<id>" */
  ref: string;
  name: string;
  category: string;
  group: SwapGroup | null;
  per100: Per100;
  /** Medida caseira e quantos gramas ela tem */
  measures: Array<[string, number]>;
}

export interface CustomFoodInput {
  name: string;
  group: SwapGroup | null;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  unitLabel: string | null;
  unitGrams: number | null;
}

export interface CustomFoodRecord extends CustomFoodInput {
  id: string;
}

export const FOOD_SOURCE_LABEL = "TACO 4ª ed. (NEPA/UNICAMP, 2011); medidas caseiras: IBGE, POF 2008-2009";

export const SWAP_GROUP_LABELS: Record<SwapGroup, string> = {
  cereais: "Arroz, massas e tubérculos",
  paes: "Pães e cereais matinais",
  leguminosas: "Feijões e leguminosas",
  proteinas: "Carnes, peixes e ovos",
  laticinios: "Leite e derivados",
  frutas: "Frutas",
  vegetais: "Verduras e legumes",
  gorduras: "Óleos, castanhas e sementes",
};

/** O que cada grupo iguala na troca, quando a nutricionista não escolhe outro. */
const GROUP_BASIS: Record<SwapGroup, SwapBasis> = {
  cereais: "carbsG",
  paes: "carbsG",
  leguminosas: "carbsG",
  proteinas: "proteinG",
  laticinios: "proteinG",
  frutas: "carbsG",
  vegetais: "kcal",
  gorduras: "fatG",
};

/**
 * Alimentos comuns e prontos para comer que podem ser sugeridos como troca (ids da TACO).
 * A TACO inteira tem itens crus e raros que não fariam sentido para o paciente.
 */
const GROUP_FOODS: Record<SwapGroup, number[]> = {
  cereais: [1, 3, 37, 62, 86, 88, 91, 102, 129, 136, 533],
  paes: [7, 13, 25, 48, 51, 52, 53, 63],
  leguminosas: [560, 561, 563, 565, 567, 569, 571, 573, 577],
  proteinas: [
    274, 276, 277, 284, 301, 313, 317, 318, 326, 346, 358, 368, 370, 374, 377, 403, 408, 410, 425,
    432, 486, 488, 584,
  ],
  laticinios: [448, 449, 451, 454, 461, 463, 464, 467, 469],
  frutas: [
    164, 172, 178, 179, 182, 189, 197, 200, 207, 208, 214, 221, 222, 225, 226, 228, 229, 231, 235,
    236, 237, 239, 242, 243, 244, 251, 256, 257,
  ],
  vegetais: [
    64, 68, 70, 72, 74, 75, 77, 78, 79, 84, 95, 97, 100, 109, 110, 112, 115, 118, 142, 143, 145,
    149, 152, 157,
  ],
  gorduras: [163, 260, 261, 268, 272, 587, 588, 589, 593, 594, 597],
};

const CATEGORY_GROUP: Record<string, SwapGroup> = {
  "Cereais e derivados": "cereais",
  "Verduras, hortaliças e derivados": "vegetais",
  "Frutas e derivados": "frutas",
  "Gorduras e óleos": "gorduras",
  "Pescados e frutos do mar": "proteinas",
  "Carnes e derivados": "proteinas",
  "Leite e derivados": "laticinios",
  "Ovos e derivados": "proteinas",
  "Leguminosas e derivados": "leguminosas",
  "Nozes e sementes": "gorduras",
};

const SUGGESTED = new Map<string, SwapGroup>();
for (const [group, ids] of Object.entries(GROUP_FOODS) as Array<[SwapGroup, number[]]>) {
  for (const id of ids) SUGGESTED.set(`taco:${id}`, group);
}

type TacoRow = [number, string, number, number, number, number, number, Array<[string, number]>?];

let tacoCache: FoodRecord[] | null = null;

/** A tabela só é baixada quando o editor de dieta abre. */
export async function loadTacoFoods(): Promise<FoodRecord[]> {
  if (tacoCache) return tacoCache;
  const { default: data } = await import("./taco.json", { with: { type: "json" } });
  tacoCache = (data.foods as unknown as TacoRow[]).map((row) => {
    const [id, name, cat, kcal, proteinG, carbsG, fatG, measures] = row;
    const ref = `taco:${id}`;
    const category = data.categories[cat];
    return {
      ref,
      name: name.replace(/,\s*/g, " "),
      category,
      group: SUGGESTED.get(ref) ?? CATEGORY_GROUP[category] ?? null,
      per100: { kcal, proteinG, carbsG, fatG },
      measures: measures ?? [],
    };
  });
  return tacoCache;
}

export function customToFood(c: CustomFoodRecord): FoodRecord {
  return {
    ref: `own:${c.id}`,
    name: c.name,
    category: "Meus alimentos",
    group: c.group,
    per100: { kcal: c.kcal, proteinG: c.proteinG, carbsG: c.carbsG, fatG: c.fatG },
    measures: c.unitLabel && c.unitGrams ? [[c.unitLabel, c.unitGrams]] : [],
  };
}

export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, " ")
    .trim();
}

const SEARCH_ALIASES: Record<string, string> = {
  aipim: "mandioca",
  macaxeira: "mandioca",
  mussarela: "mozarela",
  mucarela: "mozarela",
  muzarela: "mozarela",
  bergamota: "tangerina",
  mandioquinha: "baroa",
  amendoas: "amendoa",
};

function searchText(food: FoodRecord): string {
  const base = normalizeText(food.name);
  return food.ref === "taco:3" || food.ref === "taco:5" ? `${base} branco` : base;
}

export function searchFoods(foods: FoodRecord[], query: string, limit = 8): FoodRecord[] {
  const tokens = normalizeText(query)
    .split(" ")
    .filter((t) => t && !["de", "da", "do", "com", "e"].includes(t))
    .map((t) => SEARCH_ALIASES[t] ?? t);
  if (tokens.length === 0 || tokens.join("").length < 2) return [];
  return foods
    .map((food) => {
      const words = searchText(food).split(" ");
      if (!tokens.every((t) => words.some((w) => w.startsWith(t)))) return null;
      let score = 0;
      if (food.ref.startsWith("own:")) score += 4;
      if (words[0].startsWith(tokens[0])) score += 3;
      if (tokens.every((t) => words.includes(t))) score += 2;
      if (SUGGESTED.has(food.ref)) score += 2;
      if (food.measures.length > 0) score += 1;
      return { food, score };
    })
    .filter((r): r is { food: FoodRecord; score: number } => r !== null)
    .sort((a, b) => b.score - a.score || a.food.name.length - b.food.name.length)
    .slice(0, limit)
    .map((r) => r.food);
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function nutrientsFor(per100: Per100, grams: number): Per100 {
  const f = Math.max(0, grams) / 100;
  return {
    kcal: Math.round(per100.kcal * f),
    proteinG: round1(per100.proteinG * f),
    carbsG: round1(per100.carbsG * f),
    fatG: round1(per100.fatG * f),
  };
}

const PREFERRED_MEASURES = ["unid", "col. sopa", "fatia", "concha", "filé", "bife", "xícara"];

/** Preenche o item com o alimento escolhido e uma medida caseira inicial. */
export function selectFood(item: MealItemRecord, food: FoodRecord): MealItemRecord {
  const measure =
    PREFERRED_MEASURES.map((p) => food.measures.find(([m]) => m === p)).find(Boolean) ??
    food.measures[0];
  const base: MealItemRecord = {
    ...item,
    food: food.name,
    foodRef: food.ref,
    foodBase: food.name,
    per100: food.per100,
    // As trocas anteriores eram do alimento antigo.
    substitutions: item.foodRef && item.foodRef !== food.ref ? "" : item.substitutions,
    qty: measure ? 1 : 100,
    unit: measure ? measure[0] : "g",
    weightGrams: measure ? measure[1] : 100,
  };
  return { ...base, ...nutrientsFor(food.per100, base.weightGrams ?? 0) };
}

/**
 * Aplica uma mudança de quantidade, unidade ou peso, mantendo peso e macros coerentes.
 * Itens sem alimento da tabela continuam com os valores digitados.
 */
export function applyItemPatch(
  item: MealItemRecord,
  patch: Partial<MealItemRecord>,
  measures: Array<[string, number]> = []
): MealItemRecord {
  const next = { ...item, ...patch };
  if (!next.per100) return next;

  // Mexeu nos macros à mão: o cálculo automático sai de cena.
  if ("kcal" in patch || "proteinG" in patch || "carbsG" in patch || "fatG" in patch) {
    return { ...next, per100: undefined, foodRef: undefined, foodBase: undefined };
  }
  if ("qty" in patch || "unit" in patch) {
    const qty = Number(next.qty) || 0;
    if (next.unit === "g" || next.unit === "mL") {
      next.weightGrams = qty;
    } else {
      const grams = measures.find(([m]) => m === next.unit)?.[1];
      if (grams) {
        next.weightGrams = round1(qty * grams);
      } else if ("qty" in patch && (item.qty ?? 0) > 0) {
        next.weightGrams = round1(((item.weightGrams ?? 0) / (item.qty ?? 1)) * qty);
      }
    }
  } else if ("weightGrams" in patch && (next.unit === "g" || next.unit === "mL")) {
    next.qty = next.weightGrams;
  } else if (!("weightGrams" in patch)) {
    return next;
  }
  return { ...next, ...nutrientsFor(next.per100!, next.weightGrams ?? 0) };
}

// ---------------------------------------------------------------------------
// Alergias, intolerâncias e aversões
// ---------------------------------------------------------------------------

interface AllergenRule {
  label: string;
  /** Como o paciente descreve (PT, EN, ES) */
  declared: RegExp;
  /** Como o alimento aparece na dieta */
  food: RegExp;
}

/* Na dúvida, avisa: um aviso a mais custa uma conferência; um a menos pode custar uma reação. */
const ALLERGEN_RULES: AllergenRule[] = [
  {
    label: "leite e derivados",
    declared: /\b(leite|lactose|lactea|laticinio|aplv|caseina|queijo|whey|milk|dairy|cheese|leche|lacteo|queso)/,
    food: /\b(leite(?! de (coco|soja|amendoa|aveia|arroz|castanha))|queijo|iogurte|yogurt|requeijao|manteiga|margarina|creme de leite|lactea|lacteo|ricota|mozarela|mucarela|mussarela|muzarela|parmesao|cottage|cream cheese|whey|caseina|coalhada|kefir|nata|chantilly|capuccino|cappuccino|achocolatado|chocolate|brigadeiro|bolo|estrogonofe|strogonoff|pudim|mingau|curau|canjica|vitamina|sorvete|pizza|lasanha|biscoito|bolacha|petit suisse|minas|doce de leite|quindim|pure)/,
  },
  {
    label: "glúten / trigo",
    declared: /\b(gluten|celiac|trigo|wheat|centeio|cevada)/,
    food: /\b(trigo|gluten|pao|paes|torrada|macarrao|massa|espaguete|talharim|biscoito|bolacha|bolo|aveia|cevada|centeio|malte|rosca|lasanha|nhoque|pastel|empada|coxinha|croquete|quibe|kibe|cerveja|milanesa|tabule|yakisoba|shoyu|pizza|panqueca|wrap|granola|seitan|cereal|cereais|semola|cuscuz marroquino|farinha lactea|hamburguer|almondega|empanad)/,
  },
  {
    label: "ovo",
    declared: /\b(ovo|ovos|albumina|egg|eggs|huevo|huevos)\b/,
    food: /\b(ovo|ovos|omelete|clara|claras|gema|gemas|albumina|maionese|bolo|quindim|pao de queijo|milanesa|macarrao|massa|panqueca|nhoque|empada|salpicao|suspiro|merengue|crepioca|pudim|biscoito)\b/,
  },
  {
    label: "amendoim",
    declared: /\b(amendoim|peanut|cacahuete|cacahuate|mani)\b|\bpeanuts\b/,
    food: /\b(amendoim|pacoca|pe de moleque|vatapa|acaraje|granola)/,
  },
  {
    label: "castanhas e nozes",
    declared: /\b(castanha|noz|nozes|amendoa|avela|macadamia|pistache|oleaginosa|nuts?|almond|frutos? secos?|nuez|nueces)/,
    food: /\b(castanha|noz|nozes|amendoa|avela|macadamia|pistache|pecan|noz peca|nuts|oleaginosa|granola|vatapa|nutella)/,
  },
  {
    label: "soja",
    declared: /\b(soja|soy|soya)\b/,
    food: /\b(soja|tofu|shoyu|misso|edamame|proteina texturizada|pts|yakisoba|margarina)\b/,
  },
  {
    label: "crustáceos e frutos do mar",
    declared: /\b(camarao|camaroes|crustace|frutos? do mar|marisc|caranguejo|siri|lagosta|shrimp|shellfish|seafood|camaron)/,
    food: /\b(camarao|camaroes|caranguejo|siri|lagosta|marisc|ostra|mexilhao|lula|polvo|frutos do mar|vatapa|tacaca|acaraje|bobo|paella|caruru)/,
  },
  {
    label: "peixe",
    declared: /\b(peixe|pescado|fish|pez|frutos? do mar|seafood)/,
    food: /\b(peixe|pescad|salmao|atum|sardinha|tilapia|merluza|bacalhau|abadejo|cacao posta|corvina|corimba|lambari|manjuba|pintado|dourad|tucunare|porquinho|anchova|aliche|truta|robalo|linguado|pacu|tambaqui|pirarucu|filhote|paella)/,
  },
];

const STOP_WORDS = new Set(
  (
    "alergia alergias alergica alergico alimentar alimentares alimento alimentos intolerancia intolerancias " +
    "intolerante nenhum nenhuma nada nunca tenho tive possuo sinto como quando muito muita pouco pouca leve grave " +
    "causa gosto gosta comer come evito evita prefiro cheiro sabor textura todos todas tipo tipos menos exceto " +
    "apenas somente porque para pela pelo mais algum alguma alguns algumas coisas comida comidas derivados derivado " +
    "remedio medicamento medicamentos desde infancia severa moderada suspeita talvez acho diagnosticada confirmada " +
    "none allergy allergies intolerance food foods ninguna ninguno alergias nada sobre seria sendo cozido cozida " +
    "cru crua frito frita fritos fritas grelhado grelhada assado assada qualquer quantidade grande excesso " +
    "verde branco branca integral inteiro inteira doce " +
    "que com nao sem tem por uma ate sao meu nem mas the and ser era sou dor faz mal ela ele dos das nos nas"
  ).split(" ")
);

export interface RestrictionMatch {
  kind: "allergy" | "dislike";
  label: string;
}

export interface PatientRestrictions {
  allergies: string;
  dislikes: string;
}

/**
 * Palavras livres que nenhum grupo cobre (ex.: "banana", "kiwi"), sem o plural.
 */
function looseWords(text: string, ignore: RegExp[]): string[] {
  return normalizeText(text)
    .split(" ")
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    .filter((w) => !ignore.some((re) => re.test(w)))
    .map((w) => (w.length > 4 ? w.replace(/s$/, "") : w));
}

function matchLoose(words: string[], food: string): string | undefined {
  // Palavras curtas ("uva", "mel") só valem inteiras, para não achar "melancia".
  const parts = food.split(" ");
  return words.find((w) =>
    parts.some((p) => (w.length > 4 ? p.startsWith(w) : p === w || p === `${w}s`))
  );
}

export function findRestrictions(
  foodText: string,
  restrictions: PatientRestrictions | null
): RestrictionMatch[] {
  if (!restrictions || !foodText.trim()) return [];
  const food = normalizeText(foodText);
  const out: RestrictionMatch[] = [];

  const declared = normalizeText(restrictions.allergies);
  const rules = ALLERGEN_RULES.filter((r) => r.declared.test(declared));
  const onlyLactose = /lactose/.test(declared) && !/\b(leite|aplv|caseina|whey|milk|leche)/.test(declared);
  for (const rule of rules) {
    let text = food;
    if (rule.label.startsWith("glúten")) text = text.replace(/\bpao de queijo\b/g, "").trim();
    if (rule.label.startsWith("glúten") && /\b(sem gluten|gluten free)\b/.test(food)) continue;
    if (rule.label.startsWith("leite") && onlyLactose && /\b(sem|zero|0%) lactose\b/.test(food)) continue;
    if (rule.food.test(text)) out.push({ kind: "allergy", label: rule.label });
  }
  const loose = matchLoose(
    looseWords(restrictions.allergies, rules.map((r) => r.declared)),
    food
  );
  if (loose) out.push({ kind: "allergy", label: loose });

  const dislikes = normalizeText(restrictions.dislikes);
  const disliked =
    matchLoose(looseWords(restrictions.dislikes, []), food) ??
    // "Não gosto de peixe" também vale para salmão, tilápia etc.
    ALLERGEN_RULES.find(
      (r) => /^(peixe|crustáceos)/.test(r.label) && r.declared.test(dislikes) && r.food.test(food)
    )?.label;
  if (disliked && !out.some((m) => m.label === disliked)) {
    out.push({ kind: "dislike", label: disliked });
  }
  return out;
}

export interface MealAlert extends RestrictionMatch {
  mealId: string;
  mealName: string;
  itemId: string | null;
  where: string;
}

/** Confere alimento, trocas escritas e insumos de compra de cada refeição. */
export function findPlanAlerts(
  meals: MealBlockRecord[],
  restrictions: PatientRestrictions | null
): MealAlert[] {
  if (!restrictions) return [];
  const alerts: MealAlert[] = [];
  for (const meal of meals) {
    const push = (itemId: string | null, where: string, text: string) => {
      for (const m of findRestrictions(text, restrictions)) {
        alerts.push({ ...m, mealId: meal.id, mealName: meal.name, itemId, where });
      }
    };
    for (const it of meal.items) {
      // O nome de origem também conta: ela pode ter renomeado o alimento.
      push(it.id, it.food, `${it.food} ${it.foodBase ?? ""}`);
      push(it.id, `troca de ${it.food || "alimento"}`, it.substitutions);
    }
    if (meal.notes) push(null, "nota da refeição", meal.notes);
    for (const ing of meal.ingredients ?? []) push(null, `insumo ${ing.item}`, ing.item);
  }
  return alerts;
}

// ---------------------------------------------------------------------------
// Trocas calculadas
// ---------------------------------------------------------------------------

export interface SwapOption {
  food: FoodRecord;
  grams: number;
  nutrients: Per100;
  /** "110 g de Batata inglesa cozida" */
  text: string;
}

export function defaultBasis(food: FoodRecord): SwapBasis {
  return food.group ? GROUP_BASIS[food.group] : "kcal";
}

/** Até seis alimentos do mesmo grupo, com a quantidade que iguala o macro escolhido. */
export function findSwaps(
  foods: FoodRecord[],
  source: FoodRecord,
  grams: number,
  basis: SwapBasis,
  restrictions: PatientRestrictions | null,
  limit = 6
): SwapOption[] {
  if (!source.group || grams <= 0) return [];
  const target = nutrientsFor(source.per100, grams);
  const goal = (source.per100[basis] * grams) / 100;
  if (goal <= 0) return [];
  const step = source.group === "gorduras" ? 1 : 5;

  return foods
    .filter(
      (f) =>
        f.ref !== source.ref &&
        f.group === source.group &&
        (SUGGESTED.has(f.ref) || f.ref.startsWith("own:")) &&
        f.per100[basis] > 0 &&
        findRestrictions(f.name, restrictions).length === 0
    )
    .map((food) => {
      const exact = (goal / food.per100[basis]) * 100;
      const rounded = Math.max(step, Math.round(exact / step) * step);
      return {
        food,
        exact,
        grams: rounded,
        nutrients: nutrientsFor(food.per100, rounded),
        text: `${rounded} g de ${food.name}`,
      };
    })
    .filter((o) => o.exact >= step / 2 && o.grams <= 500)
    .sort(
      (a, b) =>
        Math.abs(a.nutrients.kcal - target.kcal) - Math.abs(b.nutrients.kcal - target.kcal)
    )
    .slice(0, limit)
    .map(({ food, grams: g, nutrients, text }) => ({ food, grams: g, nutrients, text }));
}

/** Liga ou desliga uma troca no texto que o paciente lê. */
export function toggleSwapText(current: string, option: string): string {
  const parts = current
    .split(" ou ")
    .map((p) => p.trim())
    .filter(Boolean);
  const next = parts.includes(option) ? parts.filter((p) => p !== option) : [...parts, option];
  return next.join(" ou ");
}

// ---------------------------------------------------------------------------
// Lista de compras
// ---------------------------------------------------------------------------

const MARKET_SECTION: Record<string, string> = {
  "Verduras, hortaliças e derivados": "Hortifruti",
  "Frutas e derivados": "Hortifruti",
  "Pescados e frutos do mar": "Proteínas",
  "Carnes e derivados": "Proteínas",
  "Ovos e derivados": "Proteínas",
  "Leite e derivados": "Laticínios & Bebidas",
  "Bebidas (alcoólicas e não alcoólicas)": "Laticínios & Bebidas",
};

const COOKED = /\b(cozid|grelhad|assad|refogad|frit|saute)/;

function formatWeight(grams: number): string {
  if (grams >= 1000) return `${(grams / 1000).toFixed(2).replace(/0$/, "").replace(".", ",")} kg`;
  return `${Math.round(grams)} g`;
}

/**
 * Soma os alimentos das refeições para o número de dias. Refaz só o que foi gerado
 * antes e preserva os itens que a nutricionista escreveu.
 */
export function buildAutoShopping(
  meals: MealBlockRecord[],
  current: ShoppingItemRecord[],
  days: number,
  foods: FoodRecord[]
): ShoppingItemRecord[] {
  // "Itens do Plano" é a seção usada pela importação antiga.
  const manual = current.filter((s) => !s.auto && s.category !== "Itens do Plano");
  const manualNames = new Set(manual.map((s) => normalizeText(s.item)));
  const byRef = new Map(foods.map((f) => [f.ref, f]));

  const totals = new Map<
    string,
    { item: string; category: string; grams: number; loose: Map<string, number>; cooked: boolean }
  >();
  for (const meal of meals) {
    for (const it of meal.items) {
      const name = it.food.trim();
      if (!name || manualNames.has(normalizeText(name))) continue;
      const key = it.foodRef ?? normalizeText(name);
      const food = it.foodRef ? byRef.get(it.foodRef) : undefined;
      const row = totals.get(key) ?? {
        item: name,
        category: (food && MARKET_SECTION[food.category]) || "Mercearia & Grãos",
        grams: 0,
        loose: new Map<string, number>(),
        cooked: COOKED.test(normalizeText(`${name} ${it.foodBase ?? ""}`)),
      };
      if (it.unit !== "à vontade" && (it.weightGrams ?? 0) > 0) {
        row.grams += it.weightGrams ?? 0;
      } else {
        const text = it.unit === "à vontade" ? "à vontade" : it.quantity.trim() || "conforme o plano";
        row.loose.set(text, (row.loose.get(text) ?? 0) + 1);
      }
      totals.set(key, row);
    }
  }

  const auto = Array.from(totals.entries()).map(([key, row]) => {
    const parts: string[] = [];
    if (row.grams > 0) {
      parts.push(`${formatWeight(row.grams * days)}${row.cooked ? ", peso já pronto" : ""}`);
    }
    for (const [text, times] of row.loose) {
      parts.push(
        text === "à vontade" || text === "conforme o plano" ? text : `${text} × ${times * days}`
      );
    }
    return {
      id: `auto-${key.replace(/[^a-z0-9]+/gi, "-")}`,
      category: row.category,
      item: row.item,
      quantity: parts.join(" + "),
      auto: true,
    };
  });
  return [...manual, ...auto];
}
