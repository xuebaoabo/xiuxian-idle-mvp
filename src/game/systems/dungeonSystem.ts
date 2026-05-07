import { DUNGEON_CONFIGS } from "../data/dungeons";
import { MONSTER_CONFIGS } from "../data/monsters";
import type {
  DungeonBattleResult,
  DungeonConfig,
  DungeonId,
  GameState,
  MonsterConfig,
  MonsterId,
  RewardBundle,
} from "../../types/game";
import { mergeRewards, rollReward } from "./rewardSystem";

// 查询秘境配置，UI 和战斗系统都通过这里取数据。
export function getDungeonConfig(dungeonId: DungeonId): DungeonConfig | null {
  return DUNGEON_CONFIGS.find((dungeon) => dungeon.id === dungeonId) ?? null;
}

// 查询怪物配置，避免战斗逻辑直接写死怪物数值。
export function getMonsterConfig(monsterId: MonsterId): MonsterConfig | null {
  return MONSTER_CONFIGS.find((monster) => monster.id === monsterId) ?? null;
}

// 从秘境配置中选择本次挑战怪物，当前每个秘境只有一种怪物。
export function pickDungeonMonster(dungeon: DungeonConfig): MonsterConfig {
  const monsterIds = dungeon.monsterIds;
  const monsterId = monsterIds[Math.floor(Math.random() * monsterIds.length)];
  const monster = getMonsterConfig(monsterId);

  if (!monster) {
    throw new Error(`未找到秘境怪物配置：${monsterId}`);
  }

  return monster;
}

// 生成秘境结算奖励：基础掉落 + 怪物掉落。
export function rollDungeonReward(dungeonId: DungeonId, monsterId: MonsterId): RewardBundle {
  const dungeon = getDungeonConfig(dungeonId);
  const monster = getMonsterConfig(monsterId);

  if (!dungeon || !monster) {
    return {
      spiritStones: 0,
      cultivation: 0,
      items: {},
    };
  }

  return mergeRewards(rollReward(dungeon.baseDrops), rollReward(monster.drops));
}

// 判断玩家战力是否达到秘境推荐值，仅用于按钮文案提示，不阻止挑战。
export function isRecommendedPowerMet(dungeon: DungeonConfig, power: number): boolean {
  return power >= dungeon.recommendedPower;
}

// 记录最近一次秘境结果，不保存战斗中过程。
export function recordDungeonResult(
  state: GameState,
  dungeonId: DungeonId,
  result: DungeonBattleResult,
  now = Date.now(),
): GameState {
  return {
    ...state,
    dungeon: {
      lastDungeonId: dungeonId,
      lastChallengeAt: now,
      lastResult: result,
      totalWins: state.dungeon.totalWins + (result === "victory" ? 1 : 0),
      totalLosses: state.dungeon.totalLosses + (result === "defeat" ? 1 : 0),
    },
  };
}
