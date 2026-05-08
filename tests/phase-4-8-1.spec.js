import { expect, test } from "@playwright/test";

const SAVE_KEY = "yunshui-xiuxian-save-v1";
const APP_URL = "http://127.0.0.1:5173";

test("Phase 4.8.1 shop split, backpack use flow, fixed offline rewards, and compact dungeon UI", async ({ page }) => {
  test.setTimeout(60000);
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto(APP_URL);
  await page.evaluate((saveKey) => window.localStorage.removeItem(saveKey), SAVE_KEY);
  await page.reload();
  await expect(page.getByTestId("app-root")).toBeVisible();

  const initialSave = await readSave(page);
  expect(initialSave.version).toBe(12);
  expect(initialSave.inventory.techniqueBooks.nine_turning_true_art).toBe(0);
  expect(initialSave.inventory.packs).toEqual({});

  await writeLegacyV10Save(page, initialSave);
  await page.reload();
  await page.waitForFunction((saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").version === 12, SAVE_KEY);

  const migratedSave = await readSave(page);
  expect(migratedSave.version).toBe(12);
  expect(migratedSave.player.name).toBe("v10补丁迁移修士");
  expect(migratedSave.inventory.materials.spirit_grass).toBe(12);
  expect(migratedSave.inventory.pills.qi_gathering_pill).toBe(1);
  expect(migratedSave.inventory.techniqueBooks.nine_turning_true_art).toBe(0);
  expect(migratedSave.inventory.packs).toEqual({});
  expect(migratedSave.shop.immortalJade).toBe(60);
  expect(migratedSave.shop.records.length).toBe(1);
  expect(migratedSave.events.some((event) => event.text === "Phase 4.8.1 v10 迁移保留日志")).toBe(true);

  await page.getByTestId("tab-shop").click();
  await expect(page.getByRole("heading", { name: "坊市与仙玉阁" })).toBeVisible();
  await expect(page.getByTestId("shop-subtab-market")).toBeVisible();
  await expect(page.getByTestId("shop-subtab-premium")).toBeVisible();
  await expect(page.getByRole("heading", { name: "坊市", exact: true })).toBeVisible();
  await expect(page.getByTestId("shop-item-market_pill_qi_gathering")).toContainText(/灵石/);

  await page.getByTestId("shop-subtab-premium").click();
  await expect(page.getByRole("heading", { name: "仙玉阁", exact: true })).toBeVisible();
  await expect(page.getByText("测试充值，不产生真实支付。").first()).toBeVisible();
  await expect(page.getByTestId("shop-item-shop_technique_nine_turning_true")).toContainText(/总限购：0 \/ 1/);

  await page.getByTestId("test-recharge-test_328").click();
  await expect(page.getByRole("status")).toContainText(/测试充值成功/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").shop?.immortalJade === 3340,
    SAVE_KEY,
  );

  await setPlayerResources(page, { spiritStones: 1000, cultivation: 200 });
  await page.reload();
  await page.getByTestId("tab-shop").click();
  const beforeMarketPill = await readSave(page);
  await page.getByTestId("buy-shop-item-market_pill_qi_gathering").click();
  await expect(page.getByRole("status")).toContainText(/坊市购买聚气丹成功/);
  await page.waitForFunction(
    ({ saveKey, beforePills }) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return save.inventory?.pills?.qi_gathering_pill === beforePills + 1;
    },
    { saveKey: SAVE_KEY, beforePills: beforeMarketPill.inventory.pills.qi_gathering_pill },
  );
  const afterMarketPill = await readSave(page);
  expect(afterMarketPill.pillUsageCounts.qi_gathering_pill).toBe(beforeMarketPill.pillUsageCounts.qi_gathering_pill);
  expect(afterMarketPill.player.cultivation).toBeLessThan(beforeMarketPill.player.cultivation + 40);

  await page.getByTestId("tab-inventory").click();
  await page.getByTestId("inventory-use-pill-qi_gathering_pill").click();
  await expect(page.getByRole("status")).toContainText(/使用聚气丹/);
  await page.waitForFunction(
    ({ saveKey, beforeCultivation }) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return save.player?.cultivation > beforeCultivation + 45;
    },
    { saveKey: SAVE_KEY, beforeCultivation: afterMarketPill.player.cultivation },
  );

  await page.getByTestId("tab-shop").click();
  await page.getByTestId("shop-subtab-premium").click();
  await page.getByTestId("buy-shop-item-shop_spirit_stone_small").click();
  await expect(page.getByRole("status")).toContainText(/仙玉阁购买小袋灵石成功/);
  await expect(page.getByTestId("shop-item-shop_spirit_stone_small")).toContainText(/每日限购：无/);
  await page.getByTestId("buy-shop-item-shop_technique_nine_turning_true").click();
  await expect(page.getByRole("status")).toContainText(/购买九转归真诀成功/);
  await page.waitForFunction(
    (saveKey) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return (
        save.inventory?.techniqueBooks?.nine_turning_true_art === 1 &&
        !Object.prototype.hasOwnProperty.call(save.techniques ?? {}, "nine_turning_true_art")
      );
    },
    SAVE_KEY,
  );
  await expect(page.getByTestId("shop-item-shop_technique_nine_turning_true")).toContainText(/总限购：1 \/ 1/);
  await expect(page.getByTestId("buy-shop-item-shop_technique_nine_turning_true")).toContainText(/已售罄/);

  await page.getByTestId("tab-inventory").click();
  await expect(page.getByTestId("inventory-technique-book-nine_turning_true_art")).toContainText(/未研习/);
  await page.getByTestId("study-technique-book-nine_turning_true_art").click();
  await expect(page.getByRole("status")).toContainText(/研习九转归真诀成功/);
  await page.waitForFunction(
    (saveKey) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return save.techniques?.nine_turning_true_art === 0 && save.inventory?.techniqueBooks?.nine_turning_true_art === 0;
    },
    SAVE_KEY,
  );

  await page.getByTestId("tab-technique").click();
  await expect(page.getByTestId("technique-card-nine_turning_true_art")).toContainText(/0 层/);
  await page.getByTestId("technique-upgrade-nine_turning_true_art").click();
  await expect(page.getByRole("status")).toContainText(/九转归真诀提升至 1 层/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").techniques?.nine_turning_true_art === 1,
    SAVE_KEY,
  );

  await setRealm(page, "nascent_soul_early_1");
  await page.reload();
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").player?.realmId === "nascent_soul_early_1",
    SAVE_KEY,
  );
  await page.getByTestId("tab-shop").click();
  await page.getByTestId("shop-subtab-premium").click();
  await expect(page.getByTestId("shop-item-shop_pill_dragon_blood")).toContainText(/每日限购：无/);
  const beforeDragonPurchase = await readSave(page);
  await page.getByTestId("buy-shop-item-shop_pill_dragon_blood").click();
  await expect(page.getByRole("status")).toContainText(/购买龙血丹成功/);
  await page.waitForFunction(
    ({ saveKey, beforePills }) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return save.inventory?.pills?.dragon_blood_pill === beforePills + 1;
    },
    { saveKey: SAVE_KEY, beforePills: beforeDragonPurchase.inventory.pills.dragon_blood_pill },
  );

  await page.getByTestId("tab-inventory").click();
  await page.getByTestId("inventory-use-pill-dragon_blood_pill").click();
  await expect(page.getByRole("status")).toContainText(/使用龙血丹/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").pillUsageCounts?.dragon_blood_pill === 1,
    SAVE_KEY,
  );

  await setPillLimitReached(page, "dragon_blood_pill", 20);
  await page.getByTestId("tab-inventory").click();
  await expect(page.getByTestId("inventory-use-pill-dragon_blood_pill")).toContainText(/已达服用上限/);
  await expect(page.getByTestId("inventory-use-pill-dragon_blood_pill")).toBeDisabled();

  const beforeOffline = await seedFixedOfflineScenario(page);
  await page.reload();
  await expect(page.getByRole("status")).toContainText(/离线修炼/);
  const afterOffline = await readSave(page);
  expect(afterOffline.player.cultivation - beforeOffline.player.cultivation).toBeLessThan(30000);
  expect(afterOffline.player.spiritStones - beforeOffline.player.spiritStones).toBeLessThan(1000);

  await page.getByTestId("tab-dungeon").click();
  const firstStage = page.getByTestId("dungeon-stage-qingyun_outskirts_1_1");
  await expect(firstStage).toContainText(/推荐战力/);
  await expect(firstStage).toContainText(/主要掉落/);
  await expect(firstStage).not.toContainText(/山脚灵气浅薄/);
  await page.getByTestId("dungeon-toggle-detail-qingyun_outskirts_1_1").click();
  await expect(page.getByTestId("dungeon-detail-qingyun_outskirts_1_1")).toContainText(/山脚灵气浅薄/);
  await expect(page.getByTestId("dungeon-detail-qingyun_outskirts_1_1")).toContainText(/怪物信息/);

  await page.screenshot({ path: ".logs/phase-4-8-1-playwright-desktop.png", fullPage: true });

  const beforeRefresh = await readSave(page);
  await page.reload();
  const afterRefresh = await readSave(page);
  expect(afterRefresh.shop.immortalJade).toBe(beforeRefresh.shop.immortalJade);
  expect(afterRefresh.shop.purchases.shop_technique_nine_turning_true).toBe(1);
  expect(afterRefresh.inventory.techniqueBooks.nine_turning_true_art).toBe(0);
  expect(afterRefresh.techniques.nine_turning_true_art).toBe(1);
  expect(afterRefresh.pillUsageCounts.dragon_blood_pill).toBe(20);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByTestId("app-root")).toBeVisible();
  await page.getByTestId("tab-dungeon").click();
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
  await page.screenshot({ path: ".logs/phase-4-8-1-playwright-mobile.png", fullPage: true });

  expect(pageErrors).toEqual([]);
});

