import { DUNGEON_CONFIGS } from "../data/dungeons";
import { INVENTORY_ITEM_CONFIGS } from "../data/items";
import { MONSTER_CONFIGS } from "../data/monsters";
import type {
  DungeonBattleResult,
  DungeonConfig,
  DungeonId,
  DungeonProgressState,
  DungeonRewardType,
  DungeonStageProgressState,
  GameState,
  MonsterConfig,
  MonsterId,
  RewardBundle,
} from "../../types/game";
import { getRealmConfig } from "./selectors";
import { mergeRewards, rollReward } from "./rewardSystem";

export interface DungeonChallengeState {
  unlocked: boolean;
  reason: string;
  status: "lockedRealm" | "lockedPrevious" | "available" | "lowPower" | "cleared";
  rewardType: DungeonRewardType;
  isCleared: boolean;
  recommendedPowerMet: boolean;
}

// 查询秘境关卡配置，UI 和战斗系统都通过这里取数据。
export function getDungeonConfig(dungeonId: DungeonId): DungeonConfig | null {
  return DUNGEON_CONFIGS.find((dungeon) => dungeon.id === dungeonId) ?? null;
}

// 查询怪物配置，避免战斗逻辑直接写死怪物数值。
export function getMonsterConfig(monsterId: MonsterId): MonsterConfig | null {
  return MONSTER_CONFIGS.find((monster) => monster.id === monsterId) ?? null;
}

// 从秘境配置中选择本次挑战怪物，当前仍是轻量随机遭遇。
export function pickDungeonMonster(dungeon: DungeonConfig): MonsterConfig {
  const monsterIds = dungeon.monsterIds;
  const monsterId = monsterIds[Math.floor(Math.random() * monsterIds.length)];
  const monster = getMonsterConfig(monsterId);

  if (!monster) {
    throw new Error(`未找到秘境怪物配置：${monsterId}`);
  }

  return monster;
}

// 生成秘境结算奖励：首通或重复奖励 + 怪物掉落。
export function rollDungeonReward(
  dungeonId: DungeonId,
  monsterId: MonsterId,
  rewardType: DungeonRewardType,
): RewardBundle {
  const dungeon = getDungeonConfig(dungeonId);
  const monster = getMonsterConfig(monsterId);

  if (!dungeon || !monster) {
    return {
      spiritStones: 0,
      cultivation: 0,
      items: {},
      pills: {},
    };
  }

  const stageReward = rewardType === "firstClear" ? dungeon.firstClearReward : dungeon.repeatReward;

  return mergeRewards(rollReward(stageReward), rollReward(monster.drops));
}

// 判断玩家战力是否达到秘境推荐值，仅用于按钮文案提示，不阻止挑战。
export function isRecommendedPowerMet(dungeon: DungeonConfig, power: number): boolean {
  return power >= dungeon.recommendedPower;
}

// 判断关卡是否已首通。
export function isStageCleared(state: GameState, dungeonId: DungeonId): boolean {
  const stageProgress = getStageProgress(state);

  return stageProgress.clearedStages.includes(dungeonId);
}

// 汇总关卡解锁、首通和战力状态，供 UI 和挑战入口共用。
export function getDungeonChallengeState(
  state: GameState,
  dungeon: DungeonConfig,
  power: number,
): DungeonChallengeState {
  const currentRealm = getRealmConfig(state.player.realmId);
  const requiredRealm = getRealmConfig(dungeon.requiredRealm);
  const isCleared = isStageCleared(state, dungeon.id);
  const recommendedPowerMet = isRecommendedPowerMet(dungeon, power);
  const rewardType: DungeonRewardType = isCleared ? "repeat" : "firstClear";

  if (currentRealm.level < requiredRealm.level) {
    return {
      unlocked: false,
      reason: `境界不足，需要${requiredRealm.name}`,
      status: "lockedRealm",
      rewardType,
      isCleared,
      recommendedPowerMet,
    };
  }

  if (dungeon.previousStageId && !isStageCleared(state, dungeon.previousStageId)) {
    const previousStage = getDungeonConfig(dungeon.previousStageId);

    return {
      unlocked: false,
      reason: `未解锁，需要先通关${previousStage?.stageName ?? "前置关卡"}`,
      status: "lockedPrevious",
      rewardType,
      isCleared,
      recommendedPowerMet,
    };
  }

  if (!recommendedPowerMet) {
    return {
      unlocked: true,
      reason: "战力偏低，可挑战但风险较高",
      status: "lowPower",
      rewardType,
      isCleared,
      recommendedPowerMet,
    };
  }

  return {
    unlocked: true,
    reason: isCleared ? "已首通，可重复挑战" : "可挑战",
    status: isCleared ? "cleared" : "available",
    rewardType,
    isCleared,
    recommendedPowerMet,
  };
}

// 记录最近一次秘境结果，并维护首通关卡与最近结果。
export function recordDungeonResult(
  state: GameState,
  dungeonId: DungeonId,
  result: DungeonBattleResult,
  now = Date.now(),
): GameState {
  const stageResult = result === "victory" ? "win" : "lose";
  const clearedStages =
    result === "victory" && !state.dungeonProgress.clearedStages.includes(dungeonId)
      ? [...state.dungeonProgress.clearedStages, dungeonId]
      : state.dungeonProgress.clearedStages;
  const stageProgress: DungeonStageProgressState = {
    clearedStages,
    recentResults: {
      ...state.dungeonProgress.recentResults,
      [dungeonId]: {
        result: stageResult,
        clearedAt: now,
      },
    },
  };
  const dungeon: DungeonProgressState = {
    ...stageProgress,
    lastDungeonId: dungeonId,
    lastChallengeAt: now,
    lastResult: result,
    totalWins: state.dungeon.totalWins + (result === "victory" ? 1 : 0),
    totalLosses: state.dungeon.totalLosses + (result === "defeat" ? 1 : 0),
  };

  return {
    ...state,
    dungeon,
    dungeonProgress: stageProgress,
  };
}

// 格式化章节主要掉落，避免 UI 组件写死材料名称。
export function formatDropMaterials(materialIds: DungeonConfig["dropMaterials"]): string {
  return materialIds
    .map((itemId) => INVENTORY_ITEM_CONFIGS.find((item) => item.id === itemId)?.name ?? itemId)
    .join("、");
}

function getStageProgress(state: GameState): DungeonStageProgressState {
  return state.dungeonProgress ?? state.dungeon;
}
