import type { GameState, TimeGains } from "../../types/game";
import { SPIRIT_STONE_PRODUCTION_CONFIG } from "../data/resources";
import {
  calculateDerivedStats,
  getGatheringArrayCultivationBonusRate,
  getGatheringArraySpiritStoneBonusRate,
  getHerbGardenSpiritGrassRatePerMinute,
} from "./selectors";

// 计算一段时间内的修为和灵石收益；离线结算使用固定基础规则。
export function calculateTimeGains(
  state: GameState,
  seconds: number,
  mode: "online" | "offline" = "online",
): TimeGains {
  if (mode === "offline") {
    return calculateFixedOfflineTimeGains(state, seconds);
  }

  const stats = calculateDerivedStats(state);
  const safeSeconds = Math.max(0, seconds);

  return {
    cultivation: stats.cultivationRate * safeSeconds,
    spiritStones: stats.spiritStoneRatePerSecond * safeSeconds,
    spiritGrass: stats.herbGardenSpiritGrassRatePerSecond * safeSeconds,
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
    inventory: {
      ...state.inventory,
      materials: {
        ...state.inventory.materials,
        spirit_grass: (state.inventory.materials.spirit_grass ?? 0) + gains.spiritGrass,
      },
    },
    lastActiveAt: now,
  };
}

// 兼容旧调用名，内部已包含基础灵石产出。
export function advanceCultivation(state: GameState, seconds: number): GameState {
  return advanceGameTime(state, seconds);
}

// 固定离线收益只读取基础境界和洞府等级，不叠加功法、丹药、法宝或商城道具。
function calculateFixedOfflineTimeGains(state: GameState, seconds: number): TimeGains {
  const stats = calculateDerivedStats(state);
  const safeSeconds = Math.max(0, seconds);
  const cultivationRate =
    stats.realm.baseCultivationRate *
    (1 + getGatheringArrayCultivationBonusRate(state.cave.gatheringArrayLevel));
  const spiritStoneRatePerSecond =
    (SPIRIT_STONE_PRODUCTION_CONFIG.basePerMinute *
      (1 + getGatheringArraySpiritStoneBonusRate(state.cave.gatheringArrayLevel))) /
    60;
  const spiritGrassRatePerSecond =
    getHerbGardenSpiritGrassRatePerMinute(state.cave.herbGardenLevel) / 60;

  return {
    cultivation: cultivationRate * safeSeconds,
    spiritStones: spiritStoneRatePerSecond * safeSeconds,
    spiritGrass: spiritGrassRatePerSecond * safeSeconds,
  };
}
