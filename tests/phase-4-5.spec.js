import { expect, test } from "@playwright/test";

const SAVE_KEY = "yunshui-xiuxian-save-v1";
const APP_URL = "http://127.0.0.1:5173";

test("Phase 4.5 traditional realms, stage progress, rewards, treasure bonus, and mobile layout", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto(APP_URL);
  await page.evaluate((saveKey) => window.localStorage.removeItem(saveKey), SAVE_KEY);
  await page.reload();
  await expect(page.getByTestId("app-root")).toBeVisible();

  const baseSave = await readSave(page);
  await page.evaluate(
    ({ saveKey, saveData }) => {
      saveData.version = 6;
      saveData.player = {
        ...saveData.player,
        realmId: "yin_qi",
        cultivation: 80,
        spiritStones: 250,
      };
      saveData.cave = {
        gatheringArrayLevel: 2,
        herbGardenLevel: 2,
        alchemyRoomLevel: 1,
      };
      saveData.inventory.materials = {
        spirit_grass: 12,
        beast_bone: 3,
        ancient_scroll: 4,
        cave_stone: 5,
      };
      saveData.inventory.pills = {
        qi_gathering_pill: 0,
        yuan_nourishing_pill: 1,
        body_tempering_pill: 0,
        spirit_condensing_pill: 0,
      };
      saveData.pillBonuses = {
        hpBonus: 10,
        attackBonus: 2,
        defenseBonus: 1,
      };
      saveData.events = [
        {
          id: "legacy-event",
          createdAt: Date.now() - 1000,
          type: "system",
          text: "旧日志保留",
        },
      ];
      saveData.dungeon = {
        lastDungeonId: "qingyun_outskirts",
        lastChallengeAt: Date.now() - 2000,
        lastResult: "defeat",
        totalWins: 0,
        totalLosses: 1,
      };
      delete saveData.dungeonProgress;
      saveData.lastSavedAt = Date.now();
      saveData.lastActiveAt = Date.now();
      window.localStorage.setItem(saveKey, JSON.stringify(saveData));
    },
    { saveKey: SAVE_KEY, saveData: baseSave },
  );

  await page.reload();
  await page.waitForFunction((saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").version === 12, SAVE_KEY);
  let migratedSave = await readSave(page);

  expect(migratedSave.version).toBe(12);
  expect(migratedSave.player.realmId).toBe("qi_refining_1");
  expect(migratedSave.cave.gatheringArrayLevel).toBe(2);
  expect(migratedSave.inventory.materials.ancient_scroll).toBe(4);
  expect(migratedSave.inventory.pills.yuan_nourishing_pill).toBe(1);
  expect(migratedSave.pillBonuses.hpBonus).toBe(10);
  expect(migratedSave.treasures.owned.bamboo_sword.unlocked).toBe(false);
  expect(migratedSave.events.some((event) => event.text === "旧日志保留")).toBe(true);
  expect(migratedSave.dungeon.lastDungeonId).toBe("qingyun_outskirts_1_1");
  expect(migratedSave.dungeonProgress.recentResults.qingyun_outskirts_1_1.result).toBe("lose");

  await expect(page.locator(".realm-row").getByText("炼气期", { exact: true })).toBeVisible();
  await expect(page.locator(".realm-row").getByText("炼气一层", { exact: true })).toBeVisible();
  await expect(page.getByText(/突破消耗：修为 80 · 灵石 20/)).toBeVisible();

  await page.getByTestId("breakthrough-button").click();
  await expect(page.getByRole("status")).toContainText(/突破成功，踏入炼气二层/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").player?.realmId === "qi_refining_2",
    SAVE_KEY,
  );

  await page.evaluate((saveKey) => {
    const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
    save.player.realmId = "qi_refining_perfect";
    save.player.cultivation = 2450;
    save.player.spiritStones = 1000;
    save.inventory.pills.qi_gathering_pill = 0;
    save.dungeonProgress = {
      clearedStages: [],
      recentResults: {},
    };
    save.dungeon = {
      lastDungeonId: null,
      lastChallengeAt: null,
      lastResult: null,
      totalWins: 0,
      totalLosses: 0,
      clearedStages: [],
      recentResults: {},
    };
    save.lastSavedAt = Date.now();
    save.lastActiveAt = Date.now();
    window.localStorage.setItem(saveKey, JSON.stringify(save));
  }, SAVE_KEY);
  await page.reload();
  await expect(page.getByText(/突破材料 聚气丹 x1/)).toBeVisible();
  await expect(page.getByText(/材料不足：聚气丹缺 1/)).toBeVisible();
  await expect(page.getByTestId("breakthrough-button")).toContainText("缺少突破材料");

  await page.getByTestId("tab-dungeon").click();
  await expect(page.getByRole("heading", { name: "青云山外围", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "迷雾森林", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "古修洞府", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "幽竹涧", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "归墟残台", exact: true })).toBeVisible();
  await expect(page.getByTestId("dungeon-stage-qingyun_outskirts_1_1")).toContainText(/未首通/);
  await expect(page.getByTestId("dungeon-stage-mist_forest_2_1")).toContainText(/境界不足/);

  await page.getByTestId("dungeon-challenge-qingyun_outskirts_1_1").click();
  await expect(page.getByRole("status")).toContainText(/开始挑战青云山外围 1-1/);
  await page.getByTestId("quick-settle-battle").click();
  await expect(page.getByRole("status")).toContainText(/首次通关奖励/);
  await expect(page.getByTestId("battle-reward")).toContainText(/首次通关奖励/);
  await page.waitForFunction(
    (saveKey) =>
      JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").dungeonProgress?.clearedStages?.includes(
        "qingyun_outskirts_1_1",
      ),
    SAVE_KEY,
  );

  migratedSave = await readSave(page);
  expect(migratedSave.dungeonProgress.clearedStages).toContain("qingyun_outskirts_1_1");
  expect(migratedSave.dungeonProgress.recentResults.qingyun_outskirts_1_1.result).toBe("win");

  await page.getByTestId("continue-challenge").click();
  await expect(page.getByRole("status")).toContainText(/开始挑战青云山外围 1-1/);
  await page.getByTestId("quick-settle-battle").click();
  await expect(page.getByRole("status")).toContainText(/重复挑战奖励/);
  await expect(page.getByTestId("battle-reward")).toContainText(/重复挑战奖励/);

  await page.reload();
  await page.getByTestId("tab-dungeon").click();
  await expect(page.getByTestId("dungeon-stage-qingyun_outskirts_1_1")).toContainText(/已首通/);

  await page.addInitScript(
    ({ saveKey, flag }) => {
      if (window.sessionStorage.getItem(flag) === "1") {
        return;
      }

      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      save.treasures.owned.exploring_bell = {
        unlocked: true,
        level: 1,
      };
      save.treasures.equipped.exploration = "exploring_bell";
      save.lastSavedAt = Date.now();
      save.lastActiveAt = Date.now();
      window.localStorage.setItem(saveKey, JSON.stringify(save));
      window.sessionStorage.setItem(flag, "1");
    },
    { saveKey: SAVE_KEY, flag: `__phase_4_5_treasure_seed_${Date.now()}` },
  );
  await page.reload();
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").treasures?.equipped?.exploration === "exploring_bell",
    SAVE_KEY,
  );
  await page.getByTestId("tab-dungeon").click();
  await page.getByTestId("dungeon-challenge-qingyun_outskirts_1_1").click();
  await page.getByTestId("quick-settle-battle").click();
  await expect(page.getByRole("status")).toContainText(/重复挑战奖励/);
  await page.getByTestId("tab-logs").click();
  await expect(page.getByText(/探幽铃生效/)).toBeVisible();

  await page.getByTestId("tab-dungeon").click();
  await page.screenshot({ path: ".logs/phase-4-5-playwright-desktop.png", fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByTestId("app-root")).toBeVisible();
  await page.getByTestId("tab-dungeon").click();
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
  await page.screenshot({ path: ".logs/phase-4-5-playwright-mobile.png", fullPage: true });

  expect(pageErrors).toEqual([]);
});

async function readSave(page) {
  return page.evaluate((saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}"), SAVE_KEY);
}

