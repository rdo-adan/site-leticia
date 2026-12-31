import { expect, test, type Page } from "@playwright/test";
import {
  applyItemPatch,
  buildAutoShopping,
  findPlanAlerts,
  findRestrictions,
  findSwaps,
  loadTacoFoods,
  nutrientsFor,
  searchFoods,
  selectFood,
  toggleSwapText,
} from "../src/lib/foods/food-table";
import type { MealItemRecord } from "../src/lib/diet-pdf";
import { expectNoA11yViolations } from "./helpers";

const blank: MealItemRecord = { id: "x", food: "", quantity: "", substitutions: "" };
const allergy = (allergies: string, dislikes = "") => ({ allergies, dislikes });
const names = (text: string, allergies: string) =>
  findRestrictions(text, allergy(allergies)).map((m) => m.label);

test.describe("cálculos da dieta @somente-desktop", () => {
  test("busca e calcula pela TACO", async () => {
    const foods = await loadTacoFoods();
    expect(foods).toHaveLength(590);
    expect(searchFoods(foods, "arroz branco")[0].ref).toBe("taco:3");
    expect(searchFoods(foods, "frango grelhado")[0].ref).toBe("taco:410");
    expect(searchFoods(foods, "pão frances")[0].ref).toBe("taco:53");
    expect(searchFoods(foods, "macaxeira cozida")[0].name).toBe("Mandioca cozida");
    const rice = foods.find((f) => f.ref === "taco:3")!;
    expect(nutrientsFor(rice.per100, 125)).toEqual({ kcal: 160, proteinG: 3.1, carbsG: 35.1, fatG: 0.3 });
  });

  test("quantidade, unidade e peso recalculam; macro digitado desliga o cálculo", async () => {
    const foods = await loadTacoFoods();
    const rice = foods.find((f) => f.ref === "taco:3")!;
    let it = selectFood(blank, rice);
    expect([it.qty, it.unit, it.weightGrams]).toEqual([1, "col. sopa", 25]);
    it = applyItemPatch(it, { qty: 4 }, rice.measures);
    expect([it.weightGrams, it.kcal]).toEqual([100, 128]);
    it = applyItemPatch(it, { unit: "concha" }, rice.measures);
    expect(it.weightGrams).toBe(400);
    it = applyItemPatch(it, { unit: "g", qty: 150 }, rice.measures);
    expect([it.weightGrams, it.kcal]).toEqual([150, 192]);
    it = applyItemPatch(it, { food: "Arroz soltinho" }, rice.measures);
    expect(it.kcal).toBe(192);
    it = applyItemPatch(it, { kcal: 200 }, rice.measures);
    expect(it.foodRef).toBeUndefined();
    expect(applyItemPatch(it, { weightGrams: 300 }).kcal).toBe(200);
  });

  test("avisa alergia e não se confunde com nomes parecidos", () => {
    expect(names("Paçoca amendoim", "alergia a amendoim")).toEqual(["amendoim"]);
    expect(names("Queijo minas frescal", "Intolerância à lactose")).toEqual(["leite e derivados"]);
    expect(names("Leite sem lactose", "Intolerância à lactose")).toEqual([]);
    expect(names("Leite sem lactose", "Alergia à proteína do leite")).toEqual(["leite e derivados"]);
    expect(names("Leite de coco", "leite")).toEqual([]);
    expect(names("Pão trigo francês", "doença celíaca")).toEqual(["glúten / trigo"]);
    expect(names("Moqueca de camarão", "shellfish")).toEqual(["crustáceos e frutos do mar"]);
    expect(names("Ovo de galinha inteiro cozido", "alergia a ovos")).toEqual(["ovo"]);
    expect(names("Kiwi cru", "Alergia a kiwi e abacaxi")).toEqual(["kiwi"]);
    expect(names("Uva Itália crua", "uva")).toEqual(["uva"]);
    expect(names("Melancia crua", "mel")).toEqual([]);
    for (const none of ["Nenhuma", "Não", "Não tenho nenhuma alergia", "None", "Ninguna"]) {
      expect(names("Pão com queijo, ovo, amendoim e camarão", none)).toEqual([]);
    }
    expect(findRestrictions("Salmão grelhado", allergy("Nenhuma", "não gosto de peixe"))).toEqual([
      { kind: "dislike", label: "peixe" },
    ]);
    const meal = { id: "m", time: "08:00", name: "Café", kcal: 0 };
    const alerts = findPlanAlerts(
      [{ ...meal, items: [{ ...blank, food: "Fruta", substitutions: "30 g de castanha" }] }],
      allergy("castanhas")
    );
    expect(alerts).toHaveLength(1);
  });

  test("nenhum alimento da TACO escapa do aviso do próprio grupo", async () => {
    const foods = await loadTacoFoods();
    const missed = (category: string, allergies: string) =>
      foods
        .filter((f) => f.category === category)
        .filter((f) => names(f.name, allergies).length === 0)
        .map((f) => f.name);
    expect(missed("Pescados e frutos do mar", "peixe e camarão")).toEqual([]);
    expect(missed("Leite e derivados", "leite")).toEqual([]);
    expect(missed("Ovos e derivados", "ovo")).toEqual([]);
  });

  test("trocas igualam o macro e respeitam a alergia", async () => {
    const foods = await loadTacoFoods();
    const chicken = foods.find((f) => f.ref === "taco:410")!;
    const swaps = findSwaps(foods, chicken, 100, "proteinG", allergy("peixe e ovo"));
    expect(swaps).toHaveLength(6);
    for (const s of swaps) {
      expect(Math.abs(s.nutrients.proteinG - 32)).toBeLessThan(1.5);
      expect(findRestrictions(s.food.name, allergy("peixe e ovo"))).toEqual([]);
    }
    expect(toggleSwapText("a ou b", "b")).toBe("a");
    expect(toggleSwapText("a", "b")).toBe("a ou b");
  });

  test("lista de compras soma refeições e dias e preserva itens manuais", async () => {
    const foods = await loadTacoFoods();
    const banana = selectFood(blank, foods.find((f) => f.ref === "taco:182")!);
    const meal = (id: string, items: MealItemRecord[]) => ({ id, time: "", name: id, kcal: 0, items });
    const meals = [
      meal("a", [{ ...banana, weightGrams: 70 }]),
      meal("b", [{ ...banana, weightGrams: 100 }, { ...blank, food: "Salada", quantity: "1 prato" }]),
    ];
    const manual = { id: "1", category: "Proteínas", item: "Whey", quantity: "1 pote" };
    const first = buildAutoShopping(meals, [manual], 7, foods);
    expect(first.map((i) => [i.item, i.quantity])).toEqual([
      ["Whey", "1 pote"],
      ["Banana prata crua", "1,19 kg"],
      ["Salada", "1 prato × 7"],
    ]);
    // Somar de novo substitui a soma anterior, sem duplicar.
    expect(buildAutoShopping(meals, first, 1, foods).map((i) => i.quantity)).toEqual([
      "1 pote",
      "170 g",
      "1 prato × 1",
    ]);
  });
});

