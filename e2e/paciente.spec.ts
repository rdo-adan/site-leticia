import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { abrirSecao } from "./helpers";

/** Itens da barra lateral, mesmo com a gaveta do celular fechada. */
function item(page: Page, nome: string) {
  return page.locator(".pnl-nav").getByRole("button", { name: nome, includeHidden: true });
}

test.describe("Área do Paciente (Modo Demonstração)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/paciente");
    await expect(page.getByText("Modo Demonstração Interativo")).toBeVisible();
  });

  test("painel mostra plano, linha do tempo e todas as seções, sem o menu do site", async ({ page }) => {
    await expect(page.getByText("Linha do tempo do seu acompanhamento")).toBeVisible();
    await expect(page.getByRole("banner")).toBeHidden();
    for (const nome of ["Visão Geral", "Questionário", "Dieta & Compras", "Faturas", "Agenda"]) {
      await expect(item(page, nome)).toHaveCount(1);
    }

    await abrirSecao(page, "Questionário");
    await expect(page.getByRole("heading", { name: /Questionário Clínico/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Salvar rascunho" })).toBeVisible();

    await abrirSecao(page, "Faturas");
    await expect(page.getByRole("heading", { name: "Minhas Faturas por Ano e Mês" })).toBeVisible();

    await page.getByRole("button", { name: "Voltar ao painel do paciente" }).click();
    await expect(page.getByText("Linha do tempo do seu acompanhamento")).toBeVisible();
  });

  test("Start Nutri não tem agenda (é 100% assíncrono)", async ({ page }) => {
    await page.getByRole("button", { name: "LC30", exact: true }).click();
    await expect(item(page, "Agenda")).toHaveCount(1);

    await page.getByRole("button", { name: "Start Nutri", exact: true }).click();
    await expect(item(page, "Agenda")).toHaveCount(0);
  });

  test("baixa a dieta em PDF @somente-desktop", async ({ page }) => {
    await abrirSecao(page, "Dieta & Compras");
    await expect(page.getByRole("heading", { name: "Plano Alimentar Individualizado" })).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Imprimir dieta (PDF)" }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.pdf$/);
    const bytes = await readFile(await download.path());
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  });

  test("agenda uma consulta e cancela a reserva", async ({ page }) => {
    await page.getByRole("button", { name: "LC60", exact: true }).click();
    await abrirSecao(page, "Agenda");
    await expect(page.getByRole("heading", { name: /Agenda Integrada/ })).toBeVisible();

    await page.getByRole("button", { name: "Escolher data e horário" }).first().click();
    await page.getByRole("button", { name: /livre\(s\)/ }).first().click();
    await page.getByRole("button", { name: /Disponível/ }).first().click();
    await page.getByRole("button", { name: "Confirmar consulta e gerar sala Google Meet" }).click();

    await expect(page.getByText("Confirmada").first()).toBeVisible();
    const meet = page.getByRole("link", { name: "Abrir sala Google Meet" }).first();
    await expect(meet).toHaveAttribute("href", /^https:\/\/meet\.google\.com\//);

    await page.getByRole("button", { name: "Cancelar reserva" }).first().click();
    await expect(page.getByText("Confirmada")).toHaveCount(0);
  });
});
