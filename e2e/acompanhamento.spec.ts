import { expect, test, type Page } from "@playwright/test";
import {
  EMPTY_ENTRY,
  mergeEntries,
  parseMeasure,
  patientView,
  patientWhatsAppUrl,
  returnStatus,
  sortFollowUps,
  type FollowUpPatient,
} from "../src/lib/progress";
import { expectNoA11yViolations } from "./helpers";

const today = "2026-06-15";
const patient = (over: Partial<FollowUpPatient>): FollowUpPatient => ({
  userId: "u",
  name: "Ana",
  email: "",
  whatsapp: "",
  planName: "",
  hideWeight: false,
  returnOn: null,
  nextAppointment: null,
  suggestedReturn: null,
  lastAnswer: today,
  ...over,
});

test.describe("regras do acompanhamento @somente-desktop", () => {
  test("medidas, junção do dia e modo sem peso", () => {
    expect(parseMeasure("weightKg", "66,54")).toBe(66.5);
    expect(parseMeasure("weightKg", " ")).toBeNull();
    expect(parseMeasure("waistCm", "7")).toBe("invalid");

    const entries = mergeEntries([
      { ...EMPTY_ENTRY, date: today, weightKg: 70, waistCm: 80 },
      { ...EMPTY_ENTRY, date: "2026-06-01", weightKg: 71 },
      { ...EMPTY_ENTRY, date: today, weightKg: 69.5, sleep: 4 },
    ]);
    expect(entries.map((e) => [e.date, e.weightKg, e.waistCm, e.sleep])).toEqual([
      ["2026-06-01", 71, null, null],
      [today, 69.5, 80, 4],
    ]);
    const hidden = patientView({ entries, hideWeight: true, returnOn: null });
    expect(hidden.entries.every((e) => e.weightKg === null)).toBe(true);
    expect(hidden.entries[1].waistCm).toBe(80);
  });

  test("consulta agendada vale mais que retorno vencido, e o atrasado vem primeiro", () => {
    const late = patient({ name: "Bia", returnOn: "2026-06-10" });
    expect(returnStatus(late, today).kind).toBe("late");
    expect(returnStatus({ ...late, nextAppointment: "2026-06-20" }, today).kind).toBe("booked");
    expect(returnStatus(patient({ suggestedReturn: "2026-06-30" }), today)).toEqual({
      kind: "planned",
      day: "2026-06-30",
      suggested: true,
    });
    const order = sortFollowUps(
      [patient({ name: "Ok" }), patient({ name: "Calada", lastAnswer: "2026-06-01" }), late],
      today
    );
    expect(order.map((p) => p.name)).toEqual(["Bia", "Calada", "Ok"]);
    expect(patientWhatsAppUrl("(91) 98888-7777", "oi")).toBe("https://wa.me/5591988887777?text=oi");
    expect(patientWhatsAppUrl("123", "oi")).toBeNull();
  });
});

async function abrirComoAdmin(page: Page) {
  await page.evaluate(() =>
    window.localStorage.setItem(
      "dra-leticia-demo-session-v1",
      JSON.stringify({
        role: "admin",
        email: "nutricionista@demo.local",
        name: "Demo",
        loggedInAt: new Date().toISOString(),
      })
    )
  );
  await page.goto("/admin#acompanhamento");
}

test("paciente responde a semana e a Dra. Letícia acompanha", async ({ page }) => {
  await page.goto("/paciente#evolucao");
  await expect(page.getByRole("heading", { name: "Como foi a sua semana?" })).toBeVisible();
  await expect(page.getByRole("img", { name: /Gráfico de Peso/ })).toBeVisible();

  const enviar = page.getByRole("button", { name: "Enviar para a Dra. Letícia" });
  await enviar.click();
  await expect(page.getByText("Responda às três perguntas para enviar.")).toBeVisible();

  await page.getByRole("group", { name: "Como você dormiu?" }).getByRole("radio", { name: "4" }).check();
  await page.getByRole("group", { name: "Como foi sua disposição?" }).getByRole("radio", { name: /^5/ }).check();
  await page.getByRole("group", { name: /seguir o plano/ }).getByRole("radio", { name: "3" }).check();
  await page.getByLabel("Peso (kg)").fill("6");
  await enviar.click();
  await expect(page.getByText("Confira este valor.")).toBeVisible();
  await page.getByLabel("Peso (kg)").fill("66,2");
  await page.getByLabel(/Quer contar algo/).fill("Consegui cozinhar em casa.");
  await enviar.click();
  await expect(page.getByText(/Resposta enviada/)).toBeVisible();
  await expect(page.getByText("66,2 kg").first()).toBeVisible();

  // Do lado da Letícia: retorno atrasado no topo, mensagem pronta e recado.
  await abrirComoAdmin(page);
  const card = page.getByRole("listitem").filter({ hasText: "Paciente Demonstração" });
  await expect(card.getByText(/Retorno atrasado/)).toBeVisible();
  await expect(card.getByText("Respondeu hoje")).toBeVisible();
  const href = await card.getByRole("link", { name: "Pedir resposta da semana" }).getAttribute("href");
  expect(decodeURIComponent(href!)).toMatch(/^https:\/\/wa\.me\/5591981124178\?text=Oi, Paciente!.*\/paciente#evolucao$/);

  await card.getByRole("button", { name: "Ver evolução" }).click();
  await expect(card.getByText("Consegui cozinhar em casa.").first()).toBeVisible();
  await page.waitForTimeout(700);
  await expectNoA11yViolations(page);

  await card.getByLabel("Cintura (cm)").fill("75,5");
  await card.getByRole("button", { name: "Salvar medidas" }).click();
  await expect(card.getByText("Medidas salvas.")).toBeVisible();
  await expect(card.getByText("75,5 cm").first()).toBeVisible();
  await card.getByRole("button", { name: "Retorno feito" }).click();
  await expect(card.getByText("Sem retorno previsto")).toBeVisible();

  // Modo sem peso: some da evolução e do perfil do paciente.
  await card.getByLabel(/Esconder o peso/).check();
  await expect(card.getByText(/não vê mais o peso/)).toBeVisible();
  await page.goto("/paciente#evolucao");
  await expect(page.getByRole("img", { name: /Gráfico de Cintura/ })).toBeVisible();
  await expect(page.getByText(/Peso/)).toHaveCount(0);
  await page.goto("/paciente#perfil");
  await page.reload();
  await expect(page.getByLabel("Altura (cm)")).toBeVisible();
  await expect(page.getByLabel("Peso atual (kg)")).toHaveCount(0);
});
