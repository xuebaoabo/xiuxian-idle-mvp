import type { ActionResult, GameState } from "../../types/game";
import { calculateDerivedStats } from "./selectors";

// 尝试突破境界，MVP 阶段突破必定成功。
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

  return {
    state: {
      ...state,
      player: {
        ...state.player,
        realmId: stats.nextRealm.id,
        cultivation: state.player.cultivation - stats.requiredCultivation,
        spiritStones: state.player.spiritStones - (stats.requiredSpiritStones ?? 0),
      },
    },
    ok: true,
    message: `突破成功，踏入 ${stats.nextRealm.name} 境界。`,
  };
}
