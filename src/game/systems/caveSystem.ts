import { CAVE_CONFIG } from "../data/cave";
import type { ActionResult, GameState } from "../../types/game";
import { getGatheringArrayUpgradeCost } from "./selectors";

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
