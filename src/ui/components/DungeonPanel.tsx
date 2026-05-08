import { useState } from "react";
import { DUNGEON_CONFIGS } from "../../game/data/dungeons";
import {
  formatDropMaterials,
  getDungeonChallengeState,
  getMonsterConfig,
} from "../../game/systems/dungeonSystem";
import { getRealmConfig } from "../../game/systems/selectors";
import { formatDropTable, formatRewardBundle } from "../../game/systems/rewardSystem";
import type { BattleRuntimeState, DerivedStats, DungeonConfig, DungeonId, GameState } from "../../types/game";
import { formatNumber, formatPercent } from "../format";

interface DungeonPanelProps {
  state: GameState;
  stats: DerivedStats;
  battle: BattleRuntimeState | null;
  onChallenge: (dungeonId: DungeonId) => void;
  onQuickSettle: () => void;
}

export function DungeonPanel({
  state,
  stats,
  battle,
  onChallenge,
  onQuickSettle,
}: DungeonPanelProps) {
  const isBattleRunning = battle?.status === "running";
  const chapters = groupDungeonsByChapter();
  const [expandedStageId, setExpandedStageId] = useState<DungeonId | null>(null);

  return (
    <section className="panel dungeon-panel" aria-labelledby="dungeon-title">
      <div className="panel-heading">
        <p className="eyebrow">秘境</p>
        <h2 id="dungeon-title">秘境挑战</h2>
      </div>

      <div className="dungeon-layout">
        <div className="dungeon-chapter-list">
          {chapters.map((chapter) => (
            <article className="dungeon-chapter" key={chapter.chapterId}>
              <div className="chapter-heading">
                <div>
                  <h3>{chapter.chapterName}</h3>
                  <p>
                    推荐境界：{getChapterRecommendedRealmText(chapter)} · 主要掉落：
                    {formatDropMaterials(chapter.dropMaterials)}
                  </p>
                </div>
              </div>

              <div className="dungeon-list">
                {chapter.stages.map((dungeon) => {
                  const challengeState = getDungeonChallengeState(state, dungeon, stats.power);
                  const requiredRealm = getRealmConfig(dungeon.requiredRealm);
                  const expanded = expandedStageId === dungeon.id;

                  return (
                    <article
                      className={`dungeon-card ${expanded ? "is-expanded" : ""}`}
                      key={dungeon.id}
                      data-testid={`dungeon-stage-${dungeon.id}`}
                    >
                      <div className="card-title-row">
                        <h4>{dungeon.stageName}</h4>
                        <span className={`difficulty difficulty-${dungeon.difficulty}`}>
                          {getStageStatusText(challengeState.status)}
                        </span>
                      </div>

                      <div className="dungeon-summary-grid">
                        <span>推荐战力：{formatNumber(dungeon.recommendedPower)}</span>
                        <span>推荐境界：{dungeon.recommendedRealm}</span>
                        <span>最低境界：{requiredRealm.name}</span>
                        <span>首通：{challengeState.isCleared ? "已首通" : "未首通"}</span>
                        <span>状态：{challengeState.reason}</span>
                      </div>

                      <div className="dungeon-drop-row">
                        <span>主要掉落：</span>
                        <div className="tag-list" aria-label={`${dungeon.stageName}主要掉落`}>
                          {formatDropMaterials(dungeon.dropMaterials)
                            .split("、")
                            .map((drop) => (
                              <span key={`${dungeon.id}-${drop}`}>{drop}</span>
                            ))}
                        </div>
                      </div>

                      {expanded ? (
                        <div className="dungeon-detail" data-testid={`dungeon-detail-${dungeon.id}`}>
                          <p>{dungeon.description}</p>
                          <div className="dungeon-meta">
                            <span>怪物信息：{formatMonsterInfo(dungeon)}</span>
                            <span>首通奖励：{formatDropTable(dungeon.firstClearReward)}</span>
                            <span>重复奖励：{formatDropTable(dungeon.repeatReward)}</span>
                            <span>详细掉落：{formatDropMaterials(dungeon.dropMaterials)}</span>
                            <span>最近挑战结果：{getRecentResultText(state, dungeon.id)}</span>
                          </div>
                        </div>
                      ) : null}

                      <div className="dungeon-card-actions">
                        <button
                          type="button"
                          onClick={() => onChallenge(dungeon.id)}
                          disabled={isBattleRunning || !challengeState.unlocked}
                          data-testid={`dungeon-challenge-${dungeon.id}`}
                        >
                          {getChallengeButtonText(isBattleRunning, challengeState)}
                        </button>
                        <button
                          className="ghost-action"
                          type="button"
                          onClick={() => setExpandedStageId(expanded ? null : dungeon.id)}
                          data-testid={`dungeon-toggle-detail-${dungeon.id}`}
                        >
                          {expanded ? "收起" : "详情"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </article>
          ))}
        </div>

        <BattleView state={state} battle={battle} onChallenge={onChallenge} onQuickSettle={onQuickSettle} />
      </div>
    </section>
  );
}

interface BattleViewProps {
  state: GameState;
  battle: BattleRuntimeState | null;
  onChallenge: (dungeonId: DungeonId) => void;
  onQuickSettle: () => void;
}

function BattleView({ state, battle, onChallenge, onQuickSettle }: BattleViewProps) {
  if (!battle) {
    return (
      <div className="battle-view battle-empty" data-testid="battle-view">
        <strong>尚未挑战</strong>
        <p>选择秘境关卡后会自动进入普通攻击战斗，胜利后奖励直接写入角色资源和背包。</p>
        <p>
          当前累计胜利 {formatNumber(state.dungeon.totalWins)} 次，失败{" "}
          {formatNumber(state.dungeon.totalLosses)} 次。
        </p>
      </div>
    );
  }

  const playerHpPercent = battle.playerMaxHp <= 0 ? "0%" : formatPercent(battle.playerHp / battle.playerMaxHp);
  const monsterHpPercent =
    battle.monsterMaxHp <= 0 ? "0%" : formatPercent(battle.monsterHp / battle.monsterMaxHp);
  const rewardLabel = battle.rewardType === "firstClear" ? "首次通关奖励" : "重复挑战奖励";

  return (
    <div className={`battle-view battle-${battle.status}`} data-testid="battle-view" aria-live="polite">
      <div className="battle-heading">
        <div>
          <span className="label">当前关卡</span>
          <strong>{battle.dungeonName}</strong>
        </div>
        <span>{getBattleStatusText(battle.status)}</span>
      </div>

      <div className="battle-participants">
        <BattleHpBlock
          name={battle.playerName}
          hp={battle.playerHp}
          maxHp={battle.playerMaxHp}
          hpPercent={playerHpPercent}
        />
        <BattleHpBlock
          name={battle.monsterName}
          hp={battle.monsterHp}
          maxHp={battle.monsterMaxHp}
          hpPercent={monsterHpPercent}
        />
      </div>

      <div className="battle-round">当前回合：{formatNumber(battle.round)}</div>

      {battle.reward ? (
        <div className="battle-reward" data-testid="battle-reward">
          本次获得（{rewardLabel}）：{formatRewardBundle(battle.reward)}
        </div>
      ) : null}

      <ol className="battle-log" data-testid="battle-log">
        {battle.logs.slice(-8).map((log, index) => (
          <li key={`${battle.id}-${index}`}>{log}</li>
        ))}
      </ol>

      <div className="battle-actions">
        {battle.status === "running" ? (
          <button type="button" onClick={onQuickSettle} data-testid="quick-settle-battle">
            快速结算
          </button>
        ) : (
          <button type="button" onClick={() => onChallenge(battle.dungeonId)} data-testid="continue-challenge">
            继续挑战
          </button>
        )}
      </div>
    </div>
  );
}

interface BattleHpBlockProps {
  name: string;
  hp: number;
  maxHp: number;
  hpPercent: string;
}

function BattleHpBlock({ name, hp, maxHp, hpPercent }: BattleHpBlockProps) {
  return (
    <div className="battle-hp-block">
      <div className="progress-title">
        <span>{name}</span>
        <span>
          {formatNumber(hp)} / {formatNumber(maxHp)}
        </span>
      </div>
      <div className="progress-track" aria-label={`${name}气血`}>
        <div className="progress-fill" style={{ width: hpPercent }} />
      </div>
    </div>
  );
}

interface DungeonChapterGroup {
  chapterId: string;
  chapterName: string;
  recommendedRealm: string;
  dropMaterials: DungeonConfig["dropMaterials"];
  stages: DungeonConfig[];
}

function groupDungeonsByChapter(): DungeonChapterGroup[] {
  const groups: DungeonChapterGroup[] = [];

  for (const dungeon of DUNGEON_CONFIGS) {
    const group = groups.find((item) => item.chapterId === dungeon.dungeonId);

    if (group) {
      group.stages.push(dungeon);
      group.dropMaterials = Array.from(new Set([...group.dropMaterials, ...dungeon.dropMaterials]));
      continue;
    }

    groups.push({
      chapterId: dungeon.dungeonId,
      chapterName: dungeon.chapterName,
      recommendedRealm: dungeon.recommendedRealm,
      dropMaterials: [...dungeon.dropMaterials],
      stages: [dungeon],
    });
  }

  return groups;
}

function getChapterRecommendedRealmText(chapter: DungeonChapterGroup): string {
  const firstRealm = chapter.stages[0]?.recommendedRealm ?? chapter.recommendedRealm;
  const lastRealm = chapter.stages[chapter.stages.length - 1]?.recommendedRealm ?? firstRealm;

  return firstRealm === lastRealm ? firstRealm : `${firstRealm}至${lastRealm}`;
}

function getChallengeButtonText(
  isBattleRunning: boolean,
  challengeState: ReturnType<typeof getDungeonChallengeState>,
): string {
  if (isBattleRunning) {
    return "战斗中";
  }

  if (!challengeState.unlocked) {
    return challengeState.status === "lockedRealm" ? "境界不足" : "未解锁";
  }

  if (challengeState.status === "lowPower") {
    return "战力偏低";
  }

  return challengeState.isCleared ? "重复挑战" : "开始挑战";
}

function getStageStatusText(status: ReturnType<typeof getDungeonChallengeState>["status"]): string {
  if (status === "lockedRealm") {
    return "境界不足";
  }

  if (status === "lockedPrevious") {
    return "未解锁";
  }

  if (status === "lowPower") {
    return "战力偏低";
  }

  if (status === "cleared") {
    return "已首通";
  }

  return "可挑战";
}

function formatMonsterInfo(dungeon: DungeonConfig): string {
  return dungeon.monsterIds
    .map((monsterId) => {
      const monster = getMonsterConfig(monsterId);

      if (!monster) {
        return monsterId;
      }

      return `${monster.name}（气血 ${formatNumber(monster.hp)} / 攻击 ${formatNumber(
        monster.attack,
      )} / 防御 ${formatNumber(monster.defense)}）`;
    })
    .join("、");
}

function getRecentResultText(state: GameState, dungeonId: DungeonId): string {
  const result = state.dungeonProgress.recentResults[dungeonId];

  if (!result) {
    return "暂无";
  }

  return result.result === "win" ? "最近胜利" : "最近失败";
}

function getBattleStatusText(status: BattleRuntimeState["status"]): string {
  if (status === "victory") {
    return "胜利";
  }

  if (status === "defeat") {
    return "失败";
  }

  return "战斗中";
}
