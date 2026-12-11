import { expect, test } from "@playwright/test";
import { revealWholePage } from "./helpers";

const PAGINAS = ["/", "/quem-sou-eu", "/materiais", "/contato", "/inscricao", "/entrar", "/privacidade", "/paciente"];

test.describe("Layout sem rolagem lateral", () => {
  for (const caminho of PAGINAS) {
    test(`${caminho} cabe na largura da tela e o chatbot fica visível`, async ({ page }) => {
      await page.goto(caminho);
      await revealWholePage(page);

      // Nada pode alargar a página (ex.: animações que entram pela lateral).
      const { larguraTela, larguraConteudo } = await page.evaluate(() => ({
        larguraTela: document.documentElement.clientWidth,
        larguraConteudo: document.documentElement.scrollWidth,
      }));
      expect(larguraConteudo, "a página está mais larga que a tela").toBeLessThanOrEqual(larguraTela);

      // O botão flutuante do chatbot precisa estar inteiro dentro da tela.
      await expect(page.getByRole("button", { name: "Tire suas dúvidas" })).toBeInViewport({ ratio: 1 });
    });
  }
});
