import { INVENTORY_ITEM_CONFIGS } from "../data/items";
import { PILL_CONFIGS } from "../data/pills";
import { TECHNIQUE_CONFIGS } from "../data/techniques";
import type {
  GameState,
  InventoryItemId,
  InventoryState,
  MaterialInventoryState,
  PackInventoryState,
  PillInventoryState,
  RewardBundle,
  RewardDropTable,
  TechniqueBookInventoryState,
} from "../../types/game";
import { calculateDerivedStats } from "./selectors";

// 创建基础材料背包，秘境奖励和炼丹消耗都复用这份默认结构。
export function createEmptyMaterialInventory(): MaterialInventoryState {
  return Object.fromEntries(
    INVENTORY_ITEM_CONFIGS.map((item) => [item.id, 0]),
  ) as MaterialInventoryState;
}

// 创建基础丹药背包，老存档缺少 pills 字段时可直接补齐。
export function createEmptyPillInventory(): PillInventoryState {
  return Object.fromEntries(PILL_CONFIGS.map((pill) => [pill.id, 0])) as PillInventoryState;
}

// 创建功法秘籍背包，商城购买后先进入这里，研习后才写入功法等级。
export function createEmptyTechniqueBookInventory(): TechniqueBookInventoryState {
  return Object.fromEntries(
    TECHNIQUE_CONFIGS.map((technique) => [technique.id, 0]),
  ) as TechniqueBookInventoryState;
}

// 创建礼包背包，商城礼包购买后会写入这里并由背包手动使用。
export function createEmptyPackInventory(): PackInventoryState {
  return {};
}

// 创建完整背包，Phase 4.8.1 起区分材料、丹药、功法秘籍和礼包。
export function createEmptyInventory(): InventoryState {
  return {
    materials: createEmptyMaterialInventory(),
    pills: createEmptyPillInventory(),
    techniqueBooks: createEmptyTechniqueBookInventory(),
    packs: createEmptyPackInventory(),
  };
}

// 兼容平铺材料老存档和异常存档，保证材料与丹药都有非负整数数量。
export function normalizeInventory(input: unknown): InventoryState {
  const fallback = createEmptyInventory();

  if (!input || typeof input !== "object") {
    return fallback;
  }

  const source = input as {
    materials?: Partial<Record<InventoryItemId, unknown>>;
    pills?: Partial<Record<string, unknown>>;
    techniqueBooks?: Partial<Record<string, unknown>>;
    packs?: Partial<Record<string, unknown>>;
  } & Partial<Record<InventoryItemId, unknown>>;
  const materialSource =
    source.materials && typeof source.materials === "object" ? source.materials : source;
  const inventory: InventoryState = {
    materials: { ...fallback.materials },
    pills: { ...fallback.pills },
    techniqueBooks: { ...fallback.techniqueBooks },
    packs: { ...fallback.packs },
  };

  for (const item of INVENTORY_ITEM_CONFIGS) {
    const value = materialSource[item.id];
    inventory.materials[item.id] =
      typeof value === "number" ? normalizeMaterialAmount(item.id, value) : 0;
  }

  for (const pill of PILL_CONFIGS) {
    const value = source.pills?.[pill.id];
    inventory.pills[pill.id] = typeof value === "number" ? Math.max(0, Math.floor(value)) : 0;
  }

  if (source.techniqueBooks && typeof source.techniqueBooks === "object") {
    for (const technique of TECHNIQUE_CONFIGS) {
      const value = source.techniqueBooks[technique.id];
      inventory.techniqueBooks[technique.id] =
        typeof value === "number" ? Math.max(0, Math.floor(value)) : 0;
    }
  }

  if (source.packs && typeof source.packs === "object") {
    for (const [packId, value] of Object.entries(source.packs)) {
      inventory.packs[packId] = typeof value === "number" ? Math.max(0, Math.floor(value)) : 0;
    }
  }

  return inventory;
}

// 根据掉落表生成一次实际奖励。
export function rollReward(dropTable: RewardDropTable): RewardBundle {
  const reward = createEmptyReward();

  if (dropTable.spiritStones) {
    reward.spiritStones = rollAmount(dropTable.spiritStones.min, dropTable.spiritStones.max);
  }

  if (dropTable.cultivation) {
    reward.cultivation = rollAmount(dropTable.cultivation.min, dropTable.cultivation.max);
  }

  for (const item of INVENTORY_ITEM_CONFIGS) {
    const range = dropTable.items?.[item.id];

    if (range) {
      reward.items[item.id] = rollAmount(range.min, range.max);
    }
  }

  for (const pill of PILL_CONFIGS) {
    const range = dropTable.pills?.[pill.id];

    if (range) {
      reward.pills[pill.id] = rollAmount(range.min, range.max);
    }
  }

  return reward;
}

// 合并多段奖励，供秘境基础掉落和怪物掉落叠加。
export function mergeRewards(...rewards: RewardBundle[]): RewardBundle {
  const merged = createEmptyReward();

  for (const reward of rewards) {
    merged.spiritStones += reward.spiritStones;
    merged.cultivation += reward.cultivation;

    for (const item of INVENTORY_ITEM_CONFIGS) {
      const amount = reward.items[item.id] ?? 0;

      if (amount > 0) {
        merged.items[item.id] = (merged.items[item.id] ?? 0) + amount;
      }
    }

    for (const pill of PILL_CONFIGS) {
      const amount = reward.pills[pill.id] ?? 0;

      if (amount > 0) {
        merged.pills[pill.id] = (merged.pills[pill.id] ?? 0) + amount;
      }
    }
  }

  return merged;
}

