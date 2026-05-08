import { expect, test } from "@playwright/test";

const SAVE_KEY = "yunshui-xiuxian-save-v1";
const APP_URL = "http://127.0.0.1:5173";

test("Phase 3.5 cave buildings, tabs, herb gains, alchemy discount, and mobile layout", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto(APP_URL);
  await page.evaluate((saveKey) => window.localStorage.removeItem(saveKey), SAVE_KEY);
  await page.reload();

  await expect(page.getByTestId("app-root")).toBeVisible();
  await expect(page.getByTestId("tab-cultivation")).toBeVisible();
  await expect(page.getByTestId("tab-cave")).toBeVisible();
  await expect(page.getByTestId("tab-dungeon")).toBeVisible();
  await expect(page.getByTestId("tab-alchemy")).toBeVisible();
  await expect(page.getByTestId("tab-treasure")).toBeVisible();
  await expect(page.getByTestId("tab-inventory")).toBeVisible();
  await expect(page.getByTestId("tab-logs")).toBeVisible();

  const initialSave = await readSave(page);
  expect(initialSave.version).toBe(12);
  expect(initialSave.cave.herbGardenLevel).toBe(1);
  expect(initialSave.cave.alchemyRoomLevel).toBe(1);
  expect(initialSave.treasures.owned.bamboo_sword.unlocked).toBe(false);

  const herbBeforeWait = initialSave.inventory.materials.spirit_grass;
  await page.waitForTimeout(3500);
  const herbAfterWait = (await readSave(page)).inventory.materials.spirit_grass;
  expect(herbAfterWait).toBeGreaterThan(herbBeforeWait);

  await page.getByTestId("tab-cave").click();
  await expect(page.getByRole("heading", { name: "洞府经营" })).toBeVisible();
  await expect(page.getByTestId("cave-building-herb-garden")).toContainText(/灵草产出/);
  await expect(page.getByTestId("cave-building-alchemy-room")).toContainText(/当前减免/);

  const rateBeforeUpgrade = (await readSave(page)).cave.herbGardenLevel;
  await page.getByTestId("herb-garden-upgrade").click();
  await expect(page.getByRole("status")).toContainText(/药圃升至 2 级/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").cave?.herbGardenLevel === 2,
    SAVE_KEY,
  );
  expect((await readSave(page)).cave.herbGardenLevel).toBeGreaterThan(rateBeforeUpgrade);

  await page.getByTestId("alchemy-room-upgrade").click();
  await expect(page.getByRole("status")).toContainText(/丹房升至 2 级/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").cave?.alchemyRoomLevel === 2,
    SAVE_KEY,
  );

  await seedAlchemyMaterials(page);
  await page.reload();
  await page.getByTestId("tab-alchemy").click();
  await expect(page.getByTestId("craft-pill-qi_gathering_pill")).toBeVisible();
  await expect(page.getByText(/实际消耗：23 灵石/)).toBeVisible();

  const beforeCraft = await readSave(page);
  await page.getByTestId("craft-pill-qi_gathering_pill").click();
  await expect(page.getByRole("status")).toContainText(/丹房减免.*灵石消耗降至 23/);
  await page.waitForFunction(
    (saveKey) =>
      JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").inventory?.pills?.qi_gathering_pill === 1,
    SAVE_KEY,
  );
  const afterCraft = await readSave(page);
  const spentSpiritStones = beforeCraft.player.spiritStones - afterCraft.player.spiritStones;
  expect(spentSpiritStones).toBeGreaterThanOrEqual(22);
  expect(spentSpiritStones).toBeLessThanOrEqual(24);

  await page.reload();
  const restoredSave = await readSave(page);
  expect(restoredSave.cave.herbGardenLevel).toBe(2);
  expect(restoredSave.cave.alchemyRoomLevel).toBe(2);
  expect(restoredSave.inventory.pills.qi_gathering_pill).toBe(1);
  expect(restoredSave.inventory.materials.spirit_grass).toBeGreaterThanOrEqual(7);

  await page.getByTestId("tab-inventory").click();
  await expect(page.getByTestId("inventory-item-spirit_grass")).toContainText(/来源：药圃/);
  await expect(page.getByTestId("inventory-item-cave_stone")).toContainText(/用于大境界突破、药圃、丹房升级/);

  await page.screenshot({ path: ".logs/phase-3-5-playwright-desktop.png", fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByTestId("app-root")).toBeVisible();
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
  await page.screenshot({ path: ".logs/phase-3-5-playwright-mobile.png", fullPage: true });

  expect(pageErrors).toEqual([]);
});

test("Phase 3.5 migrates v4 cave saves to v5 without losing inventory or bonuses", async ({ page }) => {
  await page.goto(APP_URL);
  await page.evaluate((saveKey) => window.localStorage.removeItem(saveKey), SAVE_KEY);
  await page.reload();
  const save = await readSave(page);

  await page.evaluate(
    ({ saveKey, saveData }) => {
      saveData.version = 4;
      saveData.cave = {
        gatheringArrayLevel: 3,
      };
      saveData.inventory.materials = {
        spirit_grass: 8.5,
        beast_bone: 2,
        ancient_scroll: 1,
        cave_stone: 4,
      };
      saveData.inventory.pills.qi_gathering_pill = 2;
      saveData.pillBonuses = {
        hpBonus: 10,
        attackBonus: 3,
        defenseBonus: 3,
      };
      window.localStorage.setItem(saveKey, JSON.stringify(saveData));
    },
    { saveKey: SAVE_KEY, saveData: save },
  );

  await page.reload();
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").version === 12,
    SAVE_KEY,
  );
  const migratedSave = await readSave(page);

  expect(migratedSave.cave.gatheringArrayLevel).toBe(3);
  expect(migratedSave.cave.herbGardenLevel).toBe(1);
  expect(migratedSave.cave.alchemyRoomLevel).toBe(1);
  expect(migratedSave.inventory.materials.spirit_grass).toBeGreaterThanOrEqual(8.5);
  expect(migratedSave.inventory.materials.cave_stone).toBe(4);
  expect(migratedSave.inventory.pills.qi_gathering_pill).toBe(2);
  expect(migratedSave.pillBonuses.hpBonus).toBe(10);
  expect(migratedSave.pillBonuses.attackBonus).toBe(3);
  expect(migratedSave.pillBonuses.defenseBonus).toBe(3);
});

async function seedAlchemyMaterials(page) {
  await page.evaluate((saveKey) => {
    const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
    save.player.spiritStones = 500;
    save.inventory.materials = {
      spirit_grass: 10,
      beast_bone: 4,
      ancient_scroll: 2,
      cave_stone: 3,
    };
    save.inventory.pills = {
      qi_gathering_pill: 0,
      yuan_nourishing_pill: 0,
      body_tempering_pill: 0,
      spirit_condensing_pill: 0,
    };
    save.lastSavedAt = Date.now();
    save.lastActiveAt = Date.now();
    window.localStorage.setItem(saveKey, JSON.stringify(save));
    window.location.reload();
  }, SAVE_KEY);
  await page.waitForLoadState("domcontentloaded");
  await expect(page.getByTestId("app-root")).toBeVisible();
}

async function readSave(page) {
  return page.evaluate((saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}"), SAVE_KEY);
}

