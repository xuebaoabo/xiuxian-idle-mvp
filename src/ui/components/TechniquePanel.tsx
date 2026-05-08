import { TECHNIQUE_CONFIGS } from "../../game/data/techniques";
import {
  getTechniqueEffectValue,
  getTechniqueUnlockText,
  getTechniqueUpgradeCost,
  getTechniqueUpgradeGain,
  isTechniqueUnlocked,
} from "../../game/systems/selectors";
import type { GameState, TechniqueCategory, TechniqueConfig, TechniqueId } from "../../types/game";
import { formatNumber, formatPercent } from "../format";

interface TechniquePanelProps {
  state: GameState;
  onUpgrade: (techniqueId: TechniqueId) => void;
}

const TECHNIQUE_GROUPS: Array<{ category: TechniqueCategory; label: string }> = [
  { category: "cultivation", label: "修炼" },
  { category: "hp", label: "气血" },
  { category: "attack", label: "攻击" },
  { category: "defense", label: "防御" },
  { category: "resource", label: "资源" },
];

export function TechniquePanel({ state, onUpgrade }: TechniquePanelProps) {
  return (
    <section className="panel technique-panel" aria-labelledby="technique-title">
      <div className="panel-heading">
        <p className="eyebrow">功法</p>
        <h2 id="technique-title">静修典籍</h2>
      </div>

      <div className="technique-group-list">
        {TECHNIQUE_GROUPS.map((group) => {
          const configs = TECHNIQUE_CONFIGS.filter((config) => config.category === group.category);

          return (
            <section className="technique-group" key={group.category} aria-label={`${group.label}功法`}>
              <h3>{group.label}</h3>
              <div className="card-list technique-card-list">
                {configs.map((config) => (
                  <TechniqueCard
                    config={config}
                    key={config.id}
                    state={state}
                    onUpgrade={onUpgrade}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}

interface TechniqueCardProps {
  config: TechniqueConfig;
  state: GameState;
  onUpgrade: (techniqueId: TechniqueId) => void;
}

function TechniqueCard({ config, state, onUpgrade }: TechniqueCardProps) {
  const level = state.techniques[config.id] ?? 0;
  const cost = getTechniqueUpgradeCost(config, level);
  const unlocked = isTechniqueUnlocked(state, config);
  const isMaxLevel = level >= config.maxLevel;
  const shortfall = Math.max(0, cost - state.player.spiritStones);
  const disabled = !unlocked || isMaxLevel || shortfall > 0;

  return (
    <article
      className={`growth-card technique-card ${unlocked ? "" : "is-locked"}`}
      data-testid={`technique-card-${config.id}`}
    >
      <div>
        <div className="card-title-row">
          <h4>{config.name}</h4>
          <span>{unlocked ? `${level} 层` : getLockedStatusText(config)}</span>
        </div>
        <p>{config.description}</p>
        <div className="technique-meta">
          <span>解锁条件：{getTechniqueUnlockText(config)}</span>
          <span>来源：{config.source === "normal" ? "普通" : "商城"}</span>
          <span>升级消耗：{isMaxLevel ? "已满级" : `${formatNumber(cost)} 灵石`}</span>
        </div>
        <div className="effect-list">
          <p>{getEffectText("当前效果", config, level)}</p>
          <p>{isMaxLevel ? "下级效果：已达上限" : getEffectText("下级效果", config, level + 1)}</p>
          <p className="effect-line">
            {isMaxLevel ? "升级提升：无" : getUpgradeGainText(config, level)}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onUpgrade(config.id)}
        disabled={disabled}
        data-testid={`technique-upgrade-${config.id}`}
      >
        {getUpgradeButtonText(config, unlocked, isMaxLevel, cost, shortfall)}
      </button>
    </article>
  );
}

function getEffectText(label: string, config: TechniqueConfig, level: number): string {
  const value = getTechniqueEffectValue(config, level);

  return `${label}：${formatTechniqueEffect(config, value)}`;
}

function getUpgradeGainText(config: TechniqueConfig, level: number): string {
  const gain = getTechniqueUpgradeGain(config, level);

  return `升级提升：${formatTechniqueEffect(config, gain)}`;
}

function formatTechniqueEffect(config: TechniqueConfig, value: number): string {
  if (config.effectType === "cultivationRate") {
    return `修为 +${formatNumber(value, 1)}/秒`;
  }

  if (config.effectType === "hp") {
    return `气血 +${formatNumber(value)}`;
  }

  if (config.effectType === "attack") {
    return `攻击 +${formatNumber(value)}`;
  }

  if (config.effectType === "defense") {
    return `防御 +${formatNumber(value, 1)}`;
  }

  if (config.effectType === "spiritStoneRateBonus") {
    return `灵石产出 +${formatPercent(value)}`;
  }

  if (config.effectType === "spiritGrassRateBonus") {
    return `灵草产出 +${formatPercent(value)}`;
  }

  if (config.effectType === "spiritStoneAndGrassRateBonus") {
    return `灵石/灵草产出 +${formatPercent(value)}`;
  }

  if (config.effectType === "dungeonSpiritStoneRewardBonus") {
    return `秘境灵石奖励 +${formatPercent(value)}`;
  }

  return `功法效果 +${formatPercent(value)}`;
}

function getUpgradeButtonText(
  config: TechniqueConfig,
  unlocked: boolean,
  isMaxLevel: boolean,
  cost: number,
  shortfall: number,
): string {
  if (!unlocked) {
    return getLockedStatusText(config);
  }

  if (isMaxLevel) {
    return "已满级";
  }

  if (shortfall > 0) {
    return `还差 ${formatNumber(Math.ceil(shortfall))}`;
  }

  return `${formatNumber(cost)} 灵石`;
}

function getLockedStatusText(config: TechniqueConfig): string {
  return config.source === "premium" ? "未研习" : "未解锁";
}
