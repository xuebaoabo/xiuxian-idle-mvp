import { TECHNIQUE_CONFIGS } from "../data/techniques";
import type { GameState, TechniqueId } from "../../types/game";
import { createEmptyInventory } from "./rewardSystem";

export const SAVE_VERSION = 3;

// 创建初始存档，保证每条养成线都有明确默认值。
export function createInitialGameState(): GameState {
  const now = Date.now();
  const techniques = Object.fromEntries(
    TECHNIQUE_CONFIGS.map((technique) => [technique.id, 0]),
  ) as Record<TechniqueId, number>;

  return {
    version: SAVE_VERSION,
    player: {
      name: "云水散人",
      realmId: "yin_qi",
      cultivation: 0,
      spiritStones: 180,
    },
    techniques,
    cave: {
      gatheringArrayLevel: 1,
    },
    inventory: createEmptyInventory(),
    dungeon: {
      lastDungeonId: null,
      lastChallengeAt: null,
      lastResult: null,
      totalWins: 0,
      totalLosses: 0,
    },
    createdAt: now,
    lastSavedAt: now,
    lastActiveAt: now,
  };
}
