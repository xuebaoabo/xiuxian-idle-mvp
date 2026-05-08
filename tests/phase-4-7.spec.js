import { expect, test } from "@playwright/test";

const SAVE_KEY = "yunshui-xiuxian-save-v1";
const APP_URL = "http://127.0.0.1:5173";

test("Phase 4.7 pill expansion, usage limits, v9 migration, breakthrough pill, and mobile layout", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto(APP_URL);
  await page.evaluate((saveKey) => window.localStorage.removeItem(saveKey), SAVE_KEY);
  await page.reload();
  await expect(page.getByTestId("app-root")).toBeVisible();

  const initialSave = await readSave(page);
  expect(initialSave.version).toBe(12);
  await writeLegacyV8Save(page, initialSave);
  await page.reload();
  await page.waitForFunction((saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").version === 12, SAVE_KEY);

  const migratedSave = await readSave(page);
  expect(migratedSave.version).toBe(12);
  expect(migratedSave.player.name).toBe("v8丹修");
  expect(migratedSave.inventory.pills.qi_gathering_pill).toBe(2);
  expect(migratedSave.inventory.pills.spirit_gathering_pill).toBe(0);
  expect(migratedSave.inventory.pills.breakthrough_pill).toBe(0);
  expect(migratedSave.pillBonuses.hpBonus).toBe(30);
  expect(migratedSave.pillBonuses.attackBonus).toBe(8);
  expect(migratedSave.pillBonuses.defenseBonus).toBe(5);
  expect(migratedSave.pillBonuses.cultivationRateBonus).toBe(0);
  expect(migratedSave.pillBonuses.spiritStoneRateBonus).toBe(0);
  expect(migratedSave.pillBonuses.offlineCultivationBonus).toBe(0);
  expect(migratedSave.pillUsageCounts.dragon_blood_pill).toBe(0);
  expect(migratedSave.treasures.owned.bamboo_sword.level).toBe(2);
  expect(migratedSave.events.some((event) => event.text === "Phase 4.7 v8 迁移保留日志")).toBe(true);

  await page.getByTestId("tab-alchemy").click();
  await expect(page.getByRole("heading", { name: "修为丹", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "属性丹", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "资源丹", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "突破丹", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "高阶丹", exact: true })).toBeVisible();
  await expect(page.getByTestId("pill-card-spirit_gathering_pill")).toContainText(/聚灵丹/);
  await expect(page.getByTestId("pill-card-returning_breath_pill")).toContainText(/归息丹/);
  await expect(page.getByTestId("pill-card-breakthrough_pill")).toContainText(/破境丹/);
  await expect(page.getByTestId("pill-card-dragon_blood_pill")).toContainText(/龙血丹/);
  await expect(page.getByTestId("pill-card-dao_comprehension_pill")).toContainText(/悟道丹/);

  await expect(page.getByTestId("pill-card-spirit_gathering_pill")).toContainText(/未解锁：筑基期解锁/);
  await expect(page.getByTestId("craft-pill-spirit_gathering_pill")).toContainText(/筑基期解锁/);
  await expect(page.getByTestId("use-pill-spirit_gathering_pill")).toBeDisabled();

  await seedPillState(page, {
    realmId: "foundation_early",
    spiritStones: 5000,
    materials: {
      spirit_grass: 100,
      beast_bone: 40,
      ancient_scroll: 40,
      cave_stone: 40,
    },
  });
  await page.reload();

  const cultivationRateBefore = await readCharacterStat(page, "修炼速度");
  const beforeSpiritPill = await readSave(page);
  await craftAndUsePill(page, "spirit_gathering_pill", "聚灵丹");
  await page.waitForFunction(
    ({ saveKey, beforeBonus }) =>
      JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").pillBonuses?.cultivationRateBonus > beforeBonus,
    { saveKey: SAVE_KEY, beforeBonus: beforeSpiritPill.pillBonuses.cultivationRateBonus },
  );
  const cultivationRateAfter = await readCharacterStat(page, "修炼速度");
  expect(cultivationRateAfter).toBeGreaterThan(cultivationRateBefore);

  const beforeReturningPill = await readSave(page);
  await craftAndUsePill(page, "returning_breath_pill", "归息丹");
  await page.waitForFunction(
    ({ saveKey, beforeBonus }) =>
      JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").pillBonuses?.cultivationRateBonus > beforeBonus,
    { saveKey: SAVE_KEY, beforeBonus: beforeReturningPill.pillBonuses.cultivationRateBonus },
  );

  await seedPillState(page, {
    realmId: "foundation_perfect",
    spiritStones: 5000,
    materials: {
      spirit_grass: 100,
      beast_bone: 40,
      ancient_scroll: 40,
      cave_stone: 40,
    },
  });
  await page.reload();
  await page.getByTestId("tab-alchemy").click();
  await page.getByTestId("craft-pill-breakthrough_pill").click();
  await expect(page.getByRole("status")).toContainText(/炼制破境丹成功/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").inventory?.pills?.breakthrough_pill === 1,
    SAVE_KEY,
  );
  await expect(page.getByTestId("use-pill-breakthrough_pill")).toContainText(/用于大境界突破/);
  await expect(page.getByTestId("use-pill-breakthrough_pill")).toBeDisabled();

  await seedPillState(page, {
    realmId: "nascent_soul_early_1",
    spiritStones: 8000,
    materials: {
      spirit_grass: 100,
      beast_bone: 100,
      ancient_scroll: 100,
      cave_stone: 100,
    },
  });
  await page.reload();
  const hpBefore = await readCharacterStat(page, "气血");
  const beforeDragonPill = await readSave(page);
  await craftAndUsePill(page, "dragon_blood_pill", "龙血丹");
  await page.waitForFunction(
    ({ saveKey, beforeHpBonus }) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return save.pillBonuses?.hpBonus > beforeHpBonus && save.pillUsageCounts?.dragon_blood_pill === 1;
    },
    { saveKey: SAVE_KEY, beforeHpBonus: beforeDragonPill.pillBonuses.hpBonus },
  );
  const hpAfter = await readCharacterStat(page, "气血");
  expect(hpAfter).toBeGreaterThan(hpBefore);
  await page.getByTestId("tab-alchemy").click();
  await expect(page.getByTestId("pill-usage-dragon_blood_pill")).toContainText(/已服用 1 \/ 20/);

  const beforeRefresh = await readSave(page);
  await page.reload();
  const afterRefresh = await readSave(page);
  expect(afterRefresh.inventory.pills.dragon_blood_pill).toBe(beforeRefresh.inventory.pills.dragon_blood_pill);
  expect(afterRefresh.pillUsageCounts.dragon_blood_pill).toBe(1);
  expect(afterRefresh.pillBonuses.hpBonus).toBe(beforeRefresh.pillBonuses.hpBonus);
  await page.getByTestId("tab-alchemy").click();
  await expect(page.getByTestId("pill-usage-dragon_blood_pill")).toContainText(/已服用 1 \/ 20/);

  await page.evaluate((saveKey) => {
    const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
    save.player.realmId = "nascent_soul_early_1";
    save.inventory.pills.dragon_blood_pill = 1;
    save.pillUsageCounts.dragon_blood_pill = 20;
    save.lastSavedAt = Date.now();
    save.lastActiveAt = Date.now();
    window.localStorage.setItem(saveKey, JSON.stringify(save));
  }, SAVE_KEY);
  await page.reload();
  await page.getByTestId("tab-alchemy").click();
  await expect(page.getByTestId("pill-usage-dragon_blood_pill")).toContainText(/已服用 20 \/ 20/);
  await expect(page.getByTestId("use-pill-dragon_blood_pill")).toContainText(/已达服用上限/);
  await expect(page.getByTestId("use-pill-dragon_blood_pill")).toBeDisabled();

  await page.screenshot({ path: ".logs/phase-4-7-playwright-desktop.png", fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByTestId("app-root")).toBeVisible();
  await page.getByTestId("tab-alchemy").click();
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
  await page.screenshot({ path: ".logs/phase-4-7-playwright-mobile.png", fullPage: true });

  expect(pageErrors).toEqual([]);
});

async function writeLegacyV8Save(page, saveData) {
  await page.evaluate(
    ({ saveKey, save }) => {
      save.version = 8;
      save.player = {
        name: "v8丹修",
        realmId: "qi_refining_1",
        cultivation: 321,
        spiritStones: 654,
      };
      save.inventory = {
        materials: {
          spirit_grass: 20,
          beast_bone: 6,
          ancient_scroll: 5,
          cave_stone: 4,
        },
        pills: {
          qi_gathering_pill: 2,
          yuan_nourishing_pill: 1,
          body_tempering_pill: 1,
          spirit_condensing_pill: 1,
        },
      };
      save.pillBonuses = {
        hpBonus: 30,
        attackBonus: 8,
        defenseBonus: 5,
      };
      delete save.pillUsageCounts;
      save.treasures = {
        owned: {
          bamboo_sword: { unlocked: true, level: 2 },
          jade_pendant: { unlocked: false, level: 0 },
          yuan_cauldron: { unlocked: false, level: 0 },
          exploring_bell: { unlocked: false, level: 0 },
        },
        equipped: {
          attack: "bamboo_sword",
          defense: null,
          cultivation: null,
          exploration: null,
        },
      };
      save.events = [
        {
          id: "phase-4-7-v8-log",
          createdAt: Date.now() - 1000,
          type: "system",
          text: "Phase 4.7 v8 迁移保留日志",
        },
      ];
      save.lastSavedAt = Date.now();
      save.lastActiveAt = Date.now();
      window.localStorage.setItem(saveKey, JSON.stringify(save));
    },
    { saveKey: SAVE_KEY, save: saveData },
  );
}

async function seedPillState(page, { realmId, spiritStones, materials }) {
  const seedKey = `__phase_4_7_pill_seed_${Date.now()}_${realmId}`;

  await page.addInitScript(
    ({ saveKey, realm, stones, materialSeed, flag }) => {
      if (window.sessionStorage.getItem(flag) === "1") {
        return;
      }

      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      save.player.realmId = realm;
      save.player.cultivation = 0;
      save.player.spiritStones = stones;
      save.inventory.materials = {
        ...save.inventory.materials,
        ...materialSeed,
      };
      save.lastSavedAt = Date.now();
      save.lastActiveAt = Date.now();
      window.localStorage.setItem(saveKey, JSON.stringify(save));
      window.sessionStorage.setItem(flag, "1");
    },
    { saveKey: SAVE_KEY, realm: realmId, stones: spiritStones, materialSeed: materials, flag: seedKey },
  );
}

async function craftAndUsePill(page, pillId, pillName) {
  await page.getByTestId("tab-alchemy").click();
  await page.getByTestId(`craft-pill-${pillId}`).click();
  await expect(page.getByRole("status")).toContainText(new RegExp(`炼制${pillName}成功`));
  await page.waitForFunction(
    ({ saveKey, id }) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").inventory?.pills?.[id] >= 1,
    { saveKey: SAVE_KEY, id: pillId },
  );
  await page.getByTestId(`use-pill-${pillId}`).click();
  await expect(page.getByRole("status")).toContainText(new RegExp(`使用${pillName}`));
}

async function readCharacterStat(page, label) {
  await page.getByTestId("tab-cultivation").click();
  const text = await page.evaluate((statLabel) => {
    const blocks = Array.from(document.querySelectorAll(".stat-grid > div"));
    const block = blocks.find((element) => element.querySelector("span")?.textContent?.trim() === statLabel);

    return block?.querySelector("strong")?.textContent ?? "";
  }, label);

  return parseNumber(text);
}

function parseNumber(text) {
  const matched = text.replace(/,/g, "").match(/-?\d+(\.\d+)?/);

  return matched ? Number(matched[0]) : 0;
}

async function readSave(page) {
  return page.evaluate((saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}"), SAVE_KEY);
}

