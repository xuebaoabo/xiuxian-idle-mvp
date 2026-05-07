import type { MonsterConfig } from "../../types/game";

export const MONSTER_CONFIGS: MonsterConfig[] = [
  {
    id: "mountain_spirit",
    name: "山精",
    hp: 75,
    attack: 13,
    defense: 4,
    speed: 8,
    dungeonId: "qingyun_outskirts",
    drops: {
      spiritStones: { min: 5, max: 10 },
      items: {
        spirit_grass: { min: 1, max: 2 },
      },
    },
  },
  {
    id: "forest_beast",
    name: "林中妖兽",
    hp: 150,
    attack: 26,
    defense: 9,
    speed: 10,
    dungeonId: "mist_forest",
    drops: {
      spiritStones: { min: 12, max: 20 },
      items: {
        spirit_grass: { min: 1, max: 3 },
        beast_bone: { min: 1, max: 2 },
      },
    },
  },
  {
    id: "cave_remnant",
    name: "洞府残魂",
    hp: 260,
    attack: 42,
    defense: 17,
    speed: 12,
    dungeonId: "ancient_cave",
    drops: {
      spiritStones: { min: 24, max: 36 },
      items: {
        ancient_scroll: { min: 1, max: 2 },
        cave_stone: { min: 1, max: 2 },
      },
    },
  },
];
