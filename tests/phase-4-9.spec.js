import { expect, test } from "@playwright/test";

const SAVE_KEY = "yunshui-xiuxian-save-v1";
const APP_URL = "http://127.0.0.1:5173";

test("Phase 4.9 realm expansion, dungeon chapters, pack usage, and v12 migration", async ({ page }) => {
  test.setTimeout(90000);
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto(APP_URL);
  await page.evaluate((saveKey) => window.localStorage.removeItem(saveKey), SAVE_KEY);
  await page.reload();
  await expect(page.getByTestId("app-root")).toBeVisible();

  const initialSave = await readSave(page);
  expect(initialSave.version).toBe(12);
  expect(initialSave.inventory.packs).toEqual({});

  await writeLegacyV11Save(page, initialSave);
  await page.reload();
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").version === 12,
    SAVE_KEY,
  );

  const migratedSave = await readSave(page);
  expect(migratedSave.player.name).toBe("v11境界迁移修士");
  expect(migratedSave.player.realmId).toBe("golden_core_late_20");
  expect(migratedSave.inventory.materials.ancient_scroll).toBe(9);
  expect(migratedSave.inventory.pills.breakthrough_pill).toBe(2);
  expect(migratedSave.inventory.packs.spirit_stone_pack_small).toBe(1);
  expect(migratedSave.shop.immortalJade).toBe(1000);
  expect(migratedSave.events.some((event) => event.text === "Phase 4.9 v11 迁移保留日志")).toBe(true);

  await seedBreakthroughState(page, {
    realmId: "golden_core_early_1",
    cultivation: 20000,
    spiritStones: 5000,
  });
  await page.reload();
  await page.getByTestId("breakthrough-button").click();
  await expect(page.getByRole("status")).toContainText(/金丹初期二重/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").player?.realmId === "golden_core_early_2",
    SAVE_KEY,
  );

  await seedBreakthroughState(page, {
    realmId: "golden_core_early_20",
    cultivation: 40000,
    spiritStones: 6000,
    ancientScroll: 5,
  });
  await page.reload();
  await page.getByTestId("breakthrough-button").click();
  await expect(page.getByRole("status")).toContainText(/金丹中期一重/);
  await page.waitForFunction(
    (saveKey) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return save.player?.realmId === "golden_core_middle_1" && save.inventory?.materials?.ancient_scroll === 4;
    },
    SAVE_KEY,
  );

  await seedBreakthroughState(page, {
    realmId: "golden_core_late_20",
    cultivation: 100000,
    spiritStones: 12000,
    ancientScroll: 5,
    caveStone: 3,
    breakthroughPill: 2,
  });
  await page.reload();
  await page.getByTestId("breakthrough-button").click();
  await expect(page.getByRole("status")).toContainText(/元婴初期一重/);
  await page.waitForFunction(
    (saveKey) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return (
        save.player?.realmId === "nascent_soul_early_1" &&
        save.inventory?.pills?.breakthrough_pill === 0 &&
        save.inventory?.materials?.ancient_scroll === 0 &&
        save.inventory?.materials?.cave_stone === 0
      );
    },
    SAVE_KEY,
  );

  await seedDungeonPreviewState(page);
  await page.reload();
  await page.getByTestId("tab-dungeon").click();
  await expect(page.getByRole("heading", { name: "虚空裂隙", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "天渊古境", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "星陨荒原", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "九霄劫域", exact: true })).toBeVisible();
  await expect(page.getByTestId("dungeon-stage-nine_heavens_tribulation_9_3")).toContainText(/渡劫后期二十重/);

  await seedPackUseState(page);
  await page.reload();
  await page.getByTestId("tab-shop").click();
  await page.getByTestId("shop-subtab-premium").click();
  const beforeSpiritStonePack = await readSave(page);
  await page.getByTestId("buy-shop-item-shop_spirit_stone_small").click();
  await expect(page.getByRole("status")).toContainText(/购买小袋灵石成功/);
  await page.waitForFunction(
    ({ saveKey, beforePacks }) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return save.inventory?.packs?.spirit_stone_pack_small === beforePacks + 1;
    },
    { saveKey: SAVE_KEY, beforePacks: beforeSpiritStonePack.inventory.packs.spirit_stone_pack_small ?? 0 },
  );
  const afterSpiritStonePackPurchase = await readSave(page);
  expect(afterSpiritStonePackPurchase.player.spiritStones).toBeLessThan(beforeSpiritStonePack.player.spiritStones + 100);

  await page.getByTestId("tab-inventory").click();
  await expect(page.getByTestId("inventory-pack-spirit_stone_pack_small")).toContainText(/小袋灵石/);
  await page.getByTestId("inventory-use-pack-spirit_stone_pack_small").click();
  await expect(page.getByRole("status")).toContainText(/使用小袋灵石/);
  await page.waitForFunction(
    ({ saveKey, beforeStones, beforePacks }) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return (
        save.player?.spiritStones >= beforeStones + 500 &&
        save.inventory?.packs?.spirit_stone_pack_small === beforePacks - 1
      );
    },
    {
      saveKey: SAVE_KEY,
      beforeStones: afterSpiritStonePackPurchase.player.spiritStones,
      beforePacks: afterSpiritStonePackPurchase.inventory.packs.spirit_stone_pack_small,
    },
  );

  await page.getByTestId("tab-shop").click();
  const beforeMaterialPack = await readSave(page);
  await page.getByTestId("buy-shop-item-market_material_cave_stone_small").click();
  await expect(page.getByRole("status")).toContainText(/购买洞府石小包成功/);
  await page.waitForFunction(
    ({ saveKey, beforePacks }) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return save.inventory?.packs?.cave_stone_pack_small === beforePacks + 1;
    },
    { saveKey: SAVE_KEY, beforePacks: beforeMaterialPack.inventory.packs.cave_stone_pack_small ?? 0 },
  );

  const beforeUseMaterialPack = await readSave(page);
  await page.getByTestId("tab-inventory").click();
  await page.getByTestId("inventory-use-pack-cave_stone_pack_small").click();
  await expect(page.getByRole("status")).toContainText(/使用洞府石小包/);
  await page.waitForFunction(
    ({ saveKey, beforeCaveStone }) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return save.inventory?.materials?.cave_stone >= beforeCaveStone + 3;
    },
    { saveKey: SAVE_KEY, beforeCaveStone: beforeUseMaterialPack.inventory.materials.cave_stone },
  );

  expect(pageErrors).toEqual([]);
});

