import { expect, test } from "@playwright/test";

const SAVE_KEY = "yunshui-xiuxian-save-v1";
const APP_URL = "http://127.0.0.1:5173";

test("Phase 2 dungeon battle, rewards, inventory save, and mobile layout", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto(APP_URL);
  await page.evaluate((saveKey) => window.localStorage.removeItem(saveKey), SAVE_KEY);
  await page.reload();

  await expect(page.getByTestId("app-root")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "云水问道" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "云水散人" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "静修典籍" })).toBeVisible();

  await page.getByTestId("tab-cave").click();
  await expect(page.getByRole("heading", { name: "聚灵阵" })).toBeVisible();
  await page.getByTestId("tab-dungeon").click();
  await expect(page.getByRole("heading", { name: "秘境挑战" })).toBeVisible();
  await page.getByTestId("tab-inventory").click();
  await expect(page.getByRole("heading", { name: "秘境材料" })).toBeVisible();

  const initialSave = await readSave(page);
  expect(initialSave.version).toBe(12);
  expect(initialSave.inventory.materials.spirit_grass).toBeGreaterThanOrEqual(0);

  await page.getByTestId("tab-dungeon").click();
  await page.getByTestId("dungeon-challenge-qingyun_outskirts_1_1").click();
  await expect(page.getByRole("status")).toContainText(/开始挑战青云山外围/);
  await expect(page.getByTestId("battle-log")).toContainText(/第 1 回合/, { timeout: 3000 });

  await page.getByTestId("quick-settle-battle").click();
  await expect(page.getByTestId("battle-reward")).toContainText(/灵石/);
  await expect(page.getByTestId("battle-reward")).toContainText(/灵草/);

  await page.waitForFunction(
    ({ saveKey, initialSpiritStones }) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return save.inventory?.materials?.spirit_grass > 0 && save.player?.spiritStones > initialSpiritStones;
    },
    { saveKey: SAVE_KEY, initialSpiritStones: initialSave.player.spiritStones },
  );

  const battleSave = await readSave(page);
  expect(battleSave.dungeon.lastDungeonId).toBe("qingyun_outskirts_1_1");
  expect(battleSave.dungeon.lastResult).toBe("victory");
  expect(battleSave.dungeon.totalWins).toBe(1);
  expect(battleSave.dungeonProgress.clearedStages).toContain("qingyun_outskirts_1_1");
  expect(battleSave.inventory.materials.spirit_grass).toBeGreaterThan(0);

  await page.reload();
  await page.getByTestId("tab-inventory").click();
  const restoredSave = await readSave(page);
  expect(restoredSave.player.spiritStones).toBeGreaterThan(initialSave.player.spiritStones);
  expect(restoredSave.inventory.materials.spirit_grass).toBeGreaterThanOrEqual(
    battleSave.inventory.materials.spirit_grass,
  );
  await expect(page.getByTestId("inventory-item-spirit_grass")).toContainText(
    battleSave.inventory.materials.spirit_grass.toFixed(1),
  );

  await page.screenshot({ path: ".logs/phase-2-playwright-desktop.png", fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByTestId("app-root")).toBeVisible();
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
  await page.screenshot({ path: ".logs/phase-2-playwright-mobile.png", fullPage: true });

  expect(pageErrors).toEqual([]);
});

async function readSave(page) {
  return page.evaluate((saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}"), SAVE_KEY);
}
