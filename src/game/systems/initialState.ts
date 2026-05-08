import { PILL_CONFIGS } from "../data/pills";
import { TECHNIQUE_CONFIGS } from "../data/techniques";
import type { EventLogEntry, GameState, PillId, TechniqueId } from "../../types/game";
import { createEmptyInventory } from "./rewardSystem";
import { getDefaultShopState } from "./shopSystem";
import { getDefaultTreasures } from "./treasureSystem";

export const SAVE_VERSION = 12;

// 创建初始存档，保证每条养成线都有明确默认值。
export function createInitialGameState(): GameState {
  const now = Date.now();
  const techniques = Object.fromEntries(
    TECHNIQUE_CONFIGS.filter((technique) => technique.source === "normal").map((technique) => [technique.id, 0]),
  ) as Record<TechniqueId, number>;

  return {
    version: SAVE_VERSION,
    player: {
      name: "云水散人",
      realmId: "qi_refining_1",
      cultivation: 0,
      spiritStones: 180,
    },
    techniques,
    cave: {
      gatheringArrayLevel: 1,
      herbGardenLevel: 1,
      alchemyRoomLevel: 1,
    },
    inventory: createEmptyInventory(),
    pillBonuses: {
      hpBonus: 0,
      attackBonus: 0,
      defenseBonus: 0,
      cultivationRateBonus: 0,
      spiritStoneRateBonus: 0,
      offlineCultivationBonus: 0,
    },
    pillUsageCounts: createEmptyPillUsageCounts(),
    shop: getDefaultShopState(),
    treasures: getDefaultTreasures(),
    dungeon: {
      lastDungeonId: null,
      lastChallengeAt: null,
      lastResult: null,
      totalWins: 0,
      totalLosses: 0,
      clearedStages: [],
      recentResults: {},
    },
    dungeonProgress: {
      clearedStages: [],
      recentResults: {},
    },
    events: [createInitialEvent(now)],
    createdAt: now,
    lastSavedAt: now,
    lastActiveAt: now,
  };
}

// 创建丹药服用次数默认值，读取旧存档时也按当前丹药配置补齐。
export function createEmptyPillUsageCounts(): Record<PillId, number> {
  return Object.fromEntries(PILL_CONFIGS.map((pill) => [pill.id, 0])) as Record<PillId, number>;
}

function createInitialEvent(now: number): EventLogEntry {
  return {
    id: `${now}-system`,
    createdAt: now,
    type: "system",
    text: "开始闭关修炼，洞府灵脉已运转。",
  };
}
