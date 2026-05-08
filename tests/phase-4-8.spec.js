import { expect, test } from "@playwright/test";

const SAVE_KEY = "yunshui-xiuxian-save-v1";
const APP_URL = "http://127.0.0.1:5173";

test("Phase 4.8 shop, immortal jade, test recharge, premium goods, limits, v10 migration, and mobile layout", async ({
  page,
}) => {
  test.setTimeout(90000);
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto(APP_URL);
  await page.evaluate((saveKey) => window.localStorage.removeItem(saveKey), SAVE_KEY);
  await page.reload();
  await expect(page.getByTestId("app-root")).toBeVisible();

  const initialSave = await readSave(page);
  expect(initialSave.version).toBe(12);
  expect(initialSave.shop.immortalJade).toBe(0);
  expect(initialSave.shop.records).toEqual([]);
  expect(initialSave.inventory.pills.heavenly_origin_pill).toBe(0);
  expect(initialSave.inventory.techniqueBooks.nine_turning_true_art).toBe(0);

  await writeLegacyV9Save(page, initialSave);
  await page.reload();
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").version === 12,
    SAVE_KEY,
  );

  const migratedSave = await readSave(page);
  expect(migratedSave.version).toBe(12);
  expect(migratedSave.player.name).toBe("v9商城迁移修士");
  expect(migratedSave.techniques.still_mind).toBe(2);
  expect(migratedSave.inventory.pills.dragon_blood_pill).toBe(1);
  expect(migratedSave.pillUsageCounts.dragon_blood_pill).toBe(0);
  expect(migratedSave.shop.immortalJade).toBe(0);
  expect(migratedSave.shop.purchases.shop_spirit_stone_small).toBe(0);
  expect(migratedSave.shop.records).toEqual([]);
  expect(migratedSave.inventory.techniqueBooks.nine_turning_true_art).toBe(0);
  expect(migratedSave.events.some((event) => event.text === "Phase 4.8 v9 迁移保留日志")).toBe(true);

  await page.getByTestId("tab-shop").click();
  await expect(page.getByRole("heading", { name: "坊市与仙玉阁" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "坊市", exact: true })).toBeVisible();
  await expect(page.getByText("测试充值，不产生真实支付。").first()).toBeVisible();
  await expect(page.getByTestId("shop-jade-balance")).toContainText("0");
  await expect(page.getByTestId("summary-immortal-jade")).toContainText("0");
  await page.getByTestId("shop-subtab-premium").click();
  await expect(page.getByRole("heading", { name: "仙玉阁", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "功法秘籍", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "灵石包", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "丹药", exact: true })).toBeVisible();

  await page.getByTestId("test-recharge-test_30").click();
  await expect(page.getByRole("status")).toContainText(/测试充值成功/);
  await expect(page.getByRole("status")).toContainText(/不产生真实支付/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").shop?.immortalJade === 300,
    SAVE_KEY,
  );
  await expect(page.getByTestId("shop-jade-balance")).toContainText("300");

  const beforeSmallBagSave = await readSave(page);
  await page.getByTestId("buy-shop-item-shop_spirit_stone_small").click();
  await expect(page.getByRole("status")).toContainText(/购买小袋灵石成功/);
  await page.waitForFunction(
    ({ saveKey, beforePacks }) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return save.shop?.immortalJade === 270 && save.inventory?.packs?.spirit_stone_pack_small === beforePacks + 1;
    },
    { saveKey: SAVE_KEY, beforePacks: beforeSmallBagSave.inventory.packs.spirit_stone_pack_small ?? 0 },
  );

  await page.getByTestId("buy-shop-item-shop_spirit_stone_small").click();
  await page.getByTestId("buy-shop-item-shop_spirit_stone_small").click();
  await page.waitForFunction(
    (saveKey) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return (
        save.shop?.immortalJade === 210 &&
        save.shop?.purchases?.shop_spirit_stone_small === 3 &&
        save.inventory?.packs?.spirit_stone_pack_small === 3
      );
    },
    SAVE_KEY,
  );
  await expect(page.getByTestId("shop-item-shop_spirit_stone_small")).toContainText(/每日限购：无/);

  await page.getByTestId("buy-shop-item-shop_technique_nine_turning_true").click();
  await expect(page.getByRole("status")).toContainText(/购买九转归真诀成功/);
  await page.waitForFunction(
    (saveKey) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return (
        save.shop?.immortalJade === 12 &&
        save.shop?.purchases?.shop_technique_nine_turning_true === 1 &&
        save.inventory?.techniqueBooks?.nine_turning_true_art === 1 &&
        !Object.prototype.hasOwnProperty.call(save.techniques ?? {}, "nine_turning_true_art")
      );
    },
    SAVE_KEY,
  );

  await page.getByTestId("tab-technique").click();
  await expect(page.getByTestId("technique-card-nine_turning_true_art")).toContainText(/九转归真诀/);
  await expect(page.getByTestId("technique-card-nine_turning_true_art")).toContainText(/未研习/);
  await expect(page.getByTestId("technique-upgrade-nine_turning_true_art")).toBeDisabled();
  await page.getByTestId("tab-inventory").click();
  await expect(page.getByTestId("inventory-technique-book-nine_turning_true_art")).toContainText(/拥有 1/);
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
  await page.getByTestId("tab-inventory").click();
  await page.getByTestId("inventory-use-pack-spirit_stone_pack_small").click();
  await expect(page.getByRole("status")).toContainText(/使用小袋灵石/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").player?.spiritStones >= 500,
    SAVE_KEY,
  );
  const cultivationRateBefore = await readCharacterStat(page, "修炼速度");
  await page.getByTestId("tab-technique").click();
  await page.getByTestId("technique-upgrade-nine_turning_true_art").click();
  await expect(page.getByRole("status")).toContainText(/九转归真诀提升至 1 层/);
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").techniques?.nine_turning_true_art === 1,
    SAVE_KEY,
  );
  const cultivationRateAfter = await readCharacterStat(page, "修炼速度");
  expect(cultivationRateAfter).toBeGreaterThan(cultivationRateBefore);

  await page.getByTestId("tab-shop").click();
  await page.getByTestId("test-recharge-test_128").click();
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").shop?.immortalJade >= 1292,
    SAVE_KEY,
  );
  await setRealm(page, "nascent_soul_early_1");
  await page.waitForFunction(
    (saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}").player?.realmId === "nascent_soul_early_1",
    SAVE_KEY,
  );
  await page.getByTestId("tab-shop").click();
  await page.getByTestId("shop-subtab-premium").click();
  await page.getByTestId("buy-shop-item-shop_pill_dragon_blood").click();
  await expect(page.getByRole("status")).toContainText(/购买龙血丹成功/);
  await page.waitForFunction(
    (saveKey) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return save.inventory?.pills?.dragon_blood_pill === 2 && save.shop?.records?.length >= 5;
    },
    SAVE_KEY,
  );

  const beforeRefresh = await readSave(page);
  await page.reload();
  const afterRefresh = await readSave(page);
  expect(afterRefresh.shop.immortalJade).toBe(beforeRefresh.shop.immortalJade);
  expect(afterRefresh.shop.records.length).toBe(beforeRefresh.shop.records.length);
  expect(afterRefresh.shop.purchases.shop_spirit_stone_small).toBe(3);
  expect(afterRefresh.shop.purchases.shop_technique_nine_turning_true).toBe(1);
  expect(afterRefresh.inventory.techniqueBooks.nine_turning_true_art).toBe(0);
  expect(afterRefresh.techniques.nine_turning_true_art).toBe(1);
  expect(afterRefresh.inventory.pills.dragon_blood_pill).toBe(2);
  await page.getByTestId("tab-shop").click();
  await expect(page.getByTestId("purchase-record-list")).toContainText(/龙血丹/);
  await expect(page.getByTestId("purchase-record-list")).toContainText(/九转归真诀/);

  const hpBefore = await readCharacterStat(page, "气血");
  await page.getByTestId("tab-alchemy").click();
  await page.getByTestId("use-pill-dragon_blood_pill").click();
  await expect(page.getByRole("status")).toContainText(/使用龙血丹/);
  await page.waitForFunction(
    (saveKey) => {
      const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
      return save.pillUsageCounts?.dragon_blood_pill === 1 && save.inventory?.pills?.dragon_blood_pill === 1;
    },
    SAVE_KEY,
  );
  const hpAfter = await readCharacterStat(page, "气血");
  expect(hpAfter).toBeGreaterThan(hpBefore);

  await setDragonBloodLimitReached(page);
  await page.reload();
  await page.getByTestId("tab-alchemy").click();
  await expect(page.getByTestId("pill-usage-dragon_blood_pill")).toContainText(/已服用 20 \/ 20/);
  await expect(page.getByTestId("use-pill-dragon_blood_pill")).toContainText(/已达服用上限/);
  await expect(page.getByTestId("use-pill-dragon_blood_pill")).toBeDisabled();
  await page.getByTestId("tab-shop").click();
  await page.getByTestId("shop-subtab-premium").click();
  await expect(page.getByTestId("shop-item-shop_pill_dragon_blood")).toContainText(/每日限购：无/);
  const limitSaveBefore = await readSave(page);
  await page.getByTestId("buy-shop-item-shop_pill_dragon_blood").click();
  await expect(page.getByRole("status")).toContainText(/购买龙血丹成功/);
  const limitSaveAfter = await readSave(page);
  expect(limitSaveAfter.inventory.pills.dragon_blood_pill).toBe(limitSaveBefore.inventory.pills.dragon_blood_pill + 1);

  await page.screenshot({ path: ".logs/phase-4-8-playwright-desktop.png", fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByTestId("app-root")).toBeVisible();
  await page.getByTestId("tab-shop").click();
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
  await page.screenshot({ path: ".logs/phase-4-8-playwright-mobile.png", fullPage: true });

  expect(pageErrors).toEqual([]);
});

