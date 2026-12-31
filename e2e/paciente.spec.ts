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

  test("mostra os materiais exclusivos do plano", async ({ page }) => {
    await page.getByRole("button", { name: "Start Nutri", exact: true }).click();
    await abrirSecao(page, "Materiais");
    await expect(page.getByRole("heading", { name: /Substituições/ })).toBeVisible();
    // Exclusivo do LC30 e do LC60.
    await expect(page.getByRole("heading", { name: /Avaliação Física/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Pedir pelo WhatsApp" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver guias gratuitos" })).toBeVisible();
  });

  test("agenda uma consulta e cancela a reserva", async ({ page }) => {
    await page.getByRole("button", { name: "LC60", exact: true }).click();
    await abrirSecao(page, "Agenda");
    await expect(page.getByRole("heading", { name: "Sua consulta por videochamada" })).toBeVisible();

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

  test("perfil: foto, dados do questionário e o que a Dra. Letícia vê", async ({ page }) => {
    await page.evaluate(() =>
      window.localStorage.setItem(
        "dra-leticia-demo-anamnesis-lc60",
        JSON.stringify({
          status: "submitted",
          answers: { heightCm: "165", weightKg: "66.5", profession: "Professora" },
        })
      )
    );
    await page.reload();
    await abrirSecao(page, "Meu perfil");

    // Altura, peso e profissão já vêm do questionário.
    await expect(page.getByLabel("Altura (cm)")).toHaveValue("165");
    await expect(page.getByLabel("Peso atual (kg)")).toHaveValue("66,5");
    await expect(page.getByText("Do questionário", { exact: true })).toHaveCount(3);

    await page.locator('input[type="file"]').setInputFiles({
      name: "eu.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
        "base64"
      ),
    });
    await expect(page.getByText("Foto atualizada.")).toBeVisible();
    await expect(page.locator(".pnl-top img")).toBeVisible();

    // Valor impossível é recusado e apontado no campo.
    await page.getByLabel("Altura (cm)").fill("500");
    await page.getByRole("button", { name: "Salvar perfil" }).click();
    await expect(page.getByText("Informe uma altura entre 110 e 235 cm.")).toBeVisible();

    await page.getByLabel("Altura (cm)").fill("1,68");
    await page.getByLabel("Telefone / WhatsApp").fill("(91) 98888-7777");
    await page.getByLabel("Rua / Avenida").fill("Av. Nazaré");
    await page.getByLabel("Número").fill("120");
    await page.getByRole("button", { name: "Salvar perfil" }).click();
    await expect(page.getByText("Perfil salvo.")).toBeVisible();

    await page.reload();
    await expect(page.getByLabel("Rua / Avenida")).toHaveValue("Av. Nazaré");
    await expect(page.getByText("Do questionário", { exact: true })).toHaveCount(2);
    // O questionário enviado não muda.
    const altura = await page.evaluate(
      () =>
        JSON.parse(window.localStorage.getItem("dra-leticia-demo-anamnesis-lc60")!).answers.heightCm
    );
    expect(altura).toBe("165");

    await page.evaluate(() =>
      window.localStorage.setItem(
        "dra-leticia-demo-session-v1",
        JSON.stringify({ role: "admin", email: "nutricionista@demo.local", name: "Demo", loggedInAt: new Date().toISOString() })
      )
    );
    await page.goto("/admin");
    await page.getByRole("button", { name: "Perfil", exact: true }).first().click();
    await expect(page.getByText("Av. Nazaré, 120")).toBeVisible();
    await expect(page.getByText("Professora")).toBeVisible();

    await page.goto("/paciente#perfil");
    await page.getByRole("button", { name: "Remover foto" }).click();
    await expect(page.getByText("Foto removida.")).toBeVisible();
    await expect(page.locator(".pnl-top img")).toHaveCount(0);
  });
});
