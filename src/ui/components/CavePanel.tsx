import { CAVE_CONFIG } from "../../game/data/cave";
import {
  getAlchemyRoomUpgradeCost,
  getHerbGardenUpgradeCost,
} from "../../game/systems/caveSystem";
import {
  getAlchemyRoomDiscountRate,
  getGatheringArrayCultivationBonusRate,
  getGatheringArraySpiritStoneBonusRate,
  getGatheringArrayUpgradeCost,
  getHerbGardenSpiritGrassRatePerMinute,
} from "../../game/systems/selectors";
import type { DerivedStats, GameState } from "../../types/game";
import { formatNumber, formatPercent } from "../format";

interface CavePanelProps {
  state: GameState;
  stats: DerivedStats;
  onUpgradeGatheringArray: () => void;
  onUpgradeHerbGarden: () => void;
  onUpgradeAlchemyRoom: () => void;
}

export function CavePanel({
  state,
  stats,
  onUpgradeGatheringArray,
  onUpgradeHerbGarden,
  onUpgradeAlchemyRoom,
}: CavePanelProps) {
  return (
    <section className="panel cave-panel" aria-labelledby="cave-title">
      <div className="panel-heading">
        <p className="eyebrow">洞府</p>
        <h2 id="cave-title">洞府经营</h2>
      </div>

      <div className="cave-building-list">
        <GatheringArrayCard state={state} stats={stats} onUpgrade={onUpgradeGatheringArray} />
        <HerbGardenCard state={state} stats={stats} onUpgrade={onUpgradeHerbGarden} />
        <AlchemyRoomCard state={state} stats={stats} onUpgrade={onUpgradeAlchemyRoom} />
      </div>
    </section>
  );
}

interface CaveBuildingCardProps {
  state: GameState;
  stats: DerivedStats;
  onUpgrade: () => void;
}

function GatheringArrayCard({ state, stats, onUpgrade }: CaveBuildingCardProps) {
  const level = state.cave.gatheringArrayLevel;
  const config = CAVE_CONFIG.gatheringArray;
  const cost = getGatheringArrayUpgradeCost(level);
  const isMaxLevel = level >= config.maxLevel;
  const shortfall = Math.max(0, cost - state.player.spiritStones);
  const nextLevel = Math.min(config.maxLevel, level + 1);

  return (
    <article className="cave-building-card" data-testid="cave-building-gathering-array">
      <div className="card-title-row">
        <h3>{config.name}</h3>
        <span>{level} 阶</span>
      </div>
      <p>聚拢天地灵息，提升每秒修为产出，并少量强化洞府灵脉的灵石收益。</p>
      <div className="cave-state">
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
        <div>
          <span>下阶修为</span>
          <strong>{formatPercent(getGatheringArrayCultivationBonusRate(nextLevel))}</strong>
        </div>
      </div>
      <div className="next-effect">
        <p>下一级灵石加成：{formatPercent(getGatheringArraySpiritStoneBonusRate(nextLevel))}</p>
      </div>
      <button type="button" onClick={onUpgrade} disabled={isMaxLevel} data-testid="gathering-array-upgrade">
        {getSpiritStoneButtonText(isMaxLevel, cost, shortfall)}
      </button>
    </article>
  );
}

function HerbGardenCard({ state, stats, onUpgrade }: CaveBuildingCardProps) {
  const level = state.cave.herbGardenLevel;
  const config = CAVE_CONFIG.herbGarden;
  const cost = getHerbGardenUpgradeCost(level);
  const isMaxLevel = level >= config.maxLevel;
  const nextLevel = Math.min(config.maxLevel, level + 1);

  return (
    <article className="cave-building-card" data-testid="cave-building-herb-garden">
      <div className="card-title-row">
        <h3>{config.name}</h3>
        <span>{level} 级</span>
      </div>
      <p>{config.description}</p>
      <div className="cave-state">
        <div>
          <span>灵草产出</span>
          <strong>{formatNumber(stats.herbGardenSpiritGrassRatePerMinute, 1)}/分钟</strong>
        </div>
        <div>
          <span>下级产出</span>
          <strong>{formatNumber(getHerbGardenSpiritGrassRatePerMinute(nextLevel), 1)}/分钟</strong>
        </div>
        <div>
          <span>灵石消耗</span>
          <strong>{formatNumber(cost.spiritStones)}</strong>
        </div>
        <div>
          <span>洞府石消耗</span>
          <strong>{formatNumber(cost.caveStone)}</strong>
        </div>
      </div>
      <button type="button" onClick={onUpgrade} disabled={isMaxLevel} data-testid="herb-garden-upgrade">
        {getCaveBuildingButtonText(state, isMaxLevel, cost)}
      </button>
    </article>
  );
}

function AlchemyRoomCard({ state, stats, onUpgrade }: CaveBuildingCardProps) {
  const level = state.cave.alchemyRoomLevel;
  const config = CAVE_CONFIG.alchemyRoom;
  const cost = getAlchemyRoomUpgradeCost(level);
  const isMaxLevel = level >= config.maxLevel;
  const nextLevel = Math.min(config.maxLevel, level + 1);

  return (
    <article className="cave-building-card" data-testid="cave-building-alchemy-room">
      <div className="card-title-row">
        <h3>{config.name}</h3>
        <span>{level} 级</span>
      </div>
      <p>{config.description}</p>
      <div className="cave-state">
        <div>
          <span>当前减免</span>
          <strong>{formatPercent(stats.alchemySpiritStoneDiscountRate)}</strong>
        </div>
        <div>
          <span>下级减免</span>
          <strong>{formatPercent(getAlchemyRoomDiscountRate(nextLevel))}</strong>
        </div>
        <div>
          <span>灵石消耗</span>
          <strong>{formatNumber(cost.spiritStones)}</strong>
        </div>
        <div>
          <span>洞府石消耗</span>
          <strong>{formatNumber(cost.caveStone)}</strong>
        </div>
      </div>
      <button type="button" onClick={onUpgrade} disabled={isMaxLevel} data-testid="alchemy-room-upgrade">
        {getCaveBuildingButtonText(state, isMaxLevel, cost)}
      </button>
    </article>
  );
}

function getSpiritStoneButtonText(isMaxLevel: boolean, cost: number, shortfall: number): string {
  if (isMaxLevel) {
    return "已满";
  }

  if (shortfall > 0) {
    return `还差 ${formatNumber(Math.ceil(shortfall))} 灵石`;
  }

  return `升级消耗 ${formatNumber(cost)} 灵石`;
}

function getCaveBuildingButtonText(
  state: GameState,
  isMaxLevel: boolean,
  cost: { spiritStones: number; caveStone: number },
): string {
  if (isMaxLevel) {
    return "已满";
  }

  if (state.player.spiritStones < cost.spiritStones) {
    return `还差 ${formatNumber(Math.ceil(cost.spiritStones - state.player.spiritStones))} 灵石`;
  }

  if ((state.inventory.materials.cave_stone ?? 0) < cost.caveStone) {
    return `还差 ${formatNumber(Math.ceil(cost.caveStone - (state.inventory.materials.cave_stone ?? 0)))} 洞府石`;
  }

  return `升级：${formatNumber(cost.spiritStones)} 灵石 · ${formatNumber(cost.caveStone)} 洞府石`;
}
