import { INVENTORY_ITEM_CONFIGS } from "../data/items";
import type {
  GameState,
  InventoryItemId,
  InventoryState,
  RewardBundle,
  RewardDropTable,
} from "../../types/game";

// 创建基础背包，老存档缺少材料字段时可直接补齐。
export function createEmptyInventory(): InventoryState {
  return Object.fromEntries(
    INVENTORY_ITEM_CONFIGS.map((item) => [item.id, 0]),
  ) as InventoryState;
}

// 兼容老存档和异常存档，保证背包中的每个材料都有非负整数数量。
export function normalizeInventory(input: unknown): InventoryState {
  const fallback = createEmptyInventory();

  if (!input || typeof input !== "object") {
    return fallback;
  }

  const source = input as Partial<Record<InventoryItemId, unknown>>;
  const inventory = { ...fallback };

  for (const item of INVENTORY_ITEM_CONFIGS) {
    const value = source[item.id];
    inventory[item.id] = typeof value === "number" ? Math.max(0, Math.floor(value)) : 0;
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
  }

  return merged;
}

// 发放奖励到可存档状态，灵石和修为进入角色，材料进入背包。
export function grantReward(state: GameState, reward: RewardBundle): GameState {
  const inventory = { ...state.inventory };

  for (const item of INVENTORY_ITEM_CONFIGS) {
    const amount = reward.items[item.id] ?? 0;

    if (amount > 0) {
      inventory[item.id] = (inventory[item.id] ?? 0) + amount;
    }
  }

  return {
    ...state,
    player: {
      ...state.player,
      cultivation: state.player.cultivation + reward.cultivation,
      spiritStones: state.player.spiritStones + reward.spiritStones,
    },
    inventory,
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

function createEmptyReward(): RewardBundle {
  return {
    spiritStones: 0,
    cultivation: 0,
    items: {},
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
