import { INVENTORY_ITEM_CONFIGS } from "../data/items";
import { PACK_CONFIGS } from "../data/packs";
import { PILL_CONFIGS } from "../data/pills";
import { SHOP_ITEM_CONFIGS, TEST_RECHARGE_TIERS } from "../data/shop";
import { TECHNIQUE_CONFIGS } from "../data/techniques";
import type {
  ActionResult,
  GameState,
  InventoryItemConfig,
  PackConfig,
  PillConfig,
  ShopCurrency,
  ShopItemConfig,
  ShopItemId,
  ShopPurchaseRecord,
  ShopState,
  TechniqueConfig,
  TestRechargeTier,
} from "../../types/game";
import { getRealmConfig } from "./selectors";

export interface ShopPurchaseCheckResult {
  item: ShopItemConfig | null;
  canPurchase: boolean;
  reason: string;
  dailyCount: number;
  totalCount: number;
}

const MAX_PURCHASE_RECORDS = 50;

// 创建商城默认状态，v10 新存档和旧档迁移都复用这份纯数据。
export function getDefaultShopState(): ShopState {
  return {
    immortalJade: 0,
    purchases: Object.fromEntries(SHOP_ITEM_CONFIGS.map((item) => [item.id, 0])),
    dailyPurchases: {},
    records: [],
  };
}

// 测试充值只增加本地仙玉，不触发任何真实支付或外部 SDK。
export function applyTestRecharge(state: GameState, tierId: string): ActionResult {
  const tier = TEST_RECHARGE_TIERS.find((item) => item.id === tierId);

  if (!tier) {
    return {
      state,
      ok: false,
      message: "未找到测试充值档位。",
    };
  }

  const shop = normalizeShopState(state.shop);

  return {
    state: {
      ...state,
      shop: {
        ...shop,
        immortalJade: shop.immortalJade + tier.jade,
      },
    },
    ok: true,
    message: `测试充值成功，获得仙玉 +${tier.jade}。测试充值，不产生真实支付。`,
  };
}

// 检查商品是否可购买，失败原因由系统统一生成，UI 只负责展示。
export function canPurchaseShopItem(
  state: GameState,
  itemId: ShopItemId,
  now = Date.now(),
): ShopPurchaseCheckResult {
  const item = getShopItemConfig(itemId);
  const shop = normalizeShopState(state.shop);

  if (!item) {
    return {
      item: null,
      canPurchase: false,
      reason: "未找到商城商品",
      dailyCount: 0,
      totalCount: 0,
    };
  }

  const dailyCount = getDailyPurchaseCount(state, item.id, now);
  const totalCount = shop.purchases[item.id] ?? 0;
  const unlockRealmReached =
    !item.unlockRealm || getRealmConfig(state.player.realmId).level >= getRealmConfig(item.unlockRealm).level;

  if (!unlockRealmReached) {
    return {
      item,
      canPurchase: false,
      reason: "境界未达到",
      dailyCount,
      totalCount,
    };
  }

  if (item.totalLimit !== undefined && totalCount >= item.totalLimit) {
    return {
      item,
      canPurchase: false,
      reason: "总限购已达",
      dailyCount,
      totalCount,
    };
  }

  if (isDailyLimitReached(state, item.id, now)) {
    return {
      item,
      canPurchase: false,
      reason: "今日限购已达",
      dailyCount,
      totalCount,
    };
  }

  if (item.currency === "immortal_jade" && shop.immortalJade < item.price) {
    return {
      item,
      canPurchase: false,
      reason: "仙玉不足",
      dailyCount,
      totalCount,
    };
  }

  if (item.currency === "spirit_stones" && state.player.spiritStones < item.price) {
    return {
      item,
      canPurchase: false,
      reason: "灵石不足",
      dailyCount,
      totalCount,
    };
  }

  return {
    item,
    canPurchase: true,
    reason: "可购买",
    dailyCount,
    totalCount,
  };
}

