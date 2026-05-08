import type { MonsterConfig } from "../../types/game";

export const MONSTER_CONFIGS: MonsterConfig[] = [
  {
    id: "mountain_spirit",
    name: "山精",
    hp: 75,
    attack: 13,
    defense: 4,
    speed: 8,
    drops: {
      spiritStones: { min: 5, max: 10 },
      items: {
        spirit_grass: { min: 1, max: 2 },
      },
    },
  },
  {
    id: "green_vine_spirit",
    name: "青藤妖",
    hp: 110,
    attack: 18,
    defense: 6,
    speed: 9,
    drops: {
      spiritStones: { min: 8, max: 14 },
      items: {
        spirit_grass: { min: 1, max: 3 },
        beast_bone: { min: 0, max: 1 },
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
    drops: {
      spiritStones: { min: 12, max: 20 },
      items: {
        spirit_grass: { min: 1, max: 3 },
        beast_bone: { min: 1, max: 2 },
      },
    },
  },
  {
    id: "mist_wolf",
    name: "雾隐狼",
    hp: 420,
    attack: 80,
    defense: 38,
    speed: 12,
    drops: {
      spiritStones: { min: 24, max: 36 },
      items: {
        spirit_grass: { min: 2, max: 4 },
        beast_bone: { min: 1, max: 3 },
        ancient_scroll: { min: 0, max: 1 },
      },
    },
  },
  {
    id: "cave_remnant",
    name: "洞府残魂",
    hp: 1050,
    attack: 185,
    defense: 105,
    speed: 12,
    drops: {
      spiritStones: { min: 42, max: 62 },
      items: {
        ancient_scroll: { min: 1, max: 2 },
        cave_stone: { min: 1, max: 2 },
      },
    },
  },
  {
    id: "ancient_obsession",
    name: "古修执念",
    hp: 1550,
    attack: 240,
    defense: 130,
    speed: 13,
    drops: {
      spiritStones: { min: 58, max: 84 },
      items: {
        ancient_scroll: { min: 1, max: 3 },
        cave_stone: { min: 1, max: 2 },
      },
    },
  },
  {
    id: "bamboo_shadow",
    name: "幽竹灵影",
    hp: 3200,
    attack: 460,
    defense: 255,
    speed: 14,
    drops: {
      spiritStones: { min: 90, max: 130 },
      items: {
        ancient_scroll: { min: 2, max: 4 },
        cave_stone: { min: 1, max: 3 },
        beast_bone: { min: 2, max: 4 },
      },
    },
  },
  {
    id: "guixu_stone_puppet",
    name: "归墟石傀",
    hp: 6400,
    attack: 850,
    defense: 480,
    speed: 10,
    drops: {
      spiritStones: { min: 150, max: 220 },
      items: {
        ancient_scroll: { min: 3, max: 6 },
        cave_stone: { min: 3, max: 5 },
      },
    },
  },
  {
    id: "void_rift_wanderer",
    name: "裂隙游影",
    hp: 11800,
    attack: 1450,
    defense: 920,
    speed: 15,
    drops: {
      spiritStones: { min: 230, max: 320 },
      items: {
        spirit_grass: { min: 4, max: 7 },
        beast_bone: { min: 2, max: 4 },
        ancient_scroll: { min: 4, max: 7 },
        cave_stone: { min: 3, max: 6 },
      },
    },
  },
  {
    id: "void_rift_guardian",
    name: "守隙灵影",
    hp: 15200,
    attack: 1780,
    defense: 1120,
    speed: 14,
    drops: {
      spiritStones: { min: 280, max: 390 },
      items: {
        spirit_grass: { min: 5, max: 8 },
        beast_bone: { min: 3, max: 5 },
        ancient_scroll: { min: 5, max: 8 },
        cave_stone: { min: 4, max: 7 },
      },
    },
  },
  {
    id: "heavenly_abyss_beast",
    name: "天渊古兽",
    hp: 23500,
    attack: 2800,
    defense: 1780,
    speed: 13,
    drops: {
      spiritStones: { min: 360, max: 500 },
      items: {
        spirit_grass: { min: 6, max: 10 },
        beast_bone: { min: 5, max: 8 },
        ancient_scroll: { min: 6, max: 10 },
        cave_stone: { min: 5, max: 9 },
      },
    },
  },
  {
    id: "heavenly_abyss_remnant",
    name: "天渊残灵",
    hp: 30500,
    attack: 3350,
    defense: 2150,
    speed: 12,
    drops: {
      spiritStones: { min: 430, max: 610 },
      items: {
        spirit_grass: { min: 7, max: 11 },
        beast_bone: { min: 5, max: 9 },
        ancient_scroll: { min: 7, max: 12 },
        cave_stone: { min: 6, max: 10 },
      },
    },
  },
  {
    id: "meteor_spirit",
    name: "星砂灵体",
    hp: 47000,
    attack: 5200,
    defense: 3300,
    speed: 14,
    drops: {
      spiritStones: { min: 560, max: 780 },
      items: {
        spirit_grass: { min: 8, max: 13 },
        beast_bone: { min: 6, max: 10 },
        ancient_scroll: { min: 9, max: 14 },
        cave_stone: { min: 7, max: 12 },
      },
    },
  },
  {
    id: "starfall_colossus",
    name: "星陨巨像",
    hp: 61000,
    attack: 6300,
    defense: 3950,
    speed: 10,
    drops: {
      spiritStones: { min: 660, max: 920 },
      items: {
        spirit_grass: { min: 9, max: 14 },
        beast_bone: { min: 8, max: 12 },
        ancient_scroll: { min: 10, max: 16 },
        cave_stone: { min: 8, max: 14 },
      },
    },
  },
  {
    id: "tribulation_shadow",
    name: "劫域幽影",
    hp: 90000,
    attack: 9200,
    defense: 5900,
    speed: 16,
    drops: {
      spiritStones: { min: 820, max: 1120 },
      items: {
        spirit_grass: { min: 10, max: 16 },
        beast_bone: { min: 8, max: 13 },
        ancient_scroll: { min: 12, max: 18 },
        cave_stone: { min: 10, max: 16 },
      },
    },
  },
  {
    id: "nine_heavens_guardian",
    name: "九霄守域者",
    hp: 118000,
    attack: 11200,
    defense: 7200,
    speed: 13,
    drops: {
      spiritStones: { min: 980, max: 1360 },
      items: {
        spirit_grass: { min: 12, max: 18 },
        beast_bone: { min: 10, max: 15 },
        ancient_scroll: { min: 14, max: 22 },
        cave_stone: { min: 12, max: 19 },
      },
    },
  },
];