async function openDiet(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "dra-leticia-demo-session-v1",
      JSON.stringify({
        role: "admin",
        email: "nutricionista@demo.local",
        name: "Demonstração",
        loggedInAt: new Date().toISOString(),
      })
    );
  });
  await page.goto("/admin#dieta");
  await expect(page.getByText("Alergia a amendoim e intolerância à lactose")).toBeVisible();
}

test("monta um alimento com cálculo, troca, aviso e lista de compras", async ({ page }) => {
  await openDiet(page);
  const field = page.getByRole("combobox", { name: /^Alimento 1 de Almoço/ });
  // Repete a digitação até a tabela terminar de carregar.
  await expect(async () => {
    await field.fill("");
    await field.fill("arroz branco");
    await expect(page.getByRole("option", { name: /^Arroz tipo 1 cozido/ })).toBeVisible({
      timeout: 1000,
    });
  }).toPass();
  await page.getByRole("option", { name: /^Arroz tipo 1 cozido/ }).click();
  await expect(field).toHaveValue("Arroz tipo 1 cozido");
  await page.getByLabel("Peso do alimento 1 de Almoço").fill("125");
  await expect(page.getByText("Cálculo automático: Arroz tipo 1 cozido (TACO)")).toBeVisible();

  await expect(page.getByLabel("Kcal do alimento 1 de Almoço")).toHaveValue("160");

  await page.getByRole("button", { name: "Calcular trocas" }).click();
  const swap = page.getByRole("button", { name: /g de Batata inglesa cozida/ });
  await swap.click();
  await expect(swap).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Substituições do alimento 1 de Almoço")).toHaveValue(
    /g de Batata inglesa cozida$/
  );
  await expectNoA11yViolations(page, { include: "section[aria-label='Alergias e aversões do paciente']" });

  // Alergia: avisa no item e pede confirmação para publicar.
  await field.fill("Paçoca de amendoim");
  await expect(page.getByText(/Confira: pode conter amendoim/).first()).toBeVisible();
  await page.getByRole("button", { name: "Publicar Dieta ao Paciente" }).click();
  await expect(page.getByRole("button", { name: "Publicar mesmo assim" })).toBeVisible();

  await page.getByRole("button", { name: "Somar Alimentos das Refeições" }).click();
  await expect(page.getByText(/Lista somada para 7 dia/)).toBeVisible();

  const overflow = await page.evaluate(() => {
    const panel = document.querySelector(".pnl-panel")!;
    return panel.scrollWidth - panel.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(0);
});

test("alimento próprio entra na busca", async ({ page }) => {
  await openDiet(page);
  await page.getByText(/^Meus alimentos/).click();
  await page.getByLabel("Nome", { exact: true }).fill("Whey baunilha");
  for (const [label, value] of [
    ["Kcal", "400"],
    ["Proteína (g)", "80"],
    ["Carboidrato (g)", "8"],
    ["Gordura (g)", "6"],
    ["Medida caseira (opcional)", "scoop"],
    ["Peso da medida (g)", "30"],
  ]) {
    await page.locator("details").getByLabel(label, { exact: true }).fill(value);
  }
  await page.getByRole("button", { name: "Salvar alimento" }).click();
  await expect(page.getByRole("button", { name: "Excluir Whey baunilha" })).toBeVisible();
  const field = page.getByRole("combobox", { name: /^Alimento 1 de Almoço/ });
  await field.fill("whey");
  await page.getByRole("option", { name: /Whey baunilha/ }).click();
  await expect(page.getByText("Cálculo automático: Whey baunilha (meus alimentos)")).toBeVisible();
});
