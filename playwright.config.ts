import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/flow.spec.ts",
  webServer: {
    command: process.env.STATIC_BUILD
      ? "python3 -m http.server 5173 --bind 127.0.0.1 --directory apps/web/dist"
      : "npm run dev -- --bypass-lock --host 127.0.0.1",
    url: "http://127.0.0.1:5173",
  },
  use: {
    baseURL: "http://127.0.0.1:5173",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
});
