import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test.describe("Materiais: captura de lead e download do PDF", () => {
  test("libera e baixa um PDF válido depois do cadastro", async ({ page }) => {
    await page.goto("/materiais");

    await page.getByRole("button", { name: "Baixar PDF gratuito" }).first().click();
    const modal = page.getByRole("dialog");
    await expect(modal).toBeVisible();
    await expect(modal).toContainText("Download gratuito em PDF");

    // Sem marcar o consentimento LGPD o PDF não é liberado.
    await modal.getByLabel("Nome completo *").fill("Paciente Teste");
    await modal.getByLabel("E-mail *").fill("teste@exemplo.com");
    await modal.getByRole("button", { name: "Liberar PDF agora" }).click();
    await expect(modal.getByRole("alert")).toContainText("aceite o termo de privacidade");

    await modal.getByRole("checkbox").check();
    await modal.getByRole("button", { name: "Liberar PDF agora" }).click();
    await expect(modal.getByText("PDF liberado com sucesso")).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      modal.getByRole("button", { name: "Baixar arquivo PDF completo (.pdf)" }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/-dra-leticia-cabeca\.pdf$/);

    const bytes = await readFile(await download.path());
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    expect(bytes.length).toBeGreaterThan(5_000);
  });

  test("material liberado continua liberado ao voltar", async ({ page }) => {
    await page.goto("/materiais");
    await page.getByRole("button", { name: "Baixar PDF gratuito" }).first().click();
    const modal = page.getByRole("dialog");
    await modal.getByLabel("Nome completo *").fill("Paciente Teste");
    await modal.getByLabel("E-mail *").fill("teste@exemplo.com");
    await modal.getByRole("checkbox").check();
    await modal.getByRole("button", { name: "Liberar PDF agora" }).click();
    await expect(modal.getByText("PDF liberado com sucesso")).toBeVisible();

    // Fecha com Esc.
    await page.keyboard.press("Escape");
    await expect(modal).toBeHidden();

    await page.reload();
    await page.getByRole("button", { name: "Abrir / Baixar PDF" }).first().click();
    await expect(page.getByRole("dialog").getByText("PDF liberado com sucesso")).toBeVisible();
  });

  test("filtros mostram só gratuitos ou só exclusivos", async ({ page }) => {
    await page.goto("/materiais");
    const gratuitos = page.getByRole("button", { name: "Baixar PDF gratuito" });
    const exclusivos = page.getByRole("link", { name: /Disponível na Área do Paciente/ });

    await page.getByRole("tab", { name: "Gratuitos (PDF)" }).click();
    await expect(gratuitos.first()).toBeVisible();
    await expect(exclusivos).toHaveCount(0);

    await page.getByRole("tab", { name: /pacientes/i }).click();
    await expect(exclusivos.first()).toBeVisible();
    await expect(gratuitos).toHaveCount(0);
  });
});
