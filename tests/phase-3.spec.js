import { expect, test } from "@playwright/test";

const SAVE_KEY = "yunshui-xiuxian-save-v1";
const APP_URL = "http://127.0.0.1:5173";

test("Phase 3 alchemy loop, pill bonuses, save migration, and mobile layout", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto(APP_URL);
  await page.evaluate((saveKey) => window.localStorage.removeItem(saveKey), SAVE_KEY);
  await page.reload();

  await expect(page.getByTestId("app-root")).toBeVisible();
  await expect(page.getByRole("heading", { name: "云水问道" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "云水散人" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "静修典籍" })).toBeVisible();

  await page.getByTestId("tab-cave").click();
  await expect(page.getByRole("heading", { name: "聚灵阵" })).toBeVisible();
  await page.getByTestId("tab-dungeon").click();
  await expect(page.getByRole("heading", { name: "秘境挑战" })).toBeVisible();
  await page.getByTestId("tab-inventory").click();
  await expect(page.getByRole("heading", { name: "秘境材料" })).toBeVisible();
  await page.getByTestId("tab-alchemy").click();
  await expect(page.getByRole("heading", { name: "炼丹" })).toBeVisible();

  const initialSave = await readSave(page);
  expect(initialSave.version).toBe(12);
  expect(initialSave.inventory.materials.spirit_grass).toBeGreaterThanOrEqual(0);
  expect(initialSave.inventory.pills.qi_gathering_pill).toBe(0);
  expect(initialSave.pillBonuses.hpBonus).toBe(0);

  await page.getByTestId("craft-pill-spirit_condensing_pill").click();
  await expect(page.getByRole("status")).toContainText(/灵草.*不足，无法炼制凝神丹/);

  await page.waitForTimeout(2500);
  const cultivatedSave = await readSave(page);
  expect(cultivatedSave.player.cultivation).toBeGreaterThan(initialSave.player.cultivation);
  expect(cultivatedSave.player.spiritStones).toBeGreaterThan(initialSave.player.spiritStones);

  await page.getByTestId("tab-dungeon").click();
  await page.getByTestId("dungeon-challenge-qingyun_outskirts_1_1").click();
  await expect(page.getByRole("status")).toContainText(/开始挑战青云山外围/);
  await page.getByTestId("quick-settle-battle").click();
  await expect(page.getByTestId("battle-reward")).toContainText(/灵草/);
  await page.waitForFunction(
    (saveKey) =>
      JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").inventory?.materials?.spirit_grass >= 3,
    SAVE_KEY,
  );

  await page.getByTestId("tab-alchemy").click();
  await page.getByTestId("craft-pill-qi_gathering_pill").click();
  await expect(page.getByRole("status")).toContainText(/炼制聚气丹成功/);
  await page.waitForFunction(
    (saveKey) =>
      JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").inventory?.pills?.qi_gathering_pill === 1,
    SAVE_KEY,
  );

  const beforeQiUse = await readSave(page);
  await page.getByTestId("use-pill-qi_gathering_pill").click();
  await expect(page.getByRole("status")).toContainText(/使用聚气丹/);
  await page.waitForFunction(
    ({ saveKey, beforeCultivation }) =>
      JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").player?.cultivation > beforeCultivation,
    { saveKey: SAVE_KEY, beforeCultivation: beforeQiUse.player.cultivation },
  );

  await seedAlchemyMaterials(page);
  await page.reload();
  await page.getByTestId("tab-alchemy").click();

  const beforeYuanUse = await readSave(page);
  await craftAndUsePill(page, "yuan_nourishing_pill", "养元丹");
  await page.waitForFunction(
    ({ saveKey, beforeHp }) =>
      JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").pillBonuses?.hpBonus > beforeHp,
    { saveKey: SAVE_KEY, beforeHp: beforeYuanUse.pillBonuses.hpBonus },
  );

  const beforeBodyUse = await readSave(page);
  await craftAndUsePill(page, "body_tempering_pill", "淬体丹");
  await page.waitForFunction(
    ({ saveKey, beforeDefense }) =>
      JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").pillBonuses?.defenseBonus > beforeDefense,
    { saveKey: SAVE_KEY, beforeDefense: beforeBodyUse.pillBonuses.defenseBonus },
  );

  const beforeSpiritUse = await readSave(page);
  await craftAndUsePill(page, "spirit_condensing_pill", "凝神丹");
  await page.waitForFunction(
    ({ saveKey, beforeAttack }) =>
      JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").pillBonuses?.attackBonus > beforeAttack,
    { saveKey: SAVE_KEY, beforeAttack: beforeSpiritUse.pillBonuses.attackBonus },
  );

  const beforeReload = await readSave(page);
  await page.reload();
  await page.getByTestId("tab-inventory").click();
  const afterReload = await readSave(page);
  expect(afterReload.inventory.materials.spirit_grass).toBe(beforeReload.inventory.materials.spirit_grass);
  expect(afterReload.inventory.pills.qi_gathering_pill).toBe(0);
  expect(afterReload.pillBonuses.hpBonus).toBe(beforeReload.pillBonuses.hpBonus);
  expect(afterReload.pillBonuses.attackBonus).toBe(beforeReload.pillBonuses.attackBonus);
  expect(afterReload.pillBonuses.defenseBonus).toBe(beforeReload.pillBonuses.defenseBonus);

  await page.screenshot({ path: ".logs/phase-3-playwright-desktop.png", fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByTestId("app-root")).toBeVisible();
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
  await page.screenshot({ path: ".logs/phase-3-playwright-mobile.png", fullPage: true });

  expect(pageErrors).toEqual([]);
});

