import { expect, test } from "@playwright/test";

const SAVE_KEY = "yunshui-xiuxian-save-v1";
const APP_URL = "http://127.0.0.1:5173";

test("Phase 4.6 technique expansion, v8 migration, bonuses, save restore, and mobile layout", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto(APP_URL);
  await page.evaluate((saveKey) => window.localStorage.removeItem(saveKey), SAVE_KEY);
  await page.reload();

  await expect(page.getByTestId("app-root")).toBeVisible();
  await expect(page.getByRole("heading", { name: "静修典籍" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "修炼", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "气血", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "攻击", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "防御", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "资源", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "离线", exact: true })).toHaveCount(0);

  const initialSave = await readSave(page);
  expect(initialSave.version).toBe(12);
  await writeLegacyV7Save(page, initialSave);
  await page.reload();
  await page.waitForFunction((saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").version === 12, SAVE_KEY);

  const migratedSave = await readSave(page);
  expect(migratedSave.version).toBe(12);
  expect(migratedSave.player.name).toBe("旧档修士");
  expect(migratedSave.player.realmId).toBe("qi_refining_1");
  expect(migratedSave.player.cultivation).toBeGreaterThanOrEqual(123);
  expect(migratedSave.player.spiritStones).toBeGreaterThanOrEqual(456);
  expect(migratedSave.techniques.still_mind).toBe(3);
  expect(migratedSave.techniques.yuan_body).toBe(2);
  expect(migratedSave.techniques.edge_record).toBe(1);
  expect(migratedSave.techniques.guard_scroll).toBe(4);
  expect(migratedSave.techniques.taiqing_breathing).toBe(0);
  expect(migratedSave.techniques.qingming_sword).toBe(0);
  expect(migratedSave.techniques.spirit_vein_classic).toBe(0);
  expect(migratedSave.techniques.returning_breath_art).toBe(0);
  expect(migratedSave.cave.gatheringArrayLevel).toBe(3);
  expect(migratedSave.cave.herbGardenLevel).toBe(2);
  expect(migratedSave.cave.alchemyRoomLevel).toBe(2);
  expect(migratedSave.inventory.materials.beast_bone).toBe(5);
  expect(migratedSave.inventory.pills.qi_gathering_pill).toBe(1);
  expect(migratedSave.pillBonuses.attackBonus).toBe(7);
  expect(migratedSave.treasures.owned.bamboo_sword.level).toBe(2);
  expect(migratedSave.treasures.equipped.attack).toBe("bamboo_sword");
  expect(migratedSave.dungeonProgress.clearedStages).toContain("qingyun_outskirts_1_1");
  expect(migratedSave.events.some((event) => event.text === "Phase 4.6 迁移保留日志")).toBe(true);

  await expect(page.getByTestId("technique-card-taiqing_breathing")).toContainText(/未解锁/);
  await expect(page.getByTestId("technique-card-taiqing_breathing")).toContainText(/筑基期解锁/);
  await expect(page.getByTestId("technique-upgrade-taiqing_breathing")).toBeDisabled();

  await setRealmAndStones(page, "foundation_early", 1000);
  await page.reload();
  await expect(page.getByTestId("technique-card-taiqing_breathing")).toContainText(/0 层/);
  await expect(page.getByTestId("technique-card-taiqing_breathing")).not.toContainText(/未解锁/);
  await expect(page.getByTestId("technique-upgrade-taiqing_breathing")).toBeEnabled();

  const cultivationRateBefore = await readCharacterStat(page, "修炼速度");
  await page.getByTestId("technique-upgrade-taiqing_breathing").click();
  await expect(page.getByRole("status")).toContainText(/太清吐纳法提升至 1 层/);
  await waitForTechniqueLevel(page, "taiqing_breathing", 1);
  const cultivationRateAfter = await readCharacterStat(page, "修炼速度");
  expect(cultivationRateAfter).toBeGreaterThan(cultivationRateBefore);

  const attackBefore = await readCharacterStat(page, "攻击");
  const powerBefore = await readRealmStat(page, "战力");
  await page.getByTestId("technique-upgrade-qingming_sword").click();
  await expect(page.getByRole("status")).toContainText(/青冥剑诀提升至 1 层/);
  await waitForTechniqueLevel(page, "qingming_sword", 1);
  const attackAfter = await readCharacterStat(page, "攻击");
  const powerAfter = await readRealmStat(page, "战力");
  expect(attackAfter).toBeGreaterThan(attackBefore);
  expect(powerAfter).toBeGreaterThan(powerBefore);

  const stoneRateBefore = await readCharacterStat(page, "灵石产出");
  await page.getByTestId("technique-upgrade-spirit_vein_classic").click();
  await expect(page.getByRole("status")).toContainText(/灵脉经提升至 1 层/);
  await waitForTechniqueLevel(page, "spirit_vein_classic", 1);
  const stoneRateAfter = await readCharacterStat(page, "灵石产出");
  expect(stoneRateAfter).toBeGreaterThan(stoneRateBefore);

  await page.reload();
  const restoredSave = await readSave(page);
  expect(restoredSave.techniques.taiqing_breathing).toBe(1);
  expect(restoredSave.techniques.qingming_sword).toBe(1);
  expect(restoredSave.techniques.spirit_vein_classic).toBe(1);
  await expect(page.getByTestId("technique-card-taiqing_breathing")).toContainText(/1 层/);

  await setSpiritStones(page, 0);
  await page.reload();
  await expect(page.getByTestId("technique-upgrade-taiqing_breathing")).toContainText(/还差/);
  await expect(page.getByTestId("technique-upgrade-taiqing_breathing")).toBeDisabled();

  await page.screenshot({ path: ".logs/phase-4-6-playwright-desktop.png", fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByTestId("app-root")).toBeVisible();
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
  await page.screenshot({ path: ".logs/phase-4-6-playwright-mobile.png", fullPage: true });

  expect(pageErrors).toEqual([]);
});

async function writeLegacyV7Save(page, saveData) {
  await page.evaluate(
    ({ saveKey, save }) => {
      save.version = 7;
      save.player = {
        name: "旧档修士",
        realmId: "qi_refining_1",
        cultivation: 123,
        spiritStones: 456,
      };
      save.techniques = {
        still_mind: 3,
        yuan_body: 2,
        edge_record: 1,
        guard_scroll: 4,
      };
      save.cave = {
        gatheringArrayLevel: 3,
        herbGardenLevel: 2,
        alchemyRoomLevel: 2,
      };
      save.inventory = {
        materials: {
          spirit_grass: 12.5,
          beast_bone: 5,
          ancient_scroll: 4,
          cave_stone: 6,
        },
        pills: {
          qi_gathering_pill: 1,
          yuan_nourishing_pill: 2,
          body_tempering_pill: 0,
          spirit_condensing_pill: 1,
        },
      };
      save.pillBonuses = {
        hpBonus: 20,
        attackBonus: 7,
        defenseBonus: 4,
      };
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
      save.dungeonProgress = {
        clearedStages: ["qingyun_outskirts_1_1"],
        recentResults: {
          qingyun_outskirts_1_1: {
            result: "win",
            clearedAt: Date.now() - 1000,
          },
        },
      };
      save.dungeon = {
        lastDungeonId: "qingyun_outskirts_1_1",
        lastChallengeAt: Date.now() - 1000,
        lastResult: "victory",
        totalWins: 1,
        totalLosses: 0,
        clearedStages: ["qingyun_outskirts_1_1"],
        recentResults: {
          qingyun_outskirts_1_1: {
            result: "win",
            clearedAt: Date.now() - 1000,
          },
        },
      };
      save.events = [
        {
          id: "phase-4-6-legacy-log",
          createdAt: Date.now() - 500,
          type: "system",
          text: "Phase 4.6 迁移保留日志",
        },
      ];
      save.createdAt = Date.now() - 10000;
      save.lastSavedAt = Date.now();
      save.lastActiveAt = Date.now();
      window.localStorage.setItem(saveKey, JSON.stringify(save));
    },
    { saveKey: SAVE_KEY, save: saveData },
  );
}

async function setRealmAndStones(page, realmId, spiritStones) {
  await page.evaluate(
    ({ saveKey, realm, stones }) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      save.player.realmId = realm;
      save.player.spiritStones = stones;
      save.player.cultivation = 0;
      save.lastSavedAt = Date.now();
      save.lastActiveAt = Date.now();
      window.localStorage.setItem(saveKey, JSON.stringify(save));
    },
    { saveKey: SAVE_KEY, realm: realmId, stones: spiritStones },
  );
}

async function setSpiritStones(page, spiritStones) {
  await page.evaluate(
    ({ saveKey, stones }) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      save.player.spiritStones = stones;
      save.lastSavedAt = Date.now();
      save.lastActiveAt = Date.now();
      window.localStorage.setItem(saveKey, JSON.stringify(save));
    },
    { saveKey: SAVE_KEY, stones: spiritStones },
  );
}

async function waitForTechniqueLevel(page, techniqueId, level) {
  await page.waitForFunction(
    ({ saveKey, id, expectedLevel }) =>
      JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").techniques?.[id] === expectedLevel,
    { saveKey: SAVE_KEY, id: techniqueId, expectedLevel: level },
  );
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

async function readRealmStat(page, label) {
  await page.getByTestId("tab-cultivation").click();
  const text = await page.evaluate((statLabel) => {
    const blocks = Array.from(document.querySelectorAll(".realm-row > div"));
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

