import { TREASURE_CONFIGS } from "../data/treasures";
import type {
  ActionResult,
  GameState,
  TreasureBonuses,
  TreasureConfig,
  TreasureCost,
  TreasureEffectType,
  TreasureId,
  TreasureSlot,
  TreasureState,
} from "../../types/game";

export interface TreasureCheckResult {
  ok: boolean;
  message: string;
  missingSpiritStones: number;
  missingAncientScroll: number;
  missingCaveStone: number;
}

// 返回默认法宝存档状态，老存档会用它补齐缺失字段。
export function getDefaultTreasures(): TreasureState {
  return {
    owned: Object.fromEntries(
      TREASURE_CONFIGS.map((treasure) => [
        treasure.id,
        {
          unlocked: false,
          level: 0,
        },
      ]),
    ) as TreasureState["owned"],
    equipped: {
      attack: null,
      defense: null,
      cultivation: null,
      exploration: null,
    },
  };
}

// 查询法宝配置，系统和 UI 都通过配置驱动。
export function getTreasureConfig(treasureId: TreasureId): TreasureConfig | null {
  return TREASURE_CONFIGS.find((treasure) => treasure.id === treasureId) ?? null;
}

// 兼容旧存档和异常存档，保证法宝状态完整且装备槽有效。
export function normalizeTreasures(input: unknown): TreasureState {
  const fallback = getDefaultTreasures();

  if (!input || typeof input !== "object") {
    return fallback;
  }

  const source = input as Partial<TreasureState>;
  const owned = { ...fallback.owned };

  for (const treasure of TREASURE_CONFIGS) {
    const saved = source.owned?.[treasure.id];
    const unlocked = saved?.unlocked === true;
    const rawLevel = typeof saved?.level === "number" ? Math.floor(saved.level) : 0;
    const level = unlocked ? Math.min(treasure.maxLevel, Math.max(1, rawLevel)) : 0;

    owned[treasure.id] = {
      unlocked,
      level,
    };
  }

  const equipped = { ...fallback.equipped };

  for (const slot of Object.keys(equipped) as TreasureSlot[]) {
    const treasureId = source.equipped?.[slot];
    const treasure = treasureId ? getTreasureConfig(treasureId) : null;

    equipped[slot] =
      treasure && treasure.slot === slot && owned[treasure.id].unlocked ? treasure.id : null;
  }

  return {
    owned,
    equipped,
  };
}

// 判断是否有足够资源炼制法宝。
export function canUnlockTreasure(state: GameState, treasureId: TreasureId): TreasureCheckResult {
  const treasure = getTreasureConfig(treasureId);

  if (!treasure) {
    return createFailedCheck("未找到该法宝配置。");
  }

  if (state.treasures.owned[treasureId]?.unlocked) {
    return createFailedCheck(`${treasure.name}已炼制。`);
  }

  return checkTreasureCost(state, treasure.unlockCost, `无法炼制${treasure.name}`);
}

// 消耗资源炼制法宝，默认 1 级；装备动作由 equipTreasure 单独处理。
export function unlockTreasure(state: GameState, treasureId: TreasureId): ActionResult {
  const treasure = getTreasureConfig(treasureId);

  if (!treasure) {
    return {
      state,
      ok: false,
      message: "未找到该法宝配置。",
    };
  }

  const check = canUnlockTreasure(state, treasureId);

  if (!check.ok) {
    return {
      state,
      ok: false,
      message: check.message,
    };
  }

  const nextState = spendTreasureCost(state, treasure.unlockCost);

  return {
    state: {
      ...nextState,
      treasures: {
        ...nextState.treasures,
        owned: {
          ...nextState.treasures.owned,
          [treasureId]: {
            unlocked: true,
            level: 1,
          },
        },
      },
    },
    ok: true,
    message: `炼制${treasure.name}成功，已解锁为 1 级，${formatTreasureEffect(treasure, 1)}。`,
  };
}

