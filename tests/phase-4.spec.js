import { expect, test } from "@playwright/test";

const SAVE_KEY = "yunshui-xiuxian-save-v1";
const APP_URL = "http://127.0.0.1:5173";

test("Phase 4 treasure crafting, equipping, bonuses, save restore, rewards, and mobile layout", async ({ page }) => {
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
  await expect(page.getByRole("heading", { name: "洞府经营" })).toBeVisible();
  await page.getByTestId("tab-dungeon").click();
  await expect(page.getByRole("heading", { name: "秘境挑战" })).toBeVisible();
  await page.getByTestId("tab-alchemy").click();
  await expect(page.getByRole("heading", { name: "炼丹" })).toBeVisible();
  await page.getByTestId("tab-inventory").click();
  await expect(page.getByRole("heading", { name: "秘境材料" })).toBeVisible();
  await page.getByTestId("tab-logs").click();
  await expect(page.getByRole("heading", { name: "近况记录" })).toBeVisible();

  await page.getByTestId("tab-treasure").click();
  await expect(page.getByRole("heading", { name: "法宝炼养" })).toBeVisible();
  await expect(page.getByTestId("treasure-card-bamboo_sword")).toContainText(/青竹剑/);
  await expect(page.getByTestId("unlock-treasure-bamboo_sword")).toContainText(/缺残卷/);

  const initialSave = await readSave(page);
  expect(initialSave.version).toBe(12);
  expect(initialSave.treasures.owned.bamboo_sword.unlocked).toBe(false);
  expect(initialSave.treasures.equipped.attack).toBeNull();

  const baseAttack = await readCharacterStat(page, "攻击");
  const baseHp = await readCharacterStat(page, "气血");
  const baseRate = await readCharacterStat(page, "修炼速度");
  const basePower = await readRealmStat(page, "战力");

  await seedTreasureMaterials(page);
  await page.reload();
  await page.getByTestId("tab-treasure").click();

  await page.getByTestId("unlock-treasure-bamboo_sword").click();
  await expect(page.getByRole("status")).toContainText(/炼制青竹剑成功/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").treasures?.owned?.bamboo_sword?.unlocked === true,
    SAVE_KEY,
  );
  await expect(page.getByTestId("equip-treasure-bamboo_sword")).toContainText("装备");
  expect((await readSave(page)).treasures.equipped.attack).toBeNull();

  await page.getByTestId("equip-treasure-bamboo_sword").click();
  await expect(page.getByRole("status")).toContainText(/青竹剑已装备/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").treasures?.equipped?.attack === "bamboo_sword",
    SAVE_KEY,
  );
  const swordAttack = await readCharacterStat(page, "攻击");
  const swordPower = await readRealmStat(page, "战力");
  expect(swordAttack).toBeGreaterThan(baseAttack);
  expect(swordPower).toBeGreaterThan(basePower);

  await page.getByTestId("tab-treasure").click();
  await page.getByTestId("upgrade-treasure-bamboo_sword").click();
  await expect(page.getByRole("status")).toContainText(/青竹剑强化至 2 级/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").treasures?.owned?.bamboo_sword?.level === 2,
    SAVE_KEY,
  );
  const upgradedAttack = await readCharacterStat(page, "攻击");
  const upgradedPower = await readRealmStat(page, "战力");
  expect(upgradedAttack).toBeGreaterThan(swordAttack);
  expect(upgradedPower).toBeGreaterThan(swordPower);

  await page.getByTestId("tab-treasure").click();
  await craftAndEquipTreasure(page, "jade_pendant", "玄玉佩", "defense");
  const jadeHp = await readCharacterStat(page, "气血");
  expect(jadeHp).toBeGreaterThan(baseHp);

  await page.getByTestId("tab-treasure").click();
  await craftAndEquipTreasure(page, "yuan_cauldron", "归元鼎", "cultivation");
  const cauldronRate = await readCharacterStat(page, "修炼速度");
  expect(cauldronRate).toBeGreaterThan(baseRate);

  await page.getByTestId("tab-treasure").click();
  await craftAndEquipTreasure(page, "exploring_bell", "探幽铃", "exploration");
  await expect(page.getByTestId("treasure-card-exploring_bell")).toContainText(/炼制消耗：古修残卷 x1、洞府石 x1/);
  const afterBellSave = await readSave(page);
  expect(afterBellSave.treasures.equipped.exploration).toBe("exploring_bell");

  const stonesBeforeDungeon = afterBellSave.player.spiritStones;
  await page.getByTestId("tab-dungeon").click();
  await page.getByTestId("dungeon-challenge-qingyun_outskirts_1_1").click();
  await expect(page.getByRole("status")).toContainText(/开始挑战青云山外围 1-1/);
  await page.getByTestId("quick-settle-battle").click();
  await expect(page.getByRole("status")).toContainText(/挑战青云山外围 1-1胜利/);
  await expect(page.getByTestId("battle-reward")).toContainText(/灵石/);
  await page.waitForFunction(
    ({ saveKey, stonesBefore }) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").player?.spiritStones > stonesBefore,
    { saveKey: SAVE_KEY, stonesBefore: stonesBeforeDungeon },
  );
  await page.getByTestId("tab-logs").click();
  await expect(page.getByText(/探幽铃生效/)).toBeVisible();

  await page.reload();
  await page.getByTestId("tab-treasure").click();
  const restoredSave = await readSave(page);
  expect(restoredSave.treasures.owned.bamboo_sword.level).toBe(2);
  expect(restoredSave.treasures.owned.jade_pendant.unlocked).toBe(true);
  expect(restoredSave.treasures.owned.yuan_cauldron.unlocked).toBe(true);
  expect(restoredSave.treasures.owned.exploring_bell.unlocked).toBe(true);
  expect(restoredSave.treasures.equipped.attack).toBe("bamboo_sword");
  expect(restoredSave.treasures.equipped.defense).toBe("jade_pendant");
  expect(restoredSave.treasures.equipped.cultivation).toBe("yuan_cauldron");
  expect(restoredSave.treasures.equipped.exploration).toBe("exploring_bell");
  await expect(page.getByTestId("equip-treasure-bamboo_sword")).toContainText("已装备");

  await page.screenshot({ path: ".logs/phase-4-playwright-desktop.png", fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByTestId("app-root")).toBeVisible();
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
  await page.screenshot({ path: ".logs/phase-4-playwright-mobile.png", fullPage: true });

  expect(pageErrors).toEqual([]);
});

test("Phase 4 migrates v5 saves to current version without losing cave, inventory, pills, or pill bonuses", async ({ page }) => {
  await page.goto(APP_URL);
  await page.evaluate((saveKey) => window.localStorage.removeItem(saveKey), SAVE_KEY);
  await page.reload();
  const save = await readSave(page);

  await page.evaluate(
    ({ saveKey, saveData }) => {
      saveData.version = 5;
      saveData.cave = {
        gatheringArrayLevel: 4,
        herbGardenLevel: 3,
        alchemyRoomLevel: 2,
      };
      saveData.inventory.materials = {
        spirit_grass: 12.5,
        beast_bone: 4,
        ancient_scroll: 3,
        cave_stone: 6,
      };
      saveData.inventory.pills = {
        qi_gathering_pill: 1,
        yuan_nourishing_pill: 2,
        body_tempering_pill: 0,
        spirit_condensing_pill: 1,
      };
      saveData.pillBonuses = {
        hpBonus: 20,
        attackBonus: 6,
        defenseBonus: 3,
      };
      delete saveData.treasures;
      window.localStorage.setItem(saveKey, JSON.stringify(saveData));
    },
    { saveKey: SAVE_KEY, saveData: save },
  );

  await page.reload();
  await page.waitForFunction((saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").version === 12, SAVE_KEY);
  const migratedSave = await readSave(page);

  expect(migratedSave.cave.gatheringArrayLevel).toBe(4);
  expect(migratedSave.cave.herbGardenLevel).toBe(3);
  expect(migratedSave.cave.alchemyRoomLevel).toBe(2);
  expect(migratedSave.inventory.materials.spirit_grass).toBeGreaterThanOrEqual(12.5);
  expect(migratedSave.inventory.materials.ancient_scroll).toBe(3);
  expect(migratedSave.inventory.materials.cave_stone).toBe(6);
  expect(migratedSave.inventory.pills.qi_gathering_pill).toBe(1);
  expect(migratedSave.inventory.pills.yuan_nourishing_pill).toBe(2);
  expect(migratedSave.pillBonuses.hpBonus).toBe(20);
  expect(migratedSave.pillBonuses.attackBonus).toBe(6);
  expect(migratedSave.pillBonuses.defenseBonus).toBe(3);
  expect(migratedSave.treasures.owned.bamboo_sword.unlocked).toBe(false);
  expect(migratedSave.treasures.owned.jade_pendant.level).toBe(0);
  expect(migratedSave.treasures.equipped.attack).toBeNull();
  expect(migratedSave.treasures.equipped.defense).toBeNull();
  expect(migratedSave.treasures.equipped.cultivation).toBeNull();
  expect(migratedSave.treasures.equipped.exploration).toBeNull();
});

async function craftAndEquipTreasure(page, treasureId, treasureName, slot) {
  await page.getByTestId(`unlock-treasure-${treasureId}`).click();
  await expect(page.getByRole("status")).toContainText(new RegExp(`炼制${treasureName}成功`));
  await page.getByTestId(`equip-treasure-${treasureId}`).click();
  await expect(page.getByRole("status")).toContainText(new RegExp(`${treasureName}已装备`));
  await page.waitForFunction(
    ({ saveKey, expectedSlot, expectedTreasure }) =>
      JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").treasures?.equipped?.[expectedSlot] === expectedTreasure,
    { saveKey: SAVE_KEY, expectedSlot: slot, expectedTreasure: treasureId },
  );
}

async function seedTreasureMaterials(page) {
  await page.evaluate((saveKey) => {
    const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
    save.player.spiritStones = 1000;
    save.inventory.materials = {
      ...save.inventory.materials,
      spirit_grass: 10,
      beast_bone: 4,
      ancient_scroll: 10,
      cave_stone: 10,
    };
    save.lastSavedAt = Date.now();
    save.lastActiveAt = Date.now();
    window.localStorage.setItem(saveKey, JSON.stringify(save));
  }, SAVE_KEY);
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

