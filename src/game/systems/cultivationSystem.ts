import type { GameState, TimeGains } from "../../types/game";
import { calculateDerivedStats } from "./selectors";

// 计算一段时间内的修为和灵石收益。
export function calculateTimeGains(state: GameState, seconds: number): TimeGains {
  const stats = calculateDerivedStats(state);
  const safeSeconds = Math.max(0, seconds);

  return {
    cultivation: stats.cultivationRate * safeSeconds,
    spiritStones: stats.spiritStoneRatePerSecond * safeSeconds,
  };
}

// 按秒推进在线收益，只修改可存档的纯数据。
export function advanceGameTime(state: GameState, seconds: number, now = Date.now()): GameState {
  const gains = calculateTimeGains(state, seconds);

  return {
    ...state,
    player: {
      ...state.player,
      cultivation: state.player.cultivation + gains.cultivation,
      spiritStones: state.player.spiritStones + gains.spiritStones,
    },
    lastActiveAt: now,
  };
}

// 兼容旧调用名，内部已包含基础灵石产出。
export function advanceCultivation(state: GameState, seconds: number): GameState {
  return advanceGameTime(state, seconds);
}
