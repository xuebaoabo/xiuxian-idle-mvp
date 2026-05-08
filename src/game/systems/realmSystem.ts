import { INVENTORY_ITEM_CONFIGS } from "../data/items";
import { PILL_CONFIGS } from "../data/pills";
import type {
  ActionResult,
  BreakthroughMaterialCost,
  BreakthroughShortfalls,
  DerivedStats,
  GameState,
  InventoryItemId,
  PillId,
  RealmConfig,
} from "../../types/game";
import { calculateDerivedStats } from "./selectors";

// 尝试突破境界，当前阶段突破必定成功，但会检查大境界材料。
export function breakthroughRealm(state: GameState): ActionResult {
  const stats = calculateDerivedStats(state);

  if (!stats.nextRealm || stats.requiredCultivation === null) {
    return {
      state,
      ok: false,
      message: "当前境界已达本阶段上限。",
    };
  }

  if (!stats.hasBreakthroughCultivation) {
    return {
      state,
      ok: false,
      message: `修为尚未圆满，还差 ${Math.ceil(stats.cultivationShortfall)} 修为。`,
    };
  }

  if (!stats.hasBreakthroughSpiritStones) {
    return {
      state,
      ok: false,
      message: `灵石不足，还差 ${Math.ceil(stats.spiritStoneShortfall)}。`,
    };
  }

  if (!stats.hasBreakthroughMaterials) {
    return {
      state,
      ok: false,
      message: `突破材料不足：${formatBreakthroughShortfalls(stats.breakthroughShortfalls)}。`,
    };
  }

  const nextState = spendBreakthroughMaterials(state, stats.breakthroughMaterialCost);

  return {
    state: {
      ...nextState,
      player: {
        ...nextState.player,
        realmId: stats.nextRealm.id,
        cultivation: nextState.player.cultivation - stats.requiredCultivation,
        spiritStones: nextState.player.spiritStones - (stats.requiredSpiritStones ?? 0),
      },
    },
    ok: true,
    message: `突破成功，踏入${getRealmDisplayName(stats.nextRealm)}。境界提升，气血、攻击、防御增长。`,
  };
}

// 格式化突破材料总需求，供 UI 与提示复用。
export function formatBreakthroughMaterialCost(cost: BreakthroughMaterialCost | undefined): string {
  const parts: string[] = [];

  if (cost?.pills) {
    for (const [pillId, amount] of Object.entries(cost.pills) as Array<[PillId, number]>) {
      parts.push(`${getPillName(pillId)} x${amount}`);
    }
  }

  if (cost?.materials) {
    for (const [itemId, amount] of Object.entries(cost.materials) as Array<[InventoryItemId, number]>) {
      parts.push(`${getItemName(itemId)} x${amount}`);
    }
  }

  return parts.length > 0 ? parts.join("、") : "无";
}

// 格式化当前缺少的突破材料。
export function formatBreakthroughShortfalls(shortfalls: BreakthroughShortfalls): string {
  const parts: string[] = [];

  for (const [pillId, amount] of Object.entries(shortfalls.pills) as Array<[PillId, number]>) {
    if (amount > 0) {
      parts.push(`${getPillName(pillId)}缺 ${Math.ceil(amount)}`);
    }
  }

  for (const [itemId, amount] of Object.entries(shortfalls.materials) as Array<[InventoryItemId, number]>) {
    if (amount > 0) {
      parts.push(`${getItemName(itemId)}缺 ${Math.ceil(amount)}`);
    }
  }

  return parts.length > 0 ? parts.join("、") : "无";
}

// 格式化境界展示名，金丹及以上后期二十重额外标注当前大境界圆满。
export function getRealmDisplayName(realm: RealmConfig): string {
  if (realm.stageName === "后期" && realm.stageLevel === 20) {
    return `${realm.name}（${realm.majorRealm.replace(/期$/, "")}圆满）`;
  }

  return realm.name;
}

function spendBreakthroughMaterials(
  state: GameState,
  cost: BreakthroughMaterialCost | undefined,
): GameState {
  if (!cost) {
    return state;
  }

  const materials = { ...state.inventory.materials };
  const pills = { ...state.inventory.pills };

  if (cost.materials) {
    for (const [itemId, amount] of Object.entries(cost.materials) as Array<[InventoryItemId, number]>) {
      materials[itemId] = Math.max(0, (materials[itemId] ?? 0) - amount);
    }
  }

  if (cost.pills) {
    for (const [pillId, amount] of Object.entries(cost.pills) as Array<[PillId, number]>) {
      pills[pillId] = Math.max(0, (pills[pillId] ?? 0) - amount);
    }
  }

  return {
    ...state,
    inventory: {
      ...state.inventory,
      materials,
      pills,
    },
  };
}

function getItemName(itemId: InventoryItemId): string {
  return INVENTORY_ITEM_CONFIGS.find((item) => item.id === itemId)?.name ?? itemId;
}

function getPillName(pillId: PillId): string {
  return PILL_CONFIGS.find((pill) => pill.id === pillId)?.name ?? pillId;
}
