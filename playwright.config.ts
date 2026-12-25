import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/flow.spec.ts",
  webServer: {
    command: "npm run dev -- --bypass-lock --host 127.0.0.1",
    url: "http://127.0.0.1:5173",
  },
  use: {
    baseURL: "http://127.0.0.1:5173",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
});
