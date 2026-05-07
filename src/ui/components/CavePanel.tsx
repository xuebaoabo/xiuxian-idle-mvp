import { CAVE_CONFIG } from "../../game/data/cave";
import {
  getGatheringArrayCultivationBonusRate,
  getGatheringArraySpiritStoneBonusRate,
  getGatheringArrayUpgradeCost,
} from "../../game/systems/selectors";
import type { DerivedStats, GameState } from "../../types/game";
import { formatNumber, formatPercent } from "../format";

interface CavePanelProps {
  state: GameState;
  stats: DerivedStats;
  onUpgrade: () => void;
}

export function CavePanel({ state, stats, onUpgrade }: CavePanelProps) {
  const level = state.cave.gatheringArrayLevel;
  const config = CAVE_CONFIG.gatheringArray;
  const cost = getGatheringArrayUpgradeCost(level);
  const isMaxLevel = level >= config.maxLevel;
  const disabled = isMaxLevel || state.player.spiritStones < cost;
  const shortfall = Math.max(0, cost - state.player.spiritStones);
  const nextLevel = Math.min(config.maxLevel, level + 1);

  return (
    <section className="panel cave-panel" aria-labelledby="cave-title">
      <div className="panel-heading">
        <p className="eyebrow">洞府</p>
        <h2 id="cave-title">{config.name}</h2>
      </div>

      <div className="cave-state">
        <div>
          <span>阵阶</span>
          <strong>{level}</strong>
        </div>
        <div>
          <span>修为加成</span>
          <strong>{formatPercent(stats.gatheringArrayBonusRate)}</strong>
        </div>
        <div>
          <span>灵石加成</span>
          <strong>{formatPercent(stats.gatheringArraySpiritStoneBonusRate)}</strong>
        </div>
        <div>
          <span>灵石产出</span>
          <strong>{formatNumber(stats.spiritStoneRatePerMinute, 1)}/分钟</strong>
        </div>
      </div>

      <div className="next-effect">
        <p>下一级修为加成：{formatPercent(getGatheringArrayCultivationBonusRate(nextLevel))}</p>
        <p>下一级灵石加成：{formatPercent(getGatheringArraySpiritStoneBonusRate(nextLevel))}</p>
      </div>

      <p className="muted">聚拢天地灵息，提升每秒修为产出，并少量强化洞府灵脉的灵石收益。</p>

      <button type="button" onClick={onUpgrade} disabled={disabled} data-testid="gathering-array-upgrade">
        {getUpgradeButtonText(isMaxLevel, cost, shortfall)}
      </button>
    </section>
  );
}

function getUpgradeButtonText(isMaxLevel: boolean, cost: number, shortfall: number): string {
  if (isMaxLevel) {
    return "已满";
  }

  if (shortfall > 0) {
    return `还差 ${formatNumber(Math.ceil(shortfall))} 灵石`;
  }

  return `升级消耗 ${formatNumber(cost)} 灵石`;
}
