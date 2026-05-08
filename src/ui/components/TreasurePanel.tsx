import { TREASURE_CONFIGS } from "../../game/data/treasures";
import {
  canUnlockTreasure,
  canUpgradeTreasure,
  formatTreasureCost,
  formatTreasureEffect,
  getTreasureUpgradeCost,
} from "../../game/systems/treasureSystem";
import type { DerivedStats, GameState, TreasureConfig, TreasureId } from "../../types/game";
import { formatNumber, formatPercent } from "../format";

interface TreasurePanelProps {
  state: GameState;
  stats: DerivedStats;
  onUnlock: (treasureId: TreasureId) => void;
  onEquip: (treasureId: TreasureId) => void;
  onUpgrade: (treasureId: TreasureId) => void;
}

export function TreasurePanel({
  state,
  stats,
  onUnlock,
  onEquip,
  onUpgrade,
}: TreasurePanelProps) {
  return (
    <section className="panel treasure-panel" aria-labelledby="treasure-title">
      <div className="panel-heading">
        <p className="eyebrow">法宝</p>
        <h2 id="treasure-title">法宝炼养</h2>
      </div>

      <div className="treasure-summary">
        <div>
          <span>法宝气血</span>
          <strong>+{formatNumber(stats.treasureHpBonus)}</strong>
        </div>
        <div>
          <span>法宝攻击</span>
          <strong>+{formatNumber(stats.treasureAttackBonus)}</strong>
        </div>
        <div>
          <span>修炼加成</span>
          <strong>{formatPercent(stats.treasureCultivationRateBonusRate)}</strong>
        </div>
        <div>
          <span>秘境灵石</span>
          <strong>{formatPercent(stats.treasureDungeonSpiritStoneRewardBonusRate)}</strong>
        </div>
      </div>

      <div className="treasure-list">
        {TREASURE_CONFIGS.map((treasure) => (
          <TreasureCard
            key={treasure.id}
            treasure={treasure}
            state={state}
            onUnlock={onUnlock}
            onEquip={onEquip}
            onUpgrade={onUpgrade}
          />
        ))}
      </div>
    </section>
  );
}

interface TreasureCardProps {
  treasure: TreasureConfig;
  state: GameState;
  onUnlock: (treasureId: TreasureId) => void;
  onEquip: (treasureId: TreasureId) => void;
  onUpgrade: (treasureId: TreasureId) => void;
}

function TreasureCard({ treasure, state, onUnlock, onEquip, onUpgrade }: TreasureCardProps) {
  const owned = state.treasures.owned[treasure.id];
  const unlocked = owned?.unlocked === true;
  const level = owned?.level ?? 0;
  const equipped = state.treasures.equipped[treasure.slot] === treasure.id;
  const unlockCheck = canUnlockTreasure(state, treasure.id);
  const upgradeCheck = canUpgradeTreasure(state, treasure.id);
  const upgradeCost = getTreasureUpgradeCost(treasure, Math.max(1, level));
  const nextLevel = Math.min(treasure.maxLevel, level + 1);

  return (
    <article className="treasure-card" data-testid={`treasure-card-${treasure.id}`}>
      <div>
        <div className="card-title-row">
          <h3>{treasure.name}</h3>
          <span>{treasure.type}</span>
        </div>
        <p>{treasure.description}</p>
        <div className="treasure-meta">
          <span>状态：{getTreasureStatusText(unlocked, equipped)}</span>
          <span>等级：{unlocked ? `${level} / ${treasure.maxLevel}` : "未炼制"}</span>
          <span>当前效果：{unlocked ? formatTreasureEffect(treasure, level) : "无"}</span>
          <span>
            下级效果：
            {unlocked && level < treasure.maxLevel ? formatTreasureEffect(treasure, nextLevel) : "无"}
          </span>
          <span>炼制消耗：{formatTreasureCost(treasure.unlockCost)}</span>
          <span>强化消耗：{unlocked ? formatTreasureCost(upgradeCost) : "炼制后可强化"}</span>
        </div>
      </div>

      <div className="treasure-actions">
        {!unlocked ? (
          <button type="button" onClick={() => onUnlock(treasure.id)} data-testid={`unlock-treasure-${treasure.id}`}>
            {getUnlockButtonText(unlockCheck)}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onEquip(treasure.id)}
            disabled={equipped}
            data-testid={`equip-treasure-${treasure.id}`}
          >
            {equipped ? "已装备" : "装备"}
          </button>
        )}

        <button
          className="ghost-action"
          type="button"
          onClick={() => onUpgrade(treasure.id)}
          disabled={unlocked && level >= treasure.maxLevel}
          data-testid={`upgrade-treasure-${treasure.id}`}
        >
          {getUpgradeButtonText(unlocked, level >= treasure.maxLevel, upgradeCheck)}
        </button>
      </div>
    </article>
  );
}

function getTreasureStatusText(unlocked: boolean, equipped: boolean): string {
  if (!unlocked) {
    return "未炼制";
  }

  return equipped ? "已装备" : "已炼制";
}

function getUnlockButtonText(check: ReturnType<typeof canUnlockTreasure>): string {
  if (check.ok) {
    return "炼制";
  }

  return getMissingText(check);
}

function getUpgradeButtonText(
  unlocked: boolean,
  isMaxLevel: boolean,
  check: ReturnType<typeof canUpgradeTreasure>,
): string {
  if (!unlocked) {
    return "未炼制";
  }

  if (isMaxLevel) {
    return "已满级";
  }

  if (check.ok) {
    return "强化";
  }

  return getMissingText(check);
}

function getMissingText(check: ReturnType<typeof canUnlockTreasure>): string {
  if (check.missingSpiritStones > 0) {
    return `缺灵石 ${formatNumber(check.missingSpiritStones)}`;
  }

  if (check.missingAncientScroll > 0) {
    return `缺残卷 ${formatNumber(check.missingAncientScroll)}`;
  }

  if (check.missingCaveStone > 0) {
    return `缺洞府石 ${formatNumber(check.missingCaveStone)}`;
  }

  return "不可用";
}
