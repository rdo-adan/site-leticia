import { expect, test } from "@playwright/test";

test.describe("Formulário de contato (captura de lead)", () => {
  test("exige o consentimento LGPD antes de enviar", async ({ page }) => {
    await page.goto("/contato");
    await page.getByLabel("Nome completo *").fill("Paciente Teste");
    await page.getByLabel("E-mail *").fill("teste@exemplo.com");
    await page.getByLabel("Mensagem *").fill("Gostaria de saber mais sobre o LC30.");
    await page.getByRole("button", { name: "Enviar mensagem" }).click();

    await expect(
      page.getByRole("alert").filter({ hasText: "aceite o consentimento LGPD" })
    ).toBeVisible();
    await expect(page.getByText("Mensagem registrada com sucesso!")).toHaveCount(0);
  });

  test("navegador bloqueia e-mail inválido", async ({ page }) => {
    await page.goto("/contato");
    await page.getByLabel("Nome completo *").fill("Paciente Teste");
    const email = page.getByLabel("E-mail *");
    await email.fill("email-sem-arroba");
    await page.getByLabel("Mensagem *").fill("Mensagem de teste.");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Enviar mensagem" }).click();

    expect(await email.evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(false);
    await expect(page.getByText("Mensagem registrada com sucesso!")).toHaveCount(0);
  });

  test("envia com sucesso e oferece o WhatsApp com o resumo", async ({ page }) => {
    await page.goto("/contato");
    await page.getByLabel("Nome completo *").fill("Paciente Teste");
    await page.getByLabel("E-mail *").fill("teste@exemplo.com");
    await page.getByLabel("WhatsApp com DDD").fill("(91) 99999-0000");
    await page.getByLabel("Mensagem *").fill("Gostaria de saber mais sobre o LC30.");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Enviar mensagem" }).click();

    await expect(page.getByText("Mensagem registrada com sucesso!")).toBeVisible();
    const whatsapp = page.getByRole("link", { name: /Enviar também pelo WhatsApp/ });
    await expect(whatsapp).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=/);
    await expect(whatsapp).toHaveAttribute("href", /Paciente(%20|\+)Teste/);
  });
});

test.describe("Inscrição", () => {
  test("mostra erro de CPF inválido e aceita CPF válido", async ({ page }) => {
    await page.goto("/inscricao");
    const cpf = page.getByLabel(/CPF/);
    await cpf.fill("111.111.111-11");
    await cpf.blur();
    await expect(page.getByText("CPF inválido — verifique os 11 dígitos.")).toBeVisible();

    // CPF de teste válido (gerado só para testes, não pertence a ninguém).
    await cpf.fill("529.982.247-25");
    await cpf.blur();
    await expect(page.getByText("CPF inválido — verifique os 11 dígitos.")).toHaveCount(0);
  });

  test("aplica um cupom válido e mostra o desconto", async ({ page }) => {
    await page.goto("/inscricao");
    await page.getByRole("textbox", { name: "Tem cupom de desconto?" }).fill("TESTE10");
    await page.getByRole("button", { name: "Aplicar" }).click();
    await expect(page.getByText("Cupom TESTE10 aplicado!")).toBeVisible();
  });

  test("não sugere códigos de cupom", async ({ page }) => {
    await page.goto("/inscricao");
    await expect(page.getByRole("textbox", { name: "Tem cupom de desconto?" })).toHaveAttribute(
      "placeholder",
      "Digite seu cupom"
    );
  });

  test("recusa cupom inexistente", async ({ page }) => {
    await page.goto("/inscricao");
    await page.getByRole("textbox", { name: "Tem cupom de desconto?" }).fill("NAOEXISTE");
    await page.getByRole("button", { name: "Aplicar" }).click();
    await expect(page.getByText("Cupom não encontrado ou expirado.")).toBeVisible();
  });
});
