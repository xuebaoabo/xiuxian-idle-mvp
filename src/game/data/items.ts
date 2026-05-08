import type { InventoryItemConfig } from "../../types/game";

export const INVENTORY_ITEM_CONFIGS: InventoryItemConfig[] = [
  {
    id: "spirit_grass",
    name: "灵草",
    description: "秘境与药圃中常见的灵植材料，是炼制基础丹药的核心消耗。",
    sources: "药圃、青云山外围、迷雾森林",
    usage: "用于炼丹。",
  },
  {
    id: "beast_bone",
    name: "妖兽残骨",
    description: "妖兽遗留的坚硬骨片，带有少量妖气。",
    sources: "青云山外围、迷雾森林、幽竹涧",
    usage: "用于炼丹，后续可用于灵兽系统。",
  },
  {
    id: "ancient_scroll",
    name: "古修残卷",
    description: "残缺的古修文字，记录着旧日洞府线索。",
    sources: "迷雾森林、古修洞府、幽竹涧、归墟残台",
    usage: "用于大境界突破，也用于炼制和强化青竹剑、归元鼎、探幽铃。",
  },
  {
    id: "cave_stone",
    name: "洞府石",
    description: "适合布置洞府阵基的灵性石料，是扩建洞府建筑的基础材料。",
    sources: "古修洞府、幽竹涧、归墟残台",
    usage: "用于大境界突破、药圃、丹房升级，也用于炼制和强化玄玉佩、归元鼎、探幽铃。",
  },
];
