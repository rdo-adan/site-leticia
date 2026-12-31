import { expect, test } from "@playwright/test";
import { expectNoA11yViolations } from "./helpers";

/** Painel da nutricionista, com a sessão de demonstração (dados fictícios). */
test.beforeEach(async ({ page }) => {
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
});

const SECTIONS = [
  ["pacientes", "Pacientes"],
  ["dieta", "Dieta e chat com o paciente"],
  ["acompanhamento", "Acompanhamento"],
  ["agenda", "Agenda e regras"],
  ["consultas-avulsas", "Consultas avulsas"],
  ["contatos", "Contatos do site"],
  ["documentos", "Documentos timbrados"],
  ["financeiro", "Financeiro"],
  ["cupons", "Cupons de desconto"],
  ["materiais", "Materiais e loja"],
  ["noticias", "Notícias e home"],
  ["conta", "Minha conta"],
] as const;

test("todas as seções abrem pelo endereço e cabem na tela", async ({ page }) => {
  await page.goto("/admin");
  for (const [slug, title] of SECTIONS) {
    await page.goto(`/admin#${slug}`);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    // O painel corta o que passa da borda, então a medida é feita dentro dele também.
    const overflow = await page.evaluate(() => {
      const panel = document.querySelector(".pnl-panel")!;
      return Math.max(
        document.documentElement.scrollWidth - window.innerWidth,
        panel.scrollWidth - panel.clientWidth
      );
    });
    expect(overflow, `rolagem lateral em ${slug}`).toBeLessThanOrEqual(0);
  }
});

test("a barra lateral troca de seção e o botão voltar funciona", async ({ page, isMobile }) => {
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Pacientes" })).toBeVisible();
  // O menu e o rodapé do site público não aparecem no painel.
  await expect(page.getByRole("banner")).toBeHidden();

  const nav = page.getByRole("navigation", { name: "Seções do painel" });
  if (isMobile) {
    await expect(nav).toBeHidden();
    await page.getByRole("button", { name: "Abrir menu" }).click();
  }
  await nav.getByRole("button", { name: /Financeiro/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Financeiro" })).toBeVisible();
  await expect(page).toHaveURL(/#financeiro$/);
  if (isMobile) await expect(nav).toBeHidden();

  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Pacientes" })).toBeVisible();
});

test("no celular o menu fecha com Esc e devolve o foco", async ({ page, isMobile }) => {
  test.skip(!isMobile, "gaveta só existe em telas pequenas");
  await page.goto("/admin");
  const openMenu = page.getByRole("button", { name: "Abrir menu" });
  await openMenu.click();
  await expect(page.getByRole("button", { name: "Fechar menu" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("navigation", { name: "Seções do painel" })).toBeHidden();
  await expect(openMenu).toBeFocused();
});

test("a busca leva ao paciente e o botão Dieta abre a dieta dele", async ({ page }) => {
  await page.goto("/admin#cupons");
  const search = page.getByRole("combobox", { name: "Buscar pacientes e seções" });
  await expect(search).toBeVisible();
  await expect(async () => {
    await page.keyboard.press("Control+k");
    await expect(search).toBeFocused({ timeout: 500 });
  }).toPass();
  await search.fill("mariana");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Pacientes" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Mariana Silva" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Rafael Costa" })).toHaveCount(0);

  await page.getByRole("button", { name: "Dieta", exact: true }).click();
  await expect(page.getByRole("combobox").filter({ hasText: "Mariana Silva" })).toHaveValue(
    "DEMO-LC30-02"
  );
});

test("moldura do painel sem violações de acessibilidade", async ({ page, isMobile }) => {
  await page.goto("/admin#financeiro");
  await expect(page.getByRole("heading", { level: 1, name: "Financeiro" })).toBeVisible();
  await page.waitForTimeout(1200);
  await expectNoA11yViolations(page, { include: ".pnl-top" });
  if (isMobile) await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.waitForTimeout(500);
  await expectNoA11yViolations(page, { include: ".pnl-sidebar" });
});

test("qualquer cor escolhida no painel aparece no site", async ({ page }) => {
  // Notícia com fundo livre (código da cor).
  await page.goto("/admin#noticias");
  await page.getByPlaceholder(/Novo E-book/).fill("Novidade colorida");
  await page.getByPlaceholder(/Resumo atrativo/).fill("Teste de cor livre");
  await page.getByRole("button", { name: "Escolher cor" }).click();
  await page.getByLabel("Código da cor").fill("#3366cc");
  await page.getByRole("button", { name: /Publicar/ }).first().click();
  await expect(page.getByText(/"Novidade colorida" publicada/)).toBeVisible();

  // Faixa de aviso: arrastar no quadro de tons também muda a cor.
  await page.goto("/admin#conta");
  await page.getByLabel("Ativa", { exact: true }).check();
  await page.getByRole("button", { name: "Escolher cor" }).click();
  const code = page.getByLabel("Código da cor");
  const before = await code.inputValue();
  await page.getByRole("slider", { name: "Color" }).click({ position: { x: 40, y: 40 } });
  await expect(code).not.toHaveValue(before);
  await code.fill("#ffee00");
  // Texto claro sobre amarelo: o painel avisa e corrige.
  await page.getByRole("button", { name: "Ajustar texto" }).click();
  await expect(page.getByRole("button", { name: "Ajustar texto" })).toHaveCount(0);
  await page.getByRole("button", { name: "Salvar Customizações" }).click();

  await page.goto("/");
  await expect(page.getByRole("link", { name: "Garantir vaga" })).toBeVisible();
  const colors = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("[style*='background-color']")].map(
      (el) => getComputedStyle(el).backgroundColor
    )
  );
  expect(colors).toContain("rgb(255, 238, 0)");
  await page.getByText("Novidade colorida").first().click();
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("#novidades article")].map(
          (el) => getComputedStyle(el).backgroundColor
        )
      )
    )
    .toContain("rgb(51, 102, 204)");
});