// 判断是否可以强化法宝。
export function canUpgradeTreasure(state: GameState, treasureId: TreasureId): TreasureCheckResult {
  const treasure = getTreasureConfig(treasureId);
  const owned = state.treasures.owned[treasureId];

  if (!treasure) {
    return createFailedCheck("未找到该法宝配置。");
  }

  if (!owned?.unlocked) {
    return createFailedCheck(`${treasure.name}尚未炼制。`);
  }

  if (owned.level >= treasure.maxLevel) {
    return createFailedCheck(`${treasure.name}已达满级。`);
  }

  return checkTreasureCost(state, getTreasureUpgradeCost(treasure, owned.level), `无法强化${treasure.name}`);
}

// 消耗资源强化法宝。
export function upgradeTreasure(state: GameState, treasureId: TreasureId): ActionResult {
  const treasure = getTreasureConfig(treasureId);
  const owned = state.treasures.owned[treasureId];

  if (!treasure) {
    return {
      state,
      ok: false,
      message: "未找到该法宝配置。",
    };
  }

  if (!owned?.unlocked) {
    return {
      state,
      ok: false,
      message: `${treasure.name}尚未炼制。`,
    };
  }

  if (owned.level >= treasure.maxLevel) {
    return {
      state,
      ok: false,
      message: `${treasure.name}已达满级。`,
    };
  }

  const cost = getTreasureUpgradeCost(treasure, owned.level);
  const check = canUpgradeTreasure(state, treasureId);

  if (!check.ok) {
    return {
      state,
      ok: false,
      message: check.message,
    };
  }

  const nextLevel = owned.level + 1;
  const nextState = spendTreasureCost(state, cost);

  return {
    state: {
      ...nextState,
      treasures: {
        ...nextState.treasures,
        owned: {
          ...nextState.treasures.owned,
          [treasureId]: {
            unlocked: true,
            level: nextLevel,
          },
        },
      },
    },
    ok: true,
    message: `${treasure.name}强化至 ${nextLevel} 级，${formatTreasureEffect(treasure, nextLevel)}。`,
  };
}

// 装备法宝到对应槽位，同槽位只保留一个。
export function equipTreasure(state: GameState, treasureId: TreasureId): ActionResult {
  const treasure = getTreasureConfig(treasureId);
  const owned = state.treasures.owned[treasureId];

  if (!treasure) {
    return {
      state,
      ok: false,
      message: "未找到该法宝配置。",
    };
  }

  if (!owned?.unlocked) {
    return {
      state,
      ok: false,
      message: `${treasure.name}尚未炼制。`,
    };
  }

  if (state.treasures.equipped[treasure.slot] === treasureId) {
    return {
      state,
      ok: false,
      message: `${treasure.name}已装备。`,
    };
  }

  return {
    state: {
      ...state,
      treasures: {
        ...state.treasures,
        equipped: {
          ...state.treasures.equipped,
          [treasure.slot]: treasureId,
        },
      },
    },
    ok: true,
    message: `${treasure.name}已装备，${formatTreasureEffect(treasure, owned.level)}。`,
  };
}

// 统一计算已装备法宝提供的加成。
export function calculateTreasureBonuses(treasures: TreasureState): TreasureBonuses {
  const bonuses: TreasureBonuses = {
    hpBonus: 0,
    attackBonus: 0,
    cultivationRateBonusRate: 0,
    dungeonSpiritStoneRewardBonusRate: 0,
  };

  for (const treasureId of Object.values(treasures.equipped)) {
    if (!treasureId) {
      continue;
    }

    const treasure = getTreasureConfig(treasureId);
    const owned = treasures.owned[treasureId];

    if (!treasure || !owned?.unlocked) {
      continue;
    }

    const value = getTreasureEffectValue(treasure, owned.level);

    if (treasure.effectType === "hp_bonus") {
      bonuses.hpBonus += value;
    }

    if (treasure.effectType === "attack_bonus") {
      bonuses.attackBonus += value;
    }

    if (treasure.effectType === "cultivation_rate_bonus") {
      bonuses.cultivationRateBonusRate += value;
    }

    if (treasure.effectType === "dungeon_spirit_stone_reward_bonus") {
      bonuses.dungeonSpiritStoneRewardBonusRate += value;
    }
  }

  return bonuses;
}

// 计算法宝指定等级效果值。
export function getTreasureEffectValue(treasure: TreasureConfig, level: number): number {
  if (level <= 0) {
    return 0;
  }

  return treasure.baseEffectValue + (level - 1) * treasure.effectGrowth;
}