async function writeLegacyV10Save(page, saveData) {
  const legacySave = {
    ...saveData,
    version: 10,
    player: {
      name: "v10补丁迁移修士",
      realmId: "qi_refining_1",
      cultivation: 200,
      spiritStones: 1000,
    },
    inventory: {
      materials: {
        spirit_grass: 12,
        beast_bone: 3,
        ancient_scroll: 2,
        cave_stone: 1,
      },
      pills: {
        ...saveData.inventory.pills,
        qi_gathering_pill: 1,
      },
    },
    shop: {
      immortalJade: 60,
      purchases: {
        shop_spirit_stone_small: 1,
      },
      dailyPurchases: {},
      records: [
        {
          id: "legacy-record",
          itemId: "shop_spirit_stone_small",
          itemName: "小袋灵石",
          costJade: 30,
          purchasedAt: Date.now() - 1000,
        },
      ],
    },
    events: [
      {
        id: "phase-4-8-1-v10-log",
        createdAt: Date.now() - 1000,
        type: "system",
        text: "Phase 4.8.1 v10 迁移保留日志",
      },
    ],
    lastSavedAt: Date.now(),
    lastActiveAt: Date.now(),
  };

  await page.addInitScript(
    ({ saveKey, save }) => {
      if (window.localStorage.getItem("__phase_4_8_1_legacy_seeded") === "1") {
        return;
      }

      window.localStorage.setItem(saveKey, JSON.stringify(save));
      window.localStorage.setItem("__phase_4_8_1_legacy_seeded", "1");
    },
    { saveKey: SAVE_KEY, save: legacySave },
  );
}

