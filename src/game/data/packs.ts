import type { PackConfig } from "../../types/game";

export const PACK_CONFIGS: PackConfig[] = [
  {
    id: "spirit_stone_pack_small",
    name: "小袋灵石",
    description: "打开后获得灵石 x500。",
    category: "spirit_stone",
    reward: {
      spiritStones: 500,
    },
  },
  {
    id: "spirit_stone_pack_medium",
    name: "中袋灵石",
    description: "打开后获得灵石 x2000。",
    category: "spirit_stone",
    reward: {
      spiritStones: 2000,
    },
  },
  {
    id: "spirit_stone_pack_large",
    name: "大袋灵石",
    description: "打开后获得灵石 x5000。",
    category: "spirit_stone",
    reward: {
      spiritStones: 5000,
    },
  },
  {
    id: "spirit_grass_pack_small",
    name: "灵草小包",
    description: "打开后获得灵草 x8。",
    category: "material",
    reward: {
      materials: {
        spirit_grass: 8,
      },
    },
  },
  {
    id: "beast_bone_pack_small",
    name: "妖兽残骨小包",
    description: "打开后获得妖兽残骨 x4。",
    category: "material",
    reward: {
      materials: {
        beast_bone: 4,
      },
    },
  },
  {
    id: "ancient_scroll_pack_small",
    name: "古修残卷小包",
    description: "打开后获得古修残卷 x3。",
    category: "material",
    reward: {
      materials: {
        ancient_scroll: 3,
      },
    },
  },
  {
    id: "cave_stone_pack_small",
    name: "洞府石小包",
    description: "打开后获得洞府石 x3。",
    category: "material",
    reward: {
      materials: {
        cave_stone: 3,
      },
    },
  },
];
