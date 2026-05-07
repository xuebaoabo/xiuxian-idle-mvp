import { TECHNIQUE_CONFIGS } from "../../game/data/techniques";
import {
  getTechniqueEffectValue,
  getTechniqueUpgradeCost,
  getTechniqueUpgradeGain,
} from "../../game/systems/selectors";
import type { GameState, TechniqueConfig, TechniqueId } from "../../types/game";
import { formatNumber } from "../format";

interface TechniquePanelProps {
  state: GameState;
  onUpgrade: (techniqueId: TechniqueId) => void;
}

export function TechniquePanel({ state, onUpgrade }: TechniquePanelProps) {
  return (
    <section className="panel" aria-labelledby="technique-title">
      <div className="panel-heading">
        <p className="eyebrow">功法</p>
        <h2 id="technique-title">静修典籍</h2>
      </div>

      <div className="card-list">
        {TECHNIQUE_CONFIGS.map((config) => {
          const level = state.techniques[config.id] ?? 0;
          const cost = getTechniqueUpgradeCost(config, level);
          const isMaxLevel = level >= config.maxLevel;
          const disabled = isMaxLevel || state.player.spiritStones < cost;
          const shortfall = Math.max(0, cost - state.player.spiritStones);

          return (
            <article className="growth-card" key={config.id}>
              <div>
                <div className="card-title-row">
                  <h3>{config.name}</h3>
                  <span>{level} 层</span>
                </div>
                <p>{config.description}</p>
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
                {getUpgradeButtonText(isMaxLevel, cost, shortfall)}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function getEffectText(label: string, config: TechniqueConfig, level: number): string {
  const value = getTechniqueEffectValue(config, level);

  if (config.effectType === "cultivationRate") {
    return `${label}：修为 +${formatNumber(value, 1)}/秒`;
  }

  if (config.effectType === "hp") {
    return `${label}：气血 +${formatNumber(value)}`;
  }

  if (config.effectType === "attack") {
    return `${label}：攻击 +${formatNumber(value)}`;
  }

  return `${label}：防御 +${formatNumber(value)}`;
}

function getUpgradeGainText(config: TechniqueConfig, level: number): string {
  const gain = getTechniqueUpgradeGain(config, level);

  if (config.effectType === "cultivationRate") {
    return `升级提升：修为 +${formatNumber(gain, 1)}/秒`;
  }

  if (config.effectType === "hp") {
    return `升级提升：气血 +${formatNumber(gain)}`;
  }

  if (config.effectType === "attack") {
    return `升级提升：攻击 +${formatNumber(gain)}`;
  }

  return `升级提升：防御 +${formatNumber(gain)}`;
}

function getUpgradeButtonText(isMaxLevel: boolean, cost: number, shortfall: number): string {
  if (isMaxLevel) {
    return "已满";
  }

  if (shortfall > 0) {
    return `还差 ${formatNumber(Math.ceil(shortfall))}`;
  }

  return `${formatNumber(cost)} 灵石`;
}
