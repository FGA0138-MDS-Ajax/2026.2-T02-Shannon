import { defineConfig, devices } from "@playwright/test";

// Testes E2E de sistema: o app web (export estático do Expo) conversando com a
// API real e um Postgres de verdade. Nada de mock: cada teste cria a própria
// conta e faz tudo pela interface, como uma pessoa faria.
//
//   pnpm test:e2e            # sobe API + app e roda os testes
//   pnpm test:e2e --ui       # modo interativo do Playwright
//
// Pré-requisito local: Postgres no ar (`docker compose up -d postgresql` na
// raiz) e `uv` instalado. Veja e2e/README.md.

const API_PORT = Number(process.env.E2E_API_PORT ?? 8100);
const WEB_PORT = Number(process.env.E2E_WEB_PORT ?? 8180);
const API_URL = `http://127.0.0.1:${API_PORT}`;
const WEB_URL = `http://127.0.0.1:${WEB_PORT}`;

export default defineConfig({
  testDir: "./e2e",
  // Cada teste usa uma conta nova, então podem rodar em paralelo
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: WEB_URL,
    // O app é mobile-first: roda como num celular
    ...devices["Pixel 7"],
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [{ name: "mobile-chromium" }],
  webServer: [
    {
      name: "api",
      command: "./e2e/support/start-api.sh",
      url: `${API_URL}/docs`,
      env: { E2E_API_PORT: String(API_PORT) },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      stdout: "ignore",
    },
    {
      name: "web",
      // O export embute a URL da API no bundle (EXPO_PUBLIC_*)
      command: `npx expo export -p web && npx expo serve --port ${WEB_PORT}`,
      url: WEB_URL,
      env: { EXPO_PUBLIC_API_URL: API_URL, CI: "1" },
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
    },
  ],
});
