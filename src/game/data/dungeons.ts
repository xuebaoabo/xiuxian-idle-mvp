import type { DungeonConfig } from "../../types/game";

export const DUNGEON_CONFIGS: DungeonConfig[] = [
  {
    id: "qingyun_outskirts",
    name: "青云山外围",
    description: "山脚灵气浅薄，偶有山精出没，适合初入修行者试炼。",
    recommendedPower: 300,
    difficulty: "低",
    monsterIds: ["mountain_spirit"],
    baseDrops: {
      spiritStones: { min: 18, max: 28 },
      cultivation: { min: 8, max: 14 },
      items: {
        spirit_grass: { min: 2, max: 4 },
      },
    },
    unlockCondition: {
      type: "power",
      requiredPower: 0,
    },
  },
  {
    id: "mist_forest",
    name: "迷雾森林",
    description: "林雾终年不散，妖兽借雾潜伏，需有稳固根基再深入。",
    recommendedPower: 600,
    difficulty: "中",
    monsterIds: ["forest_beast"],
    baseDrops: {
      spiritStones: { min: 36, max: 52 },
      cultivation: { min: 18, max: 28 },
      items: {
        spirit_grass: { min: 3, max: 6 },
        beast_bone: { min: 1, max: 2 },
      },
    },
    unlockCondition: {
      type: "power",
      requiredPower: 0,
    },
  },
  {
    id: "ancient_cave",
    name: "古修洞府",
    description: "荒废洞府仍有残魂徘徊，胜者可带回旧时代遗物。",
    recommendedPower: 1000,
    difficulty: "高",
    monsterIds: ["cave_remnant"],
    baseDrops: {
      spiritStones: { min: 70, max: 96 },
      cultivation: { min: 36, max: 58 },
      items: {
        ancient_scroll: { min: 1, max: 2 },
        cave_stone: { min: 1, max: 3 },
      },
    },
    unlockCondition: {
      type: "power",
      requiredPower: 0,
    },
  },
];
