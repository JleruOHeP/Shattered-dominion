import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { replay } from "../packages/game-engine/index.ts";
for (const width of [360, 1280])
  for (const free of [false, true]) {
    test("match " + width + " " + free, async ({ browser }) => {
      test.setTimeout(120000);
      const page = await browser.newPage({
        viewport: { width, height: 800 },
        hasTouch: true,
      });
      page.setDefaultTimeout(8000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      // Shorten presentation-only pauses in automated runs.
      await page.addInitScript(() => {
        const original = window.setTimeout.bind(window);
        window.setTimeout = ((
          fn: TimerHandler,
          ms?: number,
          ...args: unknown[]
        ) =>
          original(
            fn,
            [850, 420, 320].includes(ms ?? 0) ? 50 : ms,
            ...args,
          )) as typeof window.setTimeout;
      });
      await page.goto("/?seed=42" + (free ? "&research=B" : ""));
      async function check() {
        expect(
          await page.evaluate(() => document.body.scrollWidth <= innerWidth),
        ).toBe(true);
        expect(errors).toEqual([]);
      }
      await check();
      const unit = page.locator(".unit").first();
      await unit.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByText(/Pick 1 of 12/i)).toBeVisible();
      await page.locator(".leaderHint summary").hover();
      await expect(page.locator(".leaderHint div")).toBeVisible();
      // Move away from the expandable hint before locating cards.
      await expect(page.locator(".preference")).toHaveCount(0);
      await page.mouse.move(0, 0);
      for (let i = 0; i < 12; i++) {
        await expect(
          page.getByText(new RegExp("Pick " + (i + 1) + " of 12", "i")),
        ).toBeVisible();
        if (i === 0) await unit.tap();
        else await unit.click();
      }
      await expect(page.locator(".primary")).toBeDisabled();
      await check();
      const profile = await page.locator(".preference b").innerText();
      const choices = free
        ? page.locator(".mark")
        : page
            .locator(".mark")
            .filter({ hasText: /· (8|10|12|15|18|20|22) pt/ });
      for (let i = 0; i < (free ? 8 : 3); i++) {
        await choices.nth(i).click();
        await expect(choices.nth(i)).toHaveAttribute("aria-pressed", "true");
      }
      await page.locator(".primary").click();
      await check();
      await expect(
        page.getByRole("heading", { name: "Deploy your squad" }),
      ).toBeVisible();
      for (let i = 0; i < 3; i++) {
        await page.locator(".starter").first().click();
        await expect(page.locator(".vacancy:enabled")).toHaveCount(i + 1);
      }
      await page.getByRole("button", { name: "Begin battle" }).click();
      await check();
      await expect(page.locator(".arena")).toBeVisible();
      await expect(page.locator(".opponentDeck")).toHaveCount(0);
      const result = page.getByText("Export replay");
      let attacked = false,
        filled = false;
      for (let n = 0; n < 150; n++) {
        const available = page.locator('.fighter[data-seat="0"]:enabled');
        await result
          .or(available)
          .or(page.locator('[data-action="end"]'))
          .first()
          .waitFor({ timeout: 10000 });
        if (await result.count()) break;
        await check();
        const bench = page.locator(".bench .fighter:enabled");
        if (await bench.count()) {
          await bench.first().click();
          filled = true;
          await page.locator(".valid").first().click();
        } else {
          const ready = available.filter({ hasText: "Ready" });
          if (await ready.count()) await ready.first().click();
          const attack = page.locator('[data-action="attack"]:enabled');
          if (await attack.count()) {
            await attack.click();
            if (!attacked) {
              await expect(page.locator(".confirm")).toBeDisabled();
              await page.getByText("Cancel").tap();
              await ready.first().click();
              await attack.click();
            }
            await page.locator(".valid").first().click();
            attacked = true;
          } else await page.locator('[data-action="end"]').click();
        }
        await page.locator(".confirm").click();
      }
      expect(attacked).toBe(true);
      if (free) expect(filled).toBe(true);
      await check();
      const download = page.waitForEvent("download");
      await result.click();
      const log = JSON.parse(
        readFileSync(await (await download).path(), "utf8"),
      );
      const played = replay(log);
      expect(played.history).toEqual(log.history);
      if (!("botLine" in played)) throw Error("Unexpected replay");
      await page.getByText(/View opponent’s deck/).click();
      expect(log.profiles[log.opponent]).toBe(profile);
      await expect(page.locator(".opponentDeck .preference b")).toHaveText(
        profile,
      );
      const deck = page.locator(".deckUnit");
      await expect(deck).toHaveCount(played.botLine.length);
      for (const [i, c] of played.botLine.entries()) {
        await expect(deck.nth(i)).toContainText(c.name);
        await expect(deck.nth(i)).toContainText(c.points + " pt");
      }
      await check();
      expect(log.free).toBe(free);
      await page.getByText(/Draft again/).click();
      await expect(page.locator(".leaders")).toBeVisible();
      await page.close();
    });
  }
