// Testes ponta a ponta do Gabaritô: rodam o app de verdade num iPhone simulado.
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: 'http://localhost:8765',
    ...devices['iPhone 15'],
    browserName: 'chromium',
    trace: 'off',
    reducedMotion: 'reduce', // sem animações: cliques estáveis e testes mais rápidos
  },
  webServer: {
    command: 'python3 -m http.server 8765',
    url: 'http://localhost:8765',
    reuseExistingServer: !process.env.CI,
    stderr: 'ignore',
  },
});
