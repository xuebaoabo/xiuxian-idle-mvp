import { TECHNIQUE_CONFIGS } from "../data/techniques";
import type { GameState, TechniqueId } from "../../types/game";

export const SAVE_VERSION = 2;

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
    createdAt: now,
    lastSavedAt: now,
    lastActiveAt: now,
  };
}