async function writeLegacyV9Save(page, saveData) {
  await page.evaluate(
    ({ saveKey, save }) => {
      save.version = 9;
      save.player = {
        name: "v9商城迁移修士",
        realmId: "qi_refining_1",
        cultivation: 123,
        spiritStones: 180,
      };
      save.techniques = {
        ...save.techniques,
        still_mind: 2,
      };
      save.inventory = {
        ...save.inventory,
        pills: {
          ...save.inventory.pills,
          dragon_blood_pill: 1,
        },
      };
      save.pillUsageCounts = {
        ...save.pillUsageCounts,
        dragon_blood_pill: 0,
      };
      delete save.shop;
      save.events = [
        {
          id: "phase-4-8-v9-log",
          createdAt: Date.now() - 1000,
          type: "system",
          text: "Phase 4.8 v9 迁移保留日志",
        },
      ];
      save.lastSavedAt = Date.now();
      save.lastActiveAt = Date.now();
      window.localStorage.setItem(saveKey, JSON.stringify(save));
    },
    { saveKey: SAVE_KEY, save: saveData },
  );
}

async function setRealm(page, realmId) {
  const seedKey = `__phase_4_8_realm_seed_${Date.now()}`;

  await page.addInitScript(
    ({ saveKey, realm, flag }) => {
      if (window.sessionStorage.getItem(flag) === "1") {
        return;
      }

        const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
        save.player.realmId = realm;
        save.lastSavedAt = Date.now();
        save.lastActiveAt = Date.now();
        window.localStorage.setItem(saveKey, JSON.stringify(save));
      window.sessionStorage.setItem(flag, "1");
    },
    { saveKey: SAVE_KEY, realm: realmId, flag: seedKey },
  );
  await page.reload();
}

async function setDragonBloodLimitReached(page) {
  await page.evaluate((saveKey) => {
    const save = JSON.parse(window.localStorage.getItem(saveKey) ?? "{}");
    save.player.realmId = "nascent_soul_early_1";
    save.shop.immortalJade = 1000;
    save.inventory.pills.dragon_blood_pill = 1;
    save.pillUsageCounts.dragon_blood_pill = 20;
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

function parseNumber(text) {
  const matched = text.replace(/,/g, "").match(/-?\d+(\.\d+)?/);

  return matched ? Number(matched[0]) : 0;
}

async function readSave(page) {
  return page.evaluate((saveKey) => JSON.parse(window.localStorage.getItem(saveKey) ?? "{}"), SAVE_KEY);
}