async function writeLegacyV11Save(page, saveData) {
  await page.evaluate(
    ({ saveKey, save }) => {
      save.version = 11;
      save.player = {
        name: "v11境界迁移修士",
        realmId: "golden_core_perfect",
        cultivation: 12345,
        spiritStones: 6789,
      };
      save.inventory = {
        ...save.inventory,
        materials: {
          ...save.inventory.materials,
          ancient_scroll: 9,
          cave_stone: 4,
        },
        pills: {
          ...save.inventory.pills,
          breakthrough_pill: 2,
        },
        packs: {
          spirit_stone_pack_small: 1,
        },
      };
      save.shop = {
        ...save.shop,
        immortalJade: 1000,
      };
      save.events = [
        {
          id: "phase-4-9-v11-log",
          createdAt: Date.now() - 1000,
          type: "system",
          text: "Phase 4.9 v11 迁移保留日志",
        },
      ];
      save.lastSavedAt = Date.now();
      save.lastActiveAt = Date.now();
      window.localStorage.setItem(saveKey, JSON.stringify(save));
    },
    { saveKey: SAVE_KEY, save: saveData },
  );
}

async function seedBreakthroughState(
  page,
  { realmId, cultivation, spiritStones, ancientScroll = 0, caveStone = 0, breakthroughPill = 0 },
) {
  await page.addInitScript(
    ({ saveKey, realm, cultivationValue, stones, ancient, cave, pill, flag }) => {
      if (window.sessionStorage.getItem(flag) === "1") {
        return;
      }

      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      save.player.realmId = realm;
      save.player.cultivation = cultivationValue;
      save.player.spiritStones = stones;
      save.inventory.materials.ancient_scroll = ancient;
      save.inventory.materials.cave_stone = cave;
      save.inventory.pills.breakthrough_pill = pill;
      save.lastSavedAt = Date.now();
      save.lastActiveAt = Date.now();
      window.localStorage.setItem(saveKey, JSON.stringify(save));
      window.sessionStorage.setItem(flag, "1");
    },
    {
      saveKey: SAVE_KEY,
      realm: realmId,
      cultivationValue: cultivation,
      stones: spiritStones,
      ancient: ancientScroll,
      cave: caveStone,
      pill: breakthroughPill,
      flag: `__phase_4_9_breakthrough_seed_${Date.now()}_${realmId}`,
    },
  );
}

async function seedDungeonPreviewState(page) {
  await page.addInitScript(
    ({ saveKey, flag }) => {
      if (window.sessionStorage.getItem(flag) === "1") {
        return;
      }

      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      save.player.realmId = "tribulation_early_1";
      save.player.cultivation = 0;
      save.player.spiritStones = 50000;
      save.lastSavedAt = Date.now();
      save.lastActiveAt = Date.now();
      window.localStorage.setItem(saveKey, JSON.stringify(save));
      window.sessionStorage.setItem(flag, "1");
    },
    { saveKey: SAVE_KEY, flag: `__phase_4_9_dungeon_seed_${Date.now()}` },
  );
}

async function seedPackUseState(page) {
  await page.addInitScript(
    ({ saveKey, flag }) => {
      if (window.sessionStorage.getItem(flag) === "1") {
        return;
      }

      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      save.player.realmId = "qi_refining_1";
      save.player.cultivation = 0;
      save.player.spiritStones = 1000;
      save.shop.immortalJade = 1000;
      save.inventory.materials.cave_stone = 0;
      save.inventory.packs = {};
      save.lastSavedAt = Date.now();
      save.lastActiveAt = Date.now();
      window.localStorage.setItem(saveKey, JSON.stringify(save));
      window.sessionStorage.setItem(flag, "1");
    },
    { saveKey: SAVE_KEY, flag: `__phase_4_9_pack_seed_${Date.now()}` },
  );
}

async function readSave(page) {
  return page.evaluate((saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}"), SAVE_KEY);
}
