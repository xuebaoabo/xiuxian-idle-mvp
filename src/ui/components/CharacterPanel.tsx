import type { DerivedStats, GameState } from "../../types/game";
import {
  formatBreakthroughMaterialCost,
  formatBreakthroughShortfalls,
  getRealmDisplayName,
} from "../../game/systems/realmSystem";
import { formatNumber, formatPercent } from "../format";

interface CharacterPanelProps {
  state: GameState;
  stats: DerivedStats;
  onBreakthrough: () => void;
}

export function CharacterPanel({ state, stats, onBreakthrough }: CharacterPanelProps) {
  const requiredText =
    stats.requiredCultivation === null
      ? "已达上限"
      : `${formatNumber(state.player.cultivation, 1)} / ${formatNumber(stats.requiredCultivation)}`;

  return (
    <section className="panel character-panel" aria-labelledby="character-title">
      <div className="panel-heading">
        <p className="eyebrow">角色</p>
        <h2 id="character-title">{state.player.name}</h2>
      </div>

      <div className="realm-row">
        <div>
          <span className="label">大境界</span>
          <strong>{stats.realm.majorRealm}</strong>
        </div>
        <div>
          <span className="label">小境界</span>
          <strong>{getRealmDisplayName(stats.realm)}</strong>
        </div>
        <div>
          <span className="label">战力</span>
          <strong>{formatNumber(stats.power)}</strong>
        </div>
      </div>

      <div className="progress-block">
        <div className="progress-title">
          <span>修为</span>
          <span>{requiredText}</span>
        </div>
        <div className="progress-track" aria-label="修为进度">
          <div className="progress-fill" style={{ width: formatPercent(stats.cultivationProgress) }} />
        </div>
      </div>

      <div className="stat-grid">
        <div>
          <span>灵石</span>
          <strong>{formatNumber(state.player.spiritStones, 1)}</strong>
        </div>
        <div>
          <span>气血</span>
          <strong>{formatNumber(stats.hp)}</strong>
        </div>
        <div>
          <span>攻击</span>
          <strong>{formatNumber(stats.attack)}</strong>
        </div>
        <div>
          <span>防御</span>
          <strong>{formatNumber(stats.defense)}</strong>
        </div>
        <div>
          <span>修炼速度</span>
          <strong>{formatNumber(stats.cultivationRate, 1)}/秒</strong>
        </div>
        <div>
          <span>聚灵加成</span>
          <strong>{formatPercent(stats.gatheringArrayBonusRate)}</strong>
        </div>
        <div>
          <span>灵石产出</span>
          <strong>{formatNumber(stats.spiritStoneRatePerMinute, 1)}/分钟</strong>
        </div>
        <div>
          <span>灵脉加成</span>
          <strong>{formatPercent(stats.gatheringArraySpiritStoneBonusRate)}</strong>
        </div>
      </div>

      <div className="breakthrough-info">
        <p className="requirement-line">{getBreakthroughRequirementText(stats)}</p>
        <div className="breakthrough-checklist" aria-label="突破条件">
          {getBreakthroughStatusLines(stats).map((line) => (
            <span className={line.ok ? "is-ok" : "is-missing"} key={line.text}>
              {line.text}
            </span>
          ))}
        </div>
      </div>

      <button
        className={`primary-action ${stats.canBreakthrough ? "is-ready" : ""}`}
        type="button"
        onClick={onBreakthrough}
        disabled={!stats.canBreakthrough}
        data-testid="breakthrough-button"
      >
        {getBreakthroughButtonText(stats)}
      </button>
    </section>
  );
}

function getBreakthroughRequirementText(stats: DerivedStats): string {
  if (!stats.nextRealm || stats.requiredCultivation === null) {
    return "当前阶段已无更高境界。";
  }

  return `突破消耗：修为 ${formatNumber(stats.requiredCultivation)} · 灵石 ${formatNumber(
    stats.requiredSpiritStones ?? 0,
  )} · 突破材料 ${formatBreakthroughMaterialCost(stats.breakthroughMaterialCost)}`;
}

function getBreakthroughButtonText(stats: DerivedStats): string {
  if (!stats.nextRealm) {
    return "境界已满";
  }

  if (!stats.hasBreakthroughCultivation) {
    return `还差 ${formatNumber(Math.ceil(stats.cultivationShortfall))} 修为`;
  }

  if (!stats.hasBreakthroughSpiritStones) {
    return `还差 ${formatNumber(Math.ceil(stats.spiritStoneShortfall))} 灵石`;
  }

  if (!stats.hasBreakthroughMaterials) {
    return "缺少突破材料";
  }

  return `突破至${getRealmDisplayName(stats.nextRealm)}`;
}

function getBreakthroughStatusLines(stats: DerivedStats): Array<{ text: string; ok: boolean }> {
  if (!stats.nextRealm || stats.requiredCultivation === null) {
    return [{ text: "当前阶段已无更高境界", ok: true }];
  }

  return [
    {
      text: stats.hasBreakthroughCultivation
        ? "修为已足"
        : `修为不足，还差 ${formatNumber(Math.ceil(stats.cultivationShortfall))}`,
      ok: stats.hasBreakthroughCultivation,
    },
    {
      text: stats.hasBreakthroughSpiritStones
        ? "灵石已足"
        : `灵石不足，还差 ${formatNumber(Math.ceil(stats.spiritStoneShortfall))}`,
      ok: stats.hasBreakthroughSpiritStones,
    },
    {
      text: stats.hasBreakthroughMaterials
        ? "突破材料已足"
        : `材料不足：${formatBreakthroughShortfalls(stats.breakthroughShortfalls)}`,
      ok: stats.hasBreakthroughMaterials,
    },
  ];
}