async function setPlayerResources(page, { spiritStones, cultivation }) {
  await page.evaluate(
    ({ saveKey, stones, cultivationValue }) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      save.player.spiritStones = stones;
      save.player.cultivation = cultivationValue;
      save.lastSavedAt = Date.now();
      save.lastActiveAt = Date.now();
      window.localStorage.setItem(saveKey, JSON.stringify(save));
    },
    { saveKey: SAVE_KEY, stones: spiritStones, cultivationValue: cultivation },
  );
}

async function setRealm(page, realmId) {
  await page.evaluate(
    ({ saveKey, realm }) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      save.player.realmId = realm;
      save.lastSavedAt = Date.now();
      save.lastActiveAt = Date.now();
      window.localStorage.setItem(saveKey, JSON.stringify(save));
    },
    { saveKey: SAVE_KEY, realm: realmId },
  );
}

async function setPillLimitReached(page, pillId, count) {
  await Promise.all([
    page.waitForNavigation({ waitUntil: "load" }),
    page.evaluate(
      ({ saveKey, id, usageCount }) => {
        const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
        save.player.realmId = "nascent_soul_early_1";
        save.inventory.pills[id] = 1;
        save.pillUsageCounts[id] = usageCount;
        save.lastSavedAt = Date.now();
        save.lastActiveAt = Date.now();
        window.localStorage.setItem(saveKey, JSON.stringify(save));
        window.location.reload();
      },
      { saveKey: SAVE_KEY, id: pillId, usageCount: count },
    ),
  ]);
  await page.waitForFunction(
    ({ saveKey, id, usageCount }) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return save.inventory?.pills?.[id] === 1 && save.pillUsageCounts?.[id] === usageCount;
    },
    { saveKey: SAVE_KEY, id: pillId, usageCount: count },
  );
}

async function seedFixedOfflineScenario(page) {
  const save = await readSave(page);
  const seededSave = {
    ...save,
    player: {
      ...save.player,
      realmId: "qi_refining_1",
      cultivation: 0,
      spiritStones: 0,
    },
    cave: {
      ...save.cave,
      gatheringArrayLevel: 1,
      herbGardenLevel: 1,
    },
    techniques: {
      ...save.techniques,
      still_mind: 20,
      returning_breath_art: 10,
    },
    pillBonuses: {
      ...save.pillBonuses,
      cultivationRateBonus: 10,
      spiritStoneRateBonus: 10,
      offlineCultivationBonus: 10,
    },
    treasures: {
      ...save.treasures,
      owned: {
        ...save.treasures.owned,
        yuan_cauldron: { unlocked: true, level: 10 },
      },
      equipped: {
        ...save.treasures.equipped,
        cultivation: "yuan_cauldron",
      },
    },
    lastSavedAt: Date.now() - 60 * 60 * 1000,
    lastActiveAt: Date.now() - 60 * 60 * 1000,
  };

  await page.addInitScript(
    ({ saveKey, seeded, flag }) => {
      if (window.sessionStorage.getItem(flag) === "1") {
        return;
      }

      window.localStorage.setItem(saveKey, JSON.stringify(seeded));
      window.sessionStorage.setItem(flag, "1");
    },
    { saveKey: SAVE_KEY, seeded: seededSave, flag: `__phase_4_8_1_offline_seed_${Date.now()}` },
  );

  return seededSave;
}

async function readSave(page) {
  return page.evaluate((saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}"), SAVE_KEY);
}
