import { expect, test } from "@playwright/test";

test.describe("Chatbot de ajuda", () => {
  test("abre, responde por tema, reinicia e fecha", async ({ page }) => {
    await page.goto("/");
    const abrir = page.getByRole("button", { name: "Tire suas dúvidas" });
    await expect(abrir).toHaveAttribute("aria-expanded", "false");
    await abrir.click();

    const chat = page.getByRole("dialog", { name: "Assistente · Dra. Letícia" });
    await expect(chat).toBeVisible();
    await expect(chat).toContainText("Escolha o tema abaixo");

    // Pergunta sobre planos: deve sugerir os três planos.
    await chat.getByRole("button", { name: "1. Qual plano é ideal para mim?" }).click();
    await expect(chat.getByRole("button", { name: /Start Nutri · R\$ 100/ })).toBeVisible();
    await expect(chat.getByRole("button", { name: /LC30 · R\$ 200/ })).toBeVisible();

    // Reiniciar volta para a lista de temas.
    await chat.getByRole("button", { name: "Reiniciar conversa" }).click();
    await expect(chat.getByRole("button", { name: "1. Qual plano é ideal para mim?" })).toBeVisible();

    // O rodapé leva ao WhatsApp em nova aba, com segurança.
    const whatsapp = chat.getByRole("link", { name: /WhatsApp Business/ });
    await expect(whatsapp).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=/);
    await expect(whatsapp).toHaveAttribute("target", "_blank");
    await expect(whatsapp).toHaveAttribute("rel", /noopener/);

    await chat.getByRole("button", { name: "Fechar assistente" }).first().click();
    await expect(chat).toBeHidden();
  });

  test("leva até a página de materiais gratuitos", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Tire suas dúvidas" }).click();
    const chat = page.getByRole("dialog", { name: "Assistente · Dra. Letícia" });

    await chat.getByRole("button", { name: "7. Materiais e guias gratuitos em PDF" }).click();
    await expect(chat).toContainText("3 guias gratuitos");
    await chat.getByRole("link", { name: "Baixar PDFs gratuitos agora" }).click();

    await expect(page).toHaveURL(/\/materiais\/?$/);
    // Ao seguir um link interno, o chat fecha sozinho.
    await expect(chat).toBeHidden();
  });
});
