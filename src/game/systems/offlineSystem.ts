import { SPIRIT_STONE_PRODUCTION_CONFIG } from "../data/resources";
import type { GameState, OfflineReward } from "../../types/game";
import { calculateTimeGains } from "./cultivationSystem";

// 结算离线收益，最多按配置上限计算。
export function settleOfflineProgress(state: GameState, now = Date.now()): {
  state: GameState;
  offlineReward: OfflineReward | null;
} {
  const offlineSeconds = Math.max(0, Math.floor((now - state.lastSavedAt) / 1000));
  const countedSeconds = Math.min(
    offlineSeconds,
    SPIRIT_STONE_PRODUCTION_CONFIG.maxOfflineSeconds,
  );

  if (countedSeconds < SPIRIT_STONE_PRODUCTION_CONFIG.minimumOfflineSecondsForNotice) {
    return {
      state: {
        ...state,
        lastActiveAt: now,
      },
      offlineReward: null,
    };
  }

  const gains = calculateTimeGains(state, countedSeconds, "offline");

  return {
    state: {
      ...state,
      player: {
        ...state.player,
        cultivation: state.player.cultivation + gains.cultivation,
        spiritStones: state.player.spiritStones + gains.spiritStones,
      },
      inventory: {
        ...state.inventory,
        materials: {
          ...state.inventory.materials,
          spirit_grass: (state.inventory.materials.spirit_grass ?? 0) + gains.spiritGrass,
        },
      },
      lastActiveAt: now,
    },
    offlineReward: {
      ...gains,
      offlineSeconds,
      countedSeconds,
      capped: offlineSeconds > countedSeconds,
    },
  };
}
