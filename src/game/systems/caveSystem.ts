import { CAVE_CONFIG } from "../data/cave";
import type { ActionResult, GameState } from "../../types/game";
import {
  getAlchemyRoomDiscountRate,
  getGatheringArrayUpgradeCost,
  getHerbGardenSpiritGrassRatePerMinute,
} from "./selectors";

export interface CaveBuildingUpgradeCost {
  spiritStones: number;
  caveStone: number;
}

// 升级洞府聚灵阵，提升自动修炼产出。
export function upgradeGatheringArray(state: GameState): ActionResult {
  const currentLevel = state.cave.gatheringArrayLevel;

  if (currentLevel >= CAVE_CONFIG.gatheringArray.maxLevel) {
    return {
      state,
      ok: false,
      message: "聚灵阵已达当前上限。",
    };
  }

  const cost = getGatheringArrayUpgradeCost(currentLevel);

  if (state.player.spiritStones < cost) {
    const shortfall = Math.ceil(cost - state.player.spiritStones);

    return {
      state,
      ok: false,
      message: `灵石不足，还差 ${shortfall}。`,
    };
  }

  return {
    state: {
      ...state,
      player: {
        ...state.player,
        spiritStones: state.player.spiritStones - cost,
      },
      cave: {
        ...state.cave,
        gatheringArrayLevel: currentLevel + 1,
      },
    },
    ok: true,
    message: `聚灵阵提升至 ${currentLevel + 1} 阶，修为与灵石产出提升。`,
  };
}

// 计算药圃升到下一级所需资源。
export function getHerbGardenUpgradeCost(level: number): CaveBuildingUpgradeCost {
  return getCaveBuildingUpgradeCost(level, CAVE_CONFIG.herbGarden.baseCostSpiritStones, CAVE_CONFIG.herbGarden.baseCostCaveStone, CAVE_CONFIG.herbGarden.costGrowth);
}

// 计算丹房升到下一级所需资源。
export function getAlchemyRoomUpgradeCost(level: number): CaveBuildingUpgradeCost {
  return getCaveBuildingUpgradeCost(level, CAVE_CONFIG.alchemyRoom.baseCostSpiritStones, CAVE_CONFIG.alchemyRoom.baseCostCaveStone, CAVE_CONFIG.alchemyRoom.costGrowth);
}

// 按丹房等级计算实际炼丹灵石消耗。
export function getDiscountedAlchemySpiritStoneCost(baseCost: number, alchemyRoomLevel: number): number {
  const discountRate = getAlchemyRoomDiscountRate(alchemyRoomLevel);

  return Math.max(0, Math.round(baseCost * (1 - discountRate)));
}

// 升级药圃，提升在线和离线灵草产出。
export function upgradeHerbGarden(state: GameState): ActionResult {
  const currentLevel = state.cave.herbGardenLevel;

  if (currentLevel >= CAVE_CONFIG.herbGarden.maxLevel) {
    return {
      state,
      ok: false,
      message: "药圃已达当前上限。",
    };
  }

  const cost = getHerbGardenUpgradeCost(currentLevel);
  const check = checkCaveBuildingCost(state, cost, CAVE_CONFIG.herbGarden.name);

  if (!check.ok) {
    return check;
  }

  const nextLevel = currentLevel + 1;

  return {
    state: spendCaveBuildingCost(
      {
        ...state,
        cave: {
          ...state.cave,
          herbGardenLevel: nextLevel,
        },
      },
      cost,
    ),
    ok: true,
    message: `药圃升至 ${nextLevel} 级，灵草产出提升至 ${getHerbGardenSpiritGrassRatePerMinute(nextLevel).toFixed(1)}/分钟。`,
  };
}

// 升级丹房，提升炼丹灵石减免。
export function upgradeAlchemyRoom(state: GameState): ActionResult {
  const currentLevel = state.cave.alchemyRoomLevel;

  if (currentLevel >= CAVE_CONFIG.alchemyRoom.maxLevel) {
    return {
      state,
      ok: false,
      message: "丹房已达当前上限。",
    };
  }

  const cost = getAlchemyRoomUpgradeCost(currentLevel);
  const check = checkCaveBuildingCost(state, cost, CAVE_CONFIG.alchemyRoom.name);

  if (!check.ok) {
    return check;
  }

  const nextLevel = currentLevel + 1;
  const discountPercent = Math.round(getAlchemyRoomDiscountRate(nextLevel) * 100);

  return {
    state: spendCaveBuildingCost(
      {
        ...state,
        cave: {
          ...state.cave,
          alchemyRoomLevel: nextLevel,
        },
      },
      cost,
    ),
    ok: true,
    message: `丹房升至 ${nextLevel} 级，炼丹灵石消耗降低 ${discountPercent}%。`,
  };
}

function getCaveBuildingUpgradeCost(
  level: number,
  baseCostSpiritStones: number,
  baseCostCaveStone: number,
  costGrowth: number,
): CaveBuildingUpgradeCost {
  return {
    spiritStones: Math.floor(baseCostSpiritStones * Math.pow(costGrowth, level - 1)),
    caveStone: level <= 1 ? 0 : Math.max(1, Math.floor(baseCostCaveStone * Math.pow(costGrowth, level - 2))),
  };
}

function checkCaveBuildingCost(
  state: GameState,
  cost: CaveBuildingUpgradeCost,
  buildingName: string,
): ActionResult {
  if (state.player.spiritStones < cost.spiritStones) {
    return {
      state,
      ok: false,
      message: `灵石不足，还差 ${Math.ceil(cost.spiritStones - state.player.spiritStones)}，无法升级${buildingName}。`,
    };
  }

  const ownedCaveStone = state.inventory.materials.cave_stone ?? 0;

  if (ownedCaveStone < cost.caveStone) {
    return {
      state,
      ok: false,
      message: `洞府石不足，还差 ${Math.ceil(cost.caveStone - ownedCaveStone)}，无法升级${buildingName}。`,
    };
  }

  return {
    state,
    ok: true,
    message: "",
  };
}

function spendCaveBuildingCost(state: GameState, cost: CaveBuildingUpgradeCost): GameState {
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
        cave_stone: Math.max(0, (state.inventory.materials.cave_stone ?? 0) - cost.caveStone),
      },
    },
  };
}
