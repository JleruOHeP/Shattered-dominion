import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { record, replay } from "../packages/game-engine/index.ts";
for (const width of [360, 1280])
  for (const free of [false, true]) {
    test("match " + width + " " + free, async ({ browser }) => {
      const page = await browser.newPage({
        viewport: { width, height: 800 },
        hasTouch: true,
      });
      await page.goto("/?seed=42" + (free ? "&research=B" : ""));
      async function check() {
        expect(
          await page.evaluate(() => document.body.scrollWidth <= innerWidth),
        ).toBe(true);
      }
      const unit = page.locator(".unit").first();
      await check();
      await expect(page.locator(".unit")).toHaveCount(3);
      await unit.focus();
      await page.keyboard.press("Enter");
      await check();
      await expect(page.locator(".mark")).toHaveCount(0);
      await expect(page.getByText(/Pick 1 of 14/)).toBeVisible();
      for (let i = 0; i < 14; i++) await unit.tap();
      await expect(page.locator(".primary")).toBeDisabled();
      await check();
      for (let i = 0; i < (free ? 7 : 2); i++) await unit.tap();
      await page
        .getByLabel(/Move up/)
        .last()
        .tap();
      await page.locator(".primary").tap();
      await expect(page.locator(".mode")).toHaveCount(3);
      for (let i = 0; i < 20 && (await page.locator(".mode").count()); i++) {
        await check();
        await page
          .locator(".mode")
          .nth(i % 3)
          .tap();
      }
      await check();
      const download = page.waitForEvent("download");
      await page.getByText("Export replay").click();
      const log = JSON.parse(
        readFileSync(await (await download).path(), "utf8"),
      );
      expect(record(replay(log)).history).toEqual(log.history);
      expect(log.free).toBe(free);
      await page.getByText(/Draft again/).tap();
      await expect(page.locator(".leaders")).toBeVisible();
      await expect(page.getByText(/UNCAPPED/)).toHaveCount(0);
      await page.close();
    });
  }
