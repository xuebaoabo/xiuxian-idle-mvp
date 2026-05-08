import { expect, test } from "@playwright/test";

const SAVE_KEY = "yunshui-xiuxian-save-v1";
const APP_URL = "http://127.0.0.1:5173";

test("Phase 1.5 main loop, save restore, offline reward, and mobile width", async ({ page }) => {
  await page.goto(APP_URL);
  await page.evaluate((saveKey) => window.localStorage.removeItem(saveKey), SAVE_KEY);
  await page.reload();

  await expect(page.getByTestId("app-root")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "云水问道" })).toBeVisible();
  await expect(page.getByTestId("tab-cultivation")).toBeVisible();

  const initialSave = await readSave(page);
  await page.waitForTimeout(2500);
  const cultivatedSave = await readSave(page);
  expect(cultivatedSave.player.cultivation).toBeGreaterThan(initialSave.player.cultivation);

  await page.getByTestId("technique-upgrade-still_mind").click();
  await expect(page.getByRole("status")).toContainText(/静心诀提升至 1 层/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").techniques?.still_mind === 1,
    SAVE_KEY,
  );

  await page.getByTestId("tab-cave").click();
  await expect(page.getByRole("heading", { name: "洞府经营" })).toBeVisible();
  await page.getByTestId("gathering-array-upgrade").click();
  await expect(page.getByRole("status")).toContainText(/聚灵阵提升至 2 阶/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").cave?.gatheringArrayLevel === 2,
    SAVE_KEY,
  );

  const stoneBeforeWait = (await readSave(page)).player.spiritStones;
  await page.waitForTimeout(6500);
  const stoneAfterWait = (await readSave(page)).player.spiritStones;
  expect(stoneAfterWait).toBeGreaterThan(stoneBeforeWait);

  await page.reload();
  const restoredSave = await readSave(page);
  expect(restoredSave.techniques.still_mind).toBe(1);
  expect(restoredSave.cave.gatheringArrayLevel).toBe(2);

  await page.evaluate((saveKey) => {
    const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
    save.lastSavedAt = Date.now() - 2 * 60 * 60 * 1000;
    window.localStorage.setItem(saveKey, JSON.stringify(save));
  }, SAVE_KEY);
  const beforeOfflineSave = await readSave(page);
  await page.reload();
  await expect(page.getByRole("status")).toContainText(/离线修炼/);
  const afterOfflineSave = await readSave(page);
  expect(afterOfflineSave.player.cultivation).toBeGreaterThan(beforeOfflineSave.player.cultivation);
  expect(afterOfflineSave.player.spiritStones).toBeGreaterThan(beforeOfflineSave.player.spiritStones);

  await page.screenshot({ path: ".logs/phase-1-5-playwright-desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByTestId("app-root")).toBeVisible();
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
  await page.screenshot({ path: ".logs/phase-1-5-playwright-mobile.png", fullPage: true });
});

async function readSave(page) {
  return page.evaluate((saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}"), SAVE_KEY);
}
