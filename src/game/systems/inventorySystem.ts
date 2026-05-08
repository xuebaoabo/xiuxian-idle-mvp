import { INVENTORY_ITEM_CONFIGS } from "../data/items";
import { PACK_CONFIGS } from "../data/packs";
import type { ActionResult, GameState, InventoryItemId, PackConfig, PackId } from "../../types/game";

export interface PackUseCheckResult {
  canUse: boolean;
  owned: number;
  reason: string;
}

// 查询礼包配置，背包 UI 和使用逻辑都通过这里读取奖励。
export function getPackConfig(packId: PackId): PackConfig | null {
  return PACK_CONFIGS.find((pack) => pack.id === packId) ?? null;
}

// 检查礼包是否可使用，避免 UI 和系统各自写一套判断。
export function checkPackUse(state: GameState, pack: PackConfig): PackUseCheckResult {
  const owned = state.inventory.packs[pack.id] ?? 0;

  if (owned <= 0) {
    return {
      canUse: false,
      owned,
      reason: "无礼包",
    };
  }

  return {
    canUse: true,
    owned,
    reason: "使用",
  };
}

// 使用礼包后发放灵石或材料，并消耗背包中的礼包数量。
export function usePack(state: GameState, packId: PackId): ActionResult {
  const pack = getPackConfig(packId);

  if (!pack) {
    return {
      state,
      ok: false,
      message: "未找到该礼包配置。",
    };
  }

  const check = checkPackUse(state, pack);

  if (!check.canUse) {
    return {
      state,
      ok: false,
      message: `${pack.name}${check.reason}，无法使用。`,
    };
  }

  const materials = { ...state.inventory.materials };

  for (const [itemId, amount] of Object.entries(pack.reward.materials ?? {}) as Array<[InventoryItemId, number]>) {
    materials[itemId] = (materials[itemId] ?? 0) + amount;
  }

  return {
    state: {
      ...state,
      player: {
        ...state.player,
        spiritStones: state.player.spiritStones + (pack.reward.spiritStones ?? 0),
      },
      inventory: {
        ...state.inventory,
        materials,
        packs: {
          ...state.inventory.packs,
          [pack.id]: check.owned - 1,
        },
      },
    },
    ok: true,
    message: `使用${pack.name}，获得${formatPackReward(pack)}。`,
  };
}

// 格式化礼包奖励，供商城和背包统一展示。
export function formatPackReward(pack: PackConfig): string {
  const parts: string[] = [];

  if (pack.reward.spiritStones && pack.reward.spiritStones > 0) {
    parts.push(`灵石 x${pack.reward.spiritStones}`);
  }

  for (const [itemId, amount] of Object.entries(pack.reward.materials ?? {}) as Array<[InventoryItemId, number]>) {
    if (amount > 0) {
      parts.push(`${getInventoryItemName(itemId)} x${amount}`);
    }
  }

  return parts.length > 0 ? parts.join("、") : "无";
}

// 读取材料展示名，缺失配置时回退到 id 便于定位问题。
function getInventoryItemName(itemId: InventoryItemId): string {
  return INVENTORY_ITEM_CONFIGS.find((item) => item.id === itemId)?.name ?? itemId;
}