// 执行商城购买，只修改本地存档状态，并保留最近 50 条购买记录。
export function purchaseShopItem(state: GameState, itemId: ShopItemId, now = Date.now()): ActionResult {
  const check = canPurchaseShopItem(state, itemId, now);

  if (!check.item) {
    return {
      state,
      ok: false,
      message: "未找到商城商品。",
    };
  }

  if (!check.canPurchase) {
    return {
      state,
      ok: false,
      message: `${check.item.name}购买失败：${check.reason}。`,
    };
  }

  const item = check.item;
  const today = getLocalDateKey(now);
  const shop = normalizeShopState(state.shop);
  const dailyCount = check.dailyCount + 1;
  const totalCount = check.totalCount + 1;
  const paidState = spendShopCurrency(state, item);
  const nextShop: ShopState = {
    ...shop,
    immortalJade: item.currency === "immortal_jade" ? shop.immortalJade - item.price : shop.immortalJade,
    purchases: {
      ...shop.purchases,
      [item.id]: totalCount,
    },
    dailyPurchases: {
      ...shop.dailyPurchases,
      [item.id]: {
        date: today,
        count: dailyCount,
      },
    },
    records: [
      createPurchaseRecord(item, now),
      ...shop.records,
    ].slice(0, MAX_PURCHASE_RECORDS),
  };
  const rewardedState = applyShopReward(
    {
      ...paidState,
      shop: nextShop,
    },
    item,
  );
  const limitNotice =
    typeof item.dailyLimit === "number" && dailyCount >= item.dailyLimit
      ? `${item.name}今日限购已达。`
      : "";
  const areaName = getShopAreaName(item);

  return {
    state: rewardedState,
    ok: true,
    message: `${areaName}购买${item.name}成功，消耗${formatShopCurrency(item.currency)} ${item.price}，${formatShopReward(
      item,
    )}。${limitNotice}`,
  };
}

// 获取某个商品当天购买次数，日期变化后自动视为 0。
export function getDailyPurchaseCount(state: GameState, itemId: ShopItemId, now = Date.now()): number {
  const item = getShopItemConfig(itemId);

  if (typeof item?.dailyLimit !== "number") {
    return 0;
  }

  const shop = normalizeShopState(state.shop);
  const daily = shop.dailyPurchases[itemId];

  if (!daily || daily.date !== getLocalDateKey(now)) {
    return 0;
  }

  return Math.max(0, Math.floor(daily.count));
}

// 判断每日限购是否已经达到，供系统和按钮状态复用。
export function isDailyLimitReached(state: GameState, itemId: ShopItemId, now = Date.now()): boolean {
  const item = getShopItemConfig(itemId);

  return typeof item?.dailyLimit === "number" && getDailyPurchaseCount(state, itemId, now) >= item.dailyLimit;
}

// 返回最近购买记录，保持最新记录在前。
export function getPurchaseRecords(state: GameState): ShopPurchaseRecord[] {
  return normalizeShopState(state.shop).records;
}

// 规范化商城存档，兼容 v9 及更早缺失 shop 字段的存档。
export function normalizeShopState(input: unknown): ShopState {
  const fallback = getDefaultShopState();

  if (!input || typeof input !== "object") {
    return fallback;
  }

  const source = input as Partial<ShopState>;
  const purchases = { ...fallback.purchases };
  const dailyPurchases: ShopState["dailyPurchases"] = {};

  if (source.purchases && typeof source.purchases === "object") {
    for (const [itemId, value] of Object.entries(source.purchases)) {
      purchases[itemId] = typeof value === "number" ? Math.max(0, Math.floor(value)) : 0;
    }
  }

  if (source.dailyPurchases && typeof source.dailyPurchases === "object") {
    for (const [itemId, value] of Object.entries(source.dailyPurchases)) {
      if (!value || typeof value !== "object") {
        continue;
      }

      dailyPurchases[itemId] = {
        date: typeof value.date === "string" ? value.date : "",
        count: typeof value.count === "number" ? Math.max(0, Math.floor(value.count)) : 0,
      };
    }
  }

  return {
    immortalJade:
      typeof source.immortalJade === "number" ? Math.max(0, Math.floor(source.immortalJade)) : 0,
    purchases,
    dailyPurchases,
    records: normalizePurchaseRecords(source.records),
  };
}

// 格式化商品奖励，避免商城 UI 写死奖励名称。
export function formatShopReward(item: ShopItemConfig): string {
  if (item.reward.type === "spirit_stones") {
    return `获得灵石 x${item.reward.amount}`;
  }

  if (item.reward.type === "pill") {
    const pill = getPillConfig(item.reward.pillId);

    return `获得${pill?.name ?? "丹药"} x${item.reward.amount}，已进入背包`;
  }

  if (item.reward.type === "material") {
    const material = getInventoryItemConfig(item.reward.itemId);

    return `获得${material?.name ?? "材料"} x${item.reward.amount}，已进入背包`;
  }

  if (item.reward.type === "pack") {
    const pack = getPackConfig(item.reward.packId);

    return `获得${pack?.name ?? "礼包"} x${item.reward.amount}，已进入背包`;
  }

  const technique = getTechniqueConfig(item.reward.techniqueId);

  return `获得${technique?.name ?? item.name}秘籍 x1，已进入背包`;
}

// 获取测试充值档位，供商城 UI 展示。
export function getTestRechargeTiers(): TestRechargeTier[] {
  return TEST_RECHARGE_TIERS;
}

