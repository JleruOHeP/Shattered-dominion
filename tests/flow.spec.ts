import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { record, replay } from "../packages/game-engine/index.ts";
for (const width of [360, 1280])
  for (const free of [false, true]) {
    test("match " + width + " " + free, async ({ browser }) => {
      test.setTimeout(65000);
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
      await page.locator(".leaderHint summary").hover();
      await expect(page.locator(".leaderHint .stats")).toBeVisible();
      for (let i = 0; i < 14; i++) await unit.tap();
      await expect(page.locator(".primary")).toBeDisabled();
      await check();
      for (let i = 0; i < (free ? 7 : 2); i++) await unit.tap();
      await page.locator(".primary").tap();
      await expect(page.locator(".vacancy")).toHaveCount(3);
      let rounds = 0;
      let destroyed = false;
      while (!(await page.getByText("Export replay").count())) {
        await check();
        if (await page.locator(".offer").count()) {
          await page.locator(".offer").last().tap();
          await page.locator(".vacancy").last().tap();
        } else {
          expect(rounds).toBeLessThan(20);
          await page
            .locator(".mode")
            .nth(rounds++ % 3)
            .tap();
          await expect(page.locator(".damage").first()).toBeVisible();
          destroyed ||= (await page.locator(".destroyed").count()) > 0;
          await expect(page.locator(".damage")).toHaveCount(0);
        }
      }
      expect(destroyed).toBeTruthy();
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
