import { expect, test } from "@playwright/test";
import { header } from "./helpers";

test.describe("Menu de navegação", () => {
  test("links do menu levam às páginas certas @somente-desktop", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "O menu de computador só aparece em telas largas");
    await page.goto("/");
    const nav = header(page).getByRole("navigation", { name: "Main navigation" });

    const destinos = [
      { link: "Quem sou eu", url: /\/quem-sou-eu\/?$/, titulo: /Letícia/ },
      { link: "Materiais", url: /\/materiais\/?$/, titulo: /PDF|Materiais|guias/i },
      { link: "Contato", url: /\/contato\/?$/, titulo: /./ },
    ];
    for (const d of destinos) {
      await nav.getByRole("link", { name: d.link, exact: true }).click();
      await expect(page).toHaveURL(d.url);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(d.titulo);
    }

    await nav.getByRole("link", { name: "Inscrever-se" }).click();
    await expect(page).toHaveURL(/\/inscricao\/?/);

    await nav.getByRole("link", { name: /Paciente/ }).click();
    await expect(page).toHaveURL(/\/paciente\/?$/);

    // O logo sempre volta para a página inicial.
    await header(page).getByRole("link", { name: /Dra\. Letícia Cabeça/ }).click();
    await expect(page).toHaveURL(/\/(#home)?$/);
  });

  test("menu do celular abre, navega e fecha", async ({ page, isMobile }) => {
    test.skip(!isMobile, "Menu sanduíche só existe no celular");
    await page.goto("/");

    const toggle = header(page).getByRole("button", { name: "Abrir menu" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();

    const fechar = header(page).getByRole("button", { name: "Fechar menu" });
    await expect(fechar).toHaveAttribute("aria-expanded", "true");

    const linkMateriais = header(page).getByRole("link", { name: "Materiais", exact: true });
    await expect(linkMateriais).toBeVisible();
    await linkMateriais.click();

    await expect(page).toHaveURL(/\/materiais\/?$/);
    // Ao navegar, o menu fecha sozinho.
    await expect(header(page).getByRole("button", { name: "Abrir menu" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );

    // Botões de inscrição e área do paciente também aparecem no menu.
    await header(page).getByRole("button", { name: "Abrir menu" }).click();
    await expect(header(page).getByRole("button", { name: "Fechar menu" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    const linkPaciente = header(page).getByRole("link", { name: "Área do Paciente" });
    await expect(linkPaciente).toBeInViewport();
    await linkPaciente.click();
    await expect(page).toHaveURL(/\/paciente\/?$/);
  });

  test("troca de idioma muda os textos e fica salva", async ({ page }) => {
    await page.goto("/");
    const idioma = () => header(page).getByRole("group").filter({ visible: true });

    await idioma().getByRole("button", { name: "EN" }).click();
    await expect(idioma().getByRole("button", { name: "EN" })).toHaveAttribute("aria-pressed", "true");
    await expect(idioma()).toHaveAccessibleName("Switch language between Portuguese and English");

    // A escolha fica salva ao recarregar a página.
    await page.reload();
    await expect(idioma().getByRole("button", { name: "EN" })).toHaveAttribute("aria-pressed", "true");

    await idioma().getByRole("button", { name: "ES" }).click();
    await expect(idioma().getByRole("button", { name: "ES" })).toHaveAttribute("aria-pressed", "true");

    await idioma().getByRole("button", { name: "PT" }).click();
    await expect(idioma()).toHaveAccessibleName("Alternar idioma entre Português e Inglês");
  });
});
