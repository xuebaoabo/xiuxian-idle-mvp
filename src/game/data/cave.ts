import type { CaveConfig } from "../../types/game";

export const CAVE_CONFIG: CaveConfig = {
  gatheringArray: {
    name: "聚灵阵",
    maxLevel: 15,
    costBase: 36,
    costGrowth: 1.38,
    cultivationBonusPerLevel: 0.08,
    spiritStoneBonusPerLevel: 0.03,
  },
  herbGarden: {
    id: "herb_garden",
    name: "药圃",
    description: "栽培低阶灵植，在线和离线期间稳定产出灵草。",
    maxLevel: 12,
    baseCostSpiritStones: 48,
    baseCostCaveStone: 1,
    costGrowth: 1.42,
    effectType: "spiritGrassRate",
    effectBase: 0.3,
    effectGrowth: 0.18,
  },
  alchemyRoom: {
    id: "alchemy_room",
    name: "丹房",
    description: "调和火候与药性，降低炼丹所需灵石消耗。",
    maxLevel: 15,
    baseCostSpiritStones: 60,
    baseCostCaveStone: 1,
    costGrowth: 1.45,
    effectType: "alchemySpiritStoneDiscount",
    effectBase: 0.02,
    effectGrowth: 0.02,
  },
};