function getShopItemConfig(itemId: ShopItemId): ShopItemConfig | null {
  return SHOP_ITEM_CONFIGS.find((item) => item.id === itemId) ?? null;
}

function applyShopReward(state: GameState, item: ShopItemConfig): GameState {
  if (item.reward.type === "spirit_stones") {
    return {
      ...state,
      player: {
        ...state.player,
        spiritStones: state.player.spiritStones + item.reward.amount,
      },
    };
  }

  if (item.reward.type === "pill") {
    return {
      ...state,
      inventory: {
        ...state.inventory,
        pills: {
          ...state.inventory.pills,
          [item.reward.pillId]: (state.inventory.pills[item.reward.pillId] ?? 0) + item.reward.amount,
        },
      },
    };
  }

  if (item.reward.type === "material") {
    return {
      ...state,
      inventory: {
        ...state.inventory,
        materials: {
          ...state.inventory.materials,
          [item.reward.itemId]: (state.inventory.materials[item.reward.itemId] ?? 0) + item.reward.amount,
        },
      },
    };
  }

  if (item.reward.type === "pack") {
    return {
      ...state,
      inventory: {
        ...state.inventory,
        packs: {
          ...state.inventory.packs,
          [item.reward.packId]: (state.inventory.packs[item.reward.packId] ?? 0) + item.reward.amount,
        },
      },
    };
  }

  return {
    ...state,
    inventory: {
      ...state.inventory,
      techniqueBooks: {
        ...state.inventory.techniqueBooks,
        [item.reward.techniqueId]: (state.inventory.techniqueBooks[item.reward.techniqueId] ?? 0) + 1,
      },
    },
  };
}

function createPurchaseRecord(item: ShopItemConfig, now: number): ShopPurchaseRecord {
  return {
    id: `${now}-${item.id}`,
    itemId: item.id,
    itemName: item.name,
    costAmount: item.price,
    costCurrency: item.currency,
    costJade: item.currency === "immortal_jade" ? item.price : 0,
    purchasedAt: now,
  };
}

function normalizePurchaseRecords(records: unknown): ShopPurchaseRecord[] {
  if (!Array.isArray(records)) {
    return [];
  }

  return records
    .map((record, index) => normalizePurchaseRecord(record, index))
    .filter((record): record is ShopPurchaseRecord => record !== null)
    .slice(0, MAX_PURCHASE_RECORDS);
}

function normalizePurchaseRecord(record: unknown, index: number): ShopPurchaseRecord | null {
  if (!record || typeof record !== "object") {
    return null;
  }

  const source = record as Partial<ShopPurchaseRecord>;

  if (typeof source.itemId !== "string" || typeof source.itemName !== "string") {
    return null;
  }

  const purchasedAt = typeof source.purchasedAt === "number" ? Math.max(0, source.purchasedAt) : Date.now();

  return {
    id: typeof source.id === "string" ? source.id : `${purchasedAt}-${index}`,
    itemId: source.itemId,
    itemName: source.itemName,
    costAmount:
      typeof source.costAmount === "number"
        ? Math.max(0, Math.floor(source.costAmount))
        : typeof source.costJade === "number"
          ? Math.max(0, Math.floor(source.costJade))
          : 0,
    costCurrency: source.costCurrency === "spirit_stones" ? "spirit_stones" : "immortal_jade",
    costJade: typeof source.costJade === "number" ? Math.max(0, Math.floor(source.costJade)) : 0,
    purchasedAt,
  };
}

function getTechniqueConfig(techniqueId: string): TechniqueConfig | null {
  return TECHNIQUE_CONFIGS.find((technique) => technique.id === techniqueId) ?? null;
}

function getPillConfig(pillId: string): PillConfig | null {
  return PILL_CONFIGS.find((pill) => pill.id === pillId) ?? null;
}

function getInventoryItemConfig(itemId: string): InventoryItemConfig | null {
  return INVENTORY_ITEM_CONFIGS.find((item) => item.id === itemId) ?? null;
}

// 查询礼包配置，用于商城购买反馈展示。
function getPackConfig(packId: string): PackConfig | null {
  return PACK_CONFIGS.find((pack) => pack.id === packId) ?? null;
}

function spendShopCurrency(state: GameState, item: ShopItemConfig): GameState {
  if (item.currency === "spirit_stones") {
    return {
      ...state,
      player: {
        ...state.player,
        spiritStones: state.player.spiritStones - item.price,
      },
    };
  }

  return state;
}

function getShopAreaName(item: ShopItemConfig): string {
  return item.area === "market" ? "坊市" : "仙玉阁";
}

export function formatShopCurrency(currency: ShopCurrency): string {
  return currency === "spirit_stones" ? "灵石" : "仙玉";
}

function getLocalDateKey(now: number): string {
  const date = new Date(now);
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}
