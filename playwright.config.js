/** @type {import('@playwright/test').PlaywrightTestConfig} */
const config = {
  use: {
    baseURL: 'http://localhost:8000',
    headless: false,
    viewport: { width: 1280, height: 720 },
    actionTimeout: 5000,
    navigationTimeout: 10000,
  },
  testDir: 'tests',
  webServer: {
    command: 'node mcp-server.js',
    port: 8000,
    timeout: 120000,
    reuseExistingServer: !process.env.CI,
  }
};
module.exports = config;