// 计算法宝强化到下一级的消耗。
export function getTreasureUpgradeCost(treasure: TreasureConfig, level: number): TreasureCost {
  return {
    spiritStones: Math.floor(treasure.upgradeCostBase.spiritStones * Math.pow(treasure.upgradeCostGrowth, level - 1)),
    ancientScroll: Math.max(
      0,
      Math.floor(treasure.upgradeCostBase.ancientScroll * Math.pow(treasure.upgradeCostGrowth, level - 1)),
    ),
    caveStone: Math.max(
      0,
      Math.floor(treasure.upgradeCostBase.caveStone * Math.pow(treasure.upgradeCostGrowth, level - 1)),
    ),
  };
}

// 格式化法宝效果，避免 UI 写死效果文案。
export function formatTreasureEffect(treasure: TreasureConfig, level: number): string {
  const value = getTreasureEffectValue(treasure, level);

  if (treasure.effectType === "attack_bonus") {
    return `攻击 +${value}`;
  }

  if (treasure.effectType === "hp_bonus") {
    return `气血 +${value}`;
  }

  if (treasure.effectType === "cultivation_rate_bonus") {
    return `修炼速度 +${Math.round(value * 100)}%`;
  }

  return `秘境灵石奖励 +${Math.round(value * 100)}%`;
}

// 格式化法宝消耗，供 UI 统一展示。
export function formatTreasureCost(cost: TreasureCost): string {
  const parts: string[] = [];

  if (cost.spiritStones > 0) {
    parts.push(`灵石 x${cost.spiritStones}`);
  }

  if (cost.ancientScroll > 0) {
    parts.push(`古修残卷 x${cost.ancientScroll}`);
  }

  if (cost.caveStone > 0) {
    parts.push(`洞府石 x${cost.caveStone}`);
  }

  return parts.length > 0 ? parts.join("、") : "无";
}

function checkTreasureCost(state: GameState, cost: TreasureCost, actionText: string): TreasureCheckResult {
  const missingSpiritStones = Math.max(0, Math.ceil(cost.spiritStones - state.player.spiritStones));
  const missingAncientScroll = Math.max(
    0,
    Math.ceil(cost.ancientScroll - (state.inventory.materials.ancient_scroll ?? 0)),
  );
  const missingCaveStone = Math.max(0, Math.ceil(cost.caveStone - (state.inventory.materials.cave_stone ?? 0)));

  if (missingSpiritStones > 0) {
    return {
      ok: false,
      message: `灵石不足，还差 ${missingSpiritStones}，${actionText}。`,
      missingSpiritStones,
      missingAncientScroll,
      missingCaveStone,
    };
  }

  if (missingAncientScroll > 0) {
    return {
      ok: false,
      message: `古修残卷不足，还差 ${missingAncientScroll}，${actionText}。`,
      missingSpiritStones,
      missingAncientScroll,
      missingCaveStone,
    };
  }

  if (missingCaveStone > 0) {
    return {
      ok: false,
      message: `洞府石不足，还差 ${missingCaveStone}，${actionText}。`,
      missingSpiritStones,
      missingAncientScroll,
      missingCaveStone,
    };
  }

  return {
    ok: true,
    message: "",
    missingSpiritStones,
    missingAncientScroll,
    missingCaveStone,
  };
}

function spendTreasureCost(state: GameState, cost: TreasureCost): GameState {
  return {
    ...state,
    player: {
      ...state.player,
      spiritStones: state.player.spiritStones - cost.spiritStones,
    },
    inventory: {
      ...state.inventory,
      materials: {
        ...state.inventory.materials,
        ancient_scroll: Math.max(0, (state.inventory.materials.ancient_scroll ?? 0) - cost.ancientScroll),
        cave_stone: Math.max(0, (state.inventory.materials.cave_stone ?? 0) - cost.caveStone),
      },
    },
  };
}

function createFailedCheck(message: string): TreasureCheckResult {
  return {
    ok: false,
    message,
    missingSpiritStones: 0,
    missingAncientScroll: 0,
    missingCaveStone: 0,
  };
}
