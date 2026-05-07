import { DUNGEON_CONFIGS } from "../../game/data/dungeons";
import { formatDropTable, formatRewardBundle } from "../../game/systems/rewardSystem";
import { isRecommendedPowerMet } from "../../game/systems/dungeonSystem";
import type { BattleRuntimeState, DerivedStats, DungeonId, GameState } from "../../types/game";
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

  return (
    <section className="panel dungeon-panel" aria-labelledby="dungeon-title">
      <div className="panel-heading">
        <p className="eyebrow">秘境</p>
        <h2 id="dungeon-title">秘境挑战</h2>
      </div>

      <div className="dungeon-layout">
        <div className="dungeon-list">
          {DUNGEON_CONFIGS.map((dungeon) => {
            const recommendedMet = isRecommendedPowerMet(dungeon, stats.power);

            return (
              <article className="dungeon-card" key={dungeon.id}>
                <div className="card-title-row">
                  <h3>{dungeon.name}</h3>
                  <span className={`difficulty difficulty-${dungeon.difficulty}`}>{dungeon.difficulty}</span>
                </div>
                <p>{dungeon.description}</p>
                <div className="dungeon-meta">
                  <span>推荐战力：{formatNumber(dungeon.recommendedPower)}</span>
                  <span>当前战力：{formatNumber(stats.power)}</span>
                  <span>主要掉落：{formatDropTable(dungeon.baseDrops)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onChallenge(dungeon.id)}
                  disabled={isBattleRunning}
                  data-testid={`dungeon-challenge-${dungeon.id}`}
                >
                  {getChallengeButtonText(isBattleRunning, recommendedMet)}
                </button>
              </article>
            );
          })}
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
        <p>选择秘境后会自动进入普通攻击战斗，胜利后奖励直接写入角色资源和背包。</p>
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

  return (
    <div className={`battle-view battle-${battle.status}`} data-testid="battle-view" aria-live="polite">
      <div className="battle-heading">
        <div>
          <span className="label">当前秘境</span>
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
          本次获得：{formatRewardBundle(battle.reward)}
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

function getChallengeButtonText(isBattleRunning: boolean, recommendedMet: boolean): string {
  if (isBattleRunning) {
    return "战斗中";
  }

  return recommendedMet ? "开始挑战" : "战力偏低";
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