test("Phase 3 migrates Phase 2 flat inventory saves", async ({ page }) => {
  await page.goto(APP_URL);
  await page.evaluate((saveKey) => window.localStorage.removeItem(saveKey), SAVE_KEY);
  await page.reload();
  const save = await readSave(page);

  await page.evaluate(
    ({ saveKey, saveData }) => {
      saveData.version = 3;
      saveData.inventory = {
        spirit_grass: 7,
        beast_bone: 2,
        ancient_scroll: 1,
        cave_stone: 4,
      };
      delete saveData.pillBonuses;
      window.localStorage.setItem(saveKey, JSON.stringify(saveData));
    },
    { saveKey: SAVE_KEY, saveData: save },
  );

  await page.reload();
  await page.waitForFunction((saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").version === 12, SAVE_KEY);
  const migratedSave = await readSave(page);

  expect(migratedSave.inventory.materials.spirit_grass).toBe(7);
  expect(migratedSave.inventory.materials.beast_bone).toBe(2);
  expect(migratedSave.inventory.pills.qi_gathering_pill).toBe(0);
  expect(migratedSave.pillBonuses.hpBonus).toBe(0);
  expect(migratedSave.pillBonuses.attackBonus).toBe(0);
  expect(migratedSave.pillBonuses.defenseBonus).toBe(0);
});

async function craftAndUsePill(page, pillId, pillName) {
  await page.getByTestId(`craft-pill-${pillId}`).click();
  await expect(page.getByRole("status")).toContainText(new RegExp(`炼制${pillName}成功`));
  await page.getByTestId(`use-pill-${pillId}`).click();
  await expect(page.getByRole("status")).toContainText(new RegExp(`使用${pillName}`));
}

async function seedAlchemyMaterials(page) {
  await page.evaluate((saveKey) => {
    const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
    save.player.spiritStones = Math.max(save.player.spiritStones ?? 0, 500);
    save.inventory.materials = {
      spirit_grass: 30,
      beast_bone: 10,
      ancient_scroll: 5,
      cave_stone: 2,
    };
    save.lastSavedAt = Date.now();
    save.lastActiveAt = Date.now();
    window.localStorage.setItem(saveKey, JSON.stringify(save));
  }, SAVE_KEY);
}

async function readSave(page) {
  return page.evaluate((saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}"), SAVE_KEY);
}

