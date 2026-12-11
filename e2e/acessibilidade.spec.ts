import { expect, test } from "@playwright/test";
import { expectNoA11yViolations, header, revealWholePage } from "./helpers";

/**
 * Verificação automática de acessibilidade (WCAG 2.1 A/AA) com axe-core.
 * Cobre cada página e também os estados abertos: menu do celular, chatbot,
 * janela de download de material e as abas da Área do Paciente.
 */
const PAGINAS = [
  { nome: "Início", caminho: "/" },
  { nome: "Quem sou eu", caminho: "/quem-sou-eu" },
  { nome: "Materiais", caminho: "/materiais" },
  { nome: "Contato", caminho: "/contato" },
  { nome: "Inscrição", caminho: "/inscricao" },
  { nome: "Login", caminho: "/entrar" },
  { nome: "Privacidade", caminho: "/privacidade" },
  { nome: "Área do Paciente", caminho: "/paciente" },
];

test.describe("Acessibilidade (axe)", () => {
  for (const { nome, caminho } of PAGINAS) {
    test(`página ${nome} sem violações`, async ({ page }) => {
      await page.goto(caminho);
      await revealWholePage(page);
      await expectNoA11yViolations(page);
    });
  }

  test("menu do celular aberto", async ({ page, isMobile }) => {
    test.skip(!isMobile, "Só existe no celular");
    await page.goto("/");
    await header(page).getByRole("button", { name: "Abrir menu" }).click();
    await expect(header(page).getByRole("link", { name: "Login", exact: true })).toBeInViewport();
    await expectNoA11yViolations(page, { include: "header" });
  });

  test("chatbot aberto", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Tire suas dúvidas" }).click();
    const chat = page.getByRole("dialog", { name: "Assistente · Dra. Letícia" });
    await expect(chat).toBeVisible();
    await chat.getByRole("button", { name: "1. Qual plano é ideal para mim?" }).click();
    await expectNoA11yViolations(page, { include: '[role="dialog"]' });
  });

  test("janela de download de material (formulário e PDF liberado)", async ({ page }) => {
    await page.goto("/materiais");
    await page.getByRole("button", { name: "Baixar PDF gratuito" }).first().click();
    const modal = page.getByRole("dialog");
    await expect(modal).toBeVisible();
    await expectNoA11yViolations(page, { include: '[role="dialog"]' });

    await modal.getByLabel("Nome completo *").fill("Paciente Teste");
    await modal.getByLabel("E-mail *").fill("teste@exemplo.com");
    await modal.getByRole("checkbox").check();
    await modal.getByRole("button", { name: "Liberar PDF agora" }).click();
    await expect(modal.getByText("PDF liberado com sucesso")).toBeVisible();
    await expectNoA11yViolations(page, { include: '[role="dialog"]' });
  });

  for (const aba of ["Questionário", "Dieta & Compras", "Faturas", "Agenda"]) {
    test(`Área do Paciente: aba ${aba}`, async ({ page }) => {
      await page.goto("/paciente");
      await page.getByRole("button", { name: aba, exact: true }).click();
      await page.waitForTimeout(400);
      await revealWholePage(page);
      await expectNoA11yViolations(page);
    });
  }
});