// 发放奖励到可存档状态，灵石和修为进入角色，材料与丹药进入背包。
export function grantReward(state: GameState, reward: RewardBundle): GameState {
  const materials = { ...state.inventory.materials };
  const pills = { ...state.inventory.pills };

  for (const item of INVENTORY_ITEM_CONFIGS) {
    const amount = reward.items[item.id] ?? 0;

    if (amount > 0) {
      materials[item.id] = (materials[item.id] ?? 0) + amount;
    }
  }

  for (const pill of PILL_CONFIGS) {
    const amount = reward.pills[pill.id] ?? 0;

    if (amount > 0) {
      pills[pill.id] = (pills[pill.id] ?? 0) + amount;
    }
  }

  return {
    ...state,
    player: {
      ...state.player,
      cultivation: state.player.cultivation + reward.cultivation,
      spiritStones: state.player.spiritStones + reward.spiritStones,
    },
    inventory: {
      ...state.inventory,
      materials,
      pills,
    },
  };
}

// 应用秘境奖励加成；探幽铃和功法资源加成都通过派生属性统一读取。
export function applyDungeonRewardBonuses(state: GameState, reward: RewardBundle): RewardBundle {
  const stats = calculateDerivedStats(state);
  const spiritStoneBonus =
    stats.treasureDungeonSpiritStoneRewardBonusRate + stats.techniqueDungeonSpiritStoneRewardBonusRate;

  if (spiritStoneBonus <= 0 || reward.spiritStones <= 0) {
    return reward;
  }

  return {
    ...reward,
    spiritStones: Math.floor(reward.spiritStones * (1 + spiritStoneBonus)),
  };
}

// 格式化本次奖励，用于战斗日志和结算展示。
export function formatRewardBundle(reward: RewardBundle): string {
  const parts: string[] = [];

  if (reward.spiritStones > 0) {
    parts.push(`灵石 x${reward.spiritStones}`);
  }

  if (reward.cultivation > 0) {
    parts.push(`修为 x${reward.cultivation}`);
  }

  for (const item of INVENTORY_ITEM_CONFIGS) {
    const amount = reward.items[item.id] ?? 0;

    if (amount > 0) {
      parts.push(`${item.name} x${amount}`);
    }
  }

  for (const pill of PILL_CONFIGS) {
    const amount = reward.pills[pill.id] ?? 0;

    if (amount > 0) {
      parts.push(`${pill.name} x${amount}`);
    }
  }

  return parts.length > 0 ? parts.join("、") : "无";
}

// 格式化掉落范围，避免 UI 组件写死秘境产出名称。
export function formatDropTable(dropTable: RewardDropTable): string {
  const parts: string[] = [];

  if (dropTable.spiritStones) {
    parts.push(`灵石 ${formatRange(dropTable.spiritStones.min, dropTable.spiritStones.max)}`);
  }

  if (dropTable.cultivation) {
    parts.push(`修为 ${formatRange(dropTable.cultivation.min, dropTable.cultivation.max)}`);
  }

  for (const item of INVENTORY_ITEM_CONFIGS) {
    const range = dropTable.items?.[item.id];

    if (range) {
      parts.push(`${item.name} ${formatRange(range.min, range.max)}`);
    }
  }

  for (const pill of PILL_CONFIGS) {
    const range = dropTable.pills?.[pill.id];

    if (range) {
      parts.push(`${pill.name} ${formatRange(range.min, range.max)}`);
    }
  }

  return parts.join("、");
}

// 只列出材料奖励，便于事件日志记录背包增加。
export function formatInventoryReward(reward: RewardBundle): string {
  const parts: string[] = [];

  for (const item of INVENTORY_ITEM_CONFIGS) {
    const amount = reward.items[item.id] ?? 0;

    if (amount > 0) {
      parts.push(`${item.name} x${amount}`);
    }
  }

  return parts.join("、");
}

// 只列出丹药奖励，便于日志或测试定位首通奖励。
export function formatPillReward(reward: RewardBundle): string {
  const parts: string[] = [];

  for (const pill of PILL_CONFIGS) {
    const amount = reward.pills[pill.id] ?? 0;

    if (amount > 0) {
      parts.push(`${pill.name} x${amount}`);
    }
  }

  return parts.join("、");
}

function createEmptyReward(): RewardBundle {
  return {
    spiritStones: 0,
    cultivation: 0,
    items: {},
    pills: {},
  };
}

function rollAmount(min: number, max: number): number {
  const safeMin = Math.max(0, Math.floor(min));
  const safeMax = Math.max(safeMin, Math.floor(max));

  return safeMin + Math.floor(Math.random() * (safeMax - safeMin + 1));
}

function formatRange(min: number, max: number): string {
  return min === max ? `x${min}` : `x${min}-${max}`;
}

function normalizeMaterialAmount(itemId: InventoryItemId, value: number): number {
  const safeValue = Math.max(0, value);

  return itemId === "spirit_grass" ? safeValue : Math.floor(safeValue);
}
