import { expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/** Regras WCAG 2.1 nível A e AA (o padrão exigido pela LBI e pelo eMAG). */
export const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/**
 * Rola a página inteira devagar para disparar as animações de entrada
 * (elementos que surgem ao rolar) antes de medir contraste com o axe.
 */
export async function revealWholePage(page: Page) {
  await page.evaluate(async () => {
    const step = Math.max(300, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, 0);
  });
  // Espera as transições de opacidade terminarem.
  await page.waitForTimeout(900);
}

/**
 * Roda o axe-core e falha o teste se houver qualquer violação WCAG A/AA,
 * listando o que precisa ser corrigido de forma legível no relatório.
 */
export async function expectNoA11yViolations(
  page: Page,
  options: { include?: string; exclude?: string[] } = {}
) {
  let builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  if (options.include) builder = builder.include(options.include);
  for (const sel of options.exclude ?? []) builder = builder.exclude(sel);

  const results = await builder.analyze();
  const readable = results.violations.map((v) => ({
    regra: v.id,
    impacto: v.impact,
    ajuda: v.help,
    elementos: v.nodes.slice(0, 5).map((n) => ({
      alvo: n.target.join(" "),
      motivo: (n.failureSummary ?? "").split("\n").slice(1).join(" ").trim(),
    })),
  }));
  expect(readable, "Violações de acessibilidade (axe-core)").toEqual([]);
}

/** Header do site (menu principal). */
export function header(page: Page) {
  return page.getByRole("banner");
}
