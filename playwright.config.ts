import { defineConfig, devices } from "@playwright/test";

/**
 * Testes ponta a ponta (E2E) do site.
 *
 * Rodam contra o build de produção (`next build` + `next start`) sem chaves
 * de Supabase/Asaas e com NEXT_PUBLIC_DEMO_MODE=true, ou seja, em "Modo
 * Demonstração". Assim nenhum teste grava dados reais.
 *
 * Local:  npm run test:e2e        (constrói e sobe o site sozinho)
 * Rápido: PW_SKIP_BUILD=1 npm run test:e2e   (reaproveita o último build)
 */
const PORT = Number(process.env.PORT ?? 3100);
const baseURL = process.env.E2E_BASE_URL ?? `http://127.0.0.1:${PORT}`;
const skipBuild = process.env.PW_SKIP_BUILD === "1";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never" }], ["list"]]
    : [["list"], ["html", { open: "never" }]],
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    locale: "pt-BR",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // Opcional: usar um Chromium já instalado na máquina em vez de baixar um.
    ...(process.env.PW_CHROMIUM_PATH
      ? { launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } }
      : {}),
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "celular",
      use: { ...devices["Pixel 7"] },
      // No celular basta o que muda de verdade: menu, formulários e chatbot.
      grepInvert: /@somente-desktop/,
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: skipBuild
          ? `npx next start -p ${PORT}`
          : `npm run build && npx next start -p ${PORT}`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 240_000,
        stdout: "ignore",
        stderr: "pipe",
        // Liga a demonstração local da Área do Paciente (dados fictícios no
        // navegador). Sem isso, sem Supabase, a área mostra "em manutenção".
        env: { NEXT_PUBLIC_DEMO_MODE: "true" },
      },
});
