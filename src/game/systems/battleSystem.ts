import type { BattleRuntimeState, DerivedStats, DungeonId, DungeonRewardType } from "../../types/game";
import { formatRewardBundle } from "./rewardSystem";
import { getDungeonConfig, pickDungeonMonster, rollDungeonReward } from "./dungeonSystem";

// 创建一次秘境战斗，战斗过程只保存在内存中，不写入存档。
export function createBattleState(
  dungeonId: DungeonId,
  playerName: string,
  stats: DerivedStats,
  rewardType: DungeonRewardType,
  now = Date.now(),
): BattleRuntimeState | null {
  const dungeon = getDungeonConfig(dungeonId);

  if (!dungeon) {
    return null;
  }

  const monster = pickDungeonMonster(dungeon);

  return {
    id: `${now}-${dungeonId}`,
    dungeonId,
    dungeonName: dungeon.name,
    rewardType,
    monsterId: monster.id,
    monsterName: monster.name,
    playerName,
    playerMaxHp: stats.hp,
    playerHp: stats.hp,
    playerAttack: stats.attack,
    playerDefense: stats.defense,
    monsterMaxHp: monster.hp,
    monsterHp: monster.hp,
    monsterAttack: monster.attack,
    monsterDefense: monster.defense,
    round: 0,
    status: "running",
    logs: [`进入${dungeon.name}，遭遇${monster.name}。`],
    reward: null,
    createdAt: now,
  };
}

// 推进一回合普通攻击：玩家先手，怪物未败时反击。
export function advanceBattleRound(battle: BattleRuntimeState): BattleRuntimeState {
  if (battle.status !== "running") {
    return battle;
  }

  const round = battle.round + 1;
  const playerDamage = calculateDamage(battle.playerAttack, battle.monsterDefense);
  const monsterHpAfterAttack = Math.max(0, battle.monsterHp - playerDamage);
  const logs = [
    ...battle.logs,
    `第 ${round} 回合：${battle.playerName}攻击${battle.monsterName}，造成 ${playerDamage} 点伤害。`,
  ];

  if (monsterHpAfterAttack <= 0) {
    const reward = rollDungeonReward(battle.dungeonId, battle.monsterId, battle.rewardType);

    return {
      ...battle,
      round,
      monsterHp: 0,
      status: "victory",
      reward,
      logs: [...logs, `${battle.monsterName}被击败。`, `获得${formatRewardBundle(reward)}。`],
    };
  }

  const monsterDamage = calculateDamage(battle.monsterAttack, battle.playerDefense);
  const playerHpAfterAttack = Math.max(0, battle.playerHp - monsterDamage);
  const counterLogs = [
    ...logs,
    `${battle.monsterName}反击，造成 ${monsterDamage} 点伤害。`,
  ];

  if (playerHpAfterAttack <= 0) {
    return {
      ...battle,
      round,
      playerHp: 0,
      monsterHp: monsterHpAfterAttack,
      status: "defeat",
      logs: [...counterLogs, `${battle.playerName}气血耗尽，挑战失败。`],
    };
  }

  return {
    ...battle,
    round,
    playerHp: playerHpAfterAttack,
    monsterHp: monsterHpAfterAttack,
    logs: counterLogs,
  };
}

// 快速结算当前战斗，防止极端数值下无限循环。
export function settleBattleNow(battle: BattleRuntimeState): BattleRuntimeState {
  let nextBattle = battle;
  let guard = 0;

  while (nextBattle.status === "running" && guard < 200) {
    nextBattle = advanceBattleRound(nextBattle);
    guard += 1;
  }

  return nextBattle;
}

function calculateDamage(attack: number, defense: number): number {
  return Math.max(1, Math.floor(attack - defense));
}
