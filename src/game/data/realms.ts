import type { BreakthroughMaterialCost, RealmConfig } from "../../types/game";

type AdvancedStageKey = "early" | "middle" | "late";

interface AdvancedRealmSpec {
  idPrefix: string;
  name: string;
  majorRealm: string;
  requiredCultivationBase: number;
  spiritStoneCostBase: number;
  hpStart: number;
  hpEnd: number;
  attackStart: number;
  attackEnd: number;
  defenseStart: number;
  defenseEnd: number;
  cultivationRateStart: number;
  cultivationRateEnd: number;
}

interface AdvancedStageSpec {
  key: AdvancedStageKey;
  name: string;
  requiredCultivationMultiplier: number;
  spiritStoneCostMultiplier: number;
}

const COMMON_UNLOCK_FEATURES = ["修炼", "功法", "洞府", "秘境", "丹房", "法宝"];

const BASE_REALM_CONFIGS: RealmConfig[] = [
  {
    id: "qi_refining_1",
    name: "炼气一层",
    majorRealm: "炼气期",
    stageName: "一层",
    stageLevel: 1,
    level: 1,
    requiredCultivation: 80,
    breakthroughSpiritStoneCost: 20,
    baseHp: 110,
    baseAttack: 14,
    baseDefense: 7,
    baseCultivationRate: 5.5,
    unlockFeatures: ["修炼", "功法", "洞府", "秘境"],
  },
  {
    id: "qi_refining_2",
    name: "炼气二层",
    majorRealm: "炼气期",
    stageName: "二层",
    stageLevel: 2,
    level: 2,
    requiredCultivation: 160,
    breakthroughSpiritStoneCost: 35,
    baseHp: 128,
    baseAttack: 17,
    baseDefense: 9,
    baseCultivationRate: 6.4,
    unlockFeatures: ["修炼", "功法", "洞府", "秘境"],
  },
  {
    id: "qi_refining_3",
    name: "炼气三层",
    majorRealm: "炼气期",
    stageName: "三层",
    stageLevel: 3,
    level: 3,
    requiredCultivation: 280,
    breakthroughSpiritStoneCost: 55,
    baseHp: 150,
    baseAttack: 21,
    baseDefense: 11,
    baseCultivationRate: 7.4,
    unlockFeatures: ["修炼", "功法", "洞府", "秘境"],
  },
  {
    id: "qi_refining_4",
    name: "炼气四层",
    majorRealm: "炼气期",
    stageName: "四层",
    stageLevel: 4,
    level: 4,
    requiredCultivation: 430,
    breakthroughSpiritStoneCost: 80,
    baseHp: 176,
    baseAttack: 25,
    baseDefense: 14,
    baseCultivationRate: 8.5,
    unlockFeatures: ["修炼", "功法", "洞府", "秘境"],
  },
  {
    id: "qi_refining_5",
    name: "炼气五层",
    majorRealm: "炼气期",
    stageName: "五层",
    stageLevel: 5,
    level: 5,
    requiredCultivation: 620,
    breakthroughSpiritStoneCost: 110,
    baseHp: 206,
    baseAttack: 30,
    baseDefense: 17,
    baseCultivationRate: 9.8,
    unlockFeatures: ["修炼", "功法", "洞府", "秘境"],
  },
  {
    id: "qi_refining_6",
    name: "炼气六层",
    majorRealm: "炼气期",
    stageName: "六层",
    stageLevel: 6,
    level: 6,
    requiredCultivation: 860,
    breakthroughSpiritStoneCost: 145,
    baseHp: 240,
    baseAttack: 36,
    baseDefense: 21,
    baseCultivationRate: 11.2,
    unlockFeatures: ["修炼", "功法", "洞府", "秘境"],
  },
  {
    id: "qi_refining_7",
    name: "炼气七层",
    majorRealm: "炼气期",
    stageName: "七层",
    stageLevel: 7,
    level: 7,
    requiredCultivation: 1150,
    breakthroughSpiritStoneCost: 190,
    baseHp: 278,
    baseAttack: 43,
    baseDefense: 25,
    baseCultivationRate: 12.8,
    unlockFeatures: ["修炼", "功法", "洞府", "秘境"],
  },
  {
    id: "qi_refining_8",
    name: "炼气八层",
    majorRealm: "炼气期",
    stageName: "八层",
    stageLevel: 8,
    level: 8,
    requiredCultivation: 1500,
    breakthroughSpiritStoneCost: 240,
    baseHp: 320,
    baseAttack: 51,
    baseDefense: 30,
    baseCultivationRate: 14.5,
    unlockFeatures: ["修炼", "功法", "洞府", "秘境"],
  },
  {
    id: "qi_refining_9",
    name: "炼气九层",
    majorRealm: "炼气期",
    stageName: "九层",
    stageLevel: 9,
    level: 9,
    requiredCultivation: 1920,
    breakthroughSpiritStoneCost: 300,
    baseHp: 366,
    baseAttack: 60,
    baseDefense: 36,
    baseCultivationRate: 16.4,
    unlockFeatures: ["修炼", "功法", "洞府", "秘境"],
  },
  {
    id: "qi_refining_perfect",
    name: "炼气圆满",
    majorRealm: "炼气期",
    stageName: "圆满",
    stageLevel: 10,
    level: 10,
    requiredCultivation: 2450,
    breakthroughSpiritStoneCost: 380,
    breakthroughMaterialCost: {
      pills: {
        qi_gathering_pill: 1,
      },
    },
    baseHp: 418,
    baseAttack: 70,
    baseDefense: 43,
    baseCultivationRate: 18.5,
    unlockFeatures: ["修炼", "功法", "洞府", "秘境", "丹房"],
  },
  {
    id: "foundation_early",
    name: "筑基初期",
    majorRealm: "筑基期",
    stageName: "初期",
    stageLevel: 1,
    level: 11,
    requiredCultivation: 3300,
    breakthroughSpiritStoneCost: 520,
    baseHp: 500,
    baseAttack: 86,
    baseDefense: 54,
    baseCultivationRate: 21,
    unlockFeatures: ["修炼", "功法", "洞府", "秘境", "丹房"],
  },
  {
    id: "foundation_middle",
    name: "筑基中期",
    majorRealm: "筑基期",
    stageName: "中期",
    stageLevel: 2,
    level: 12,
    requiredCultivation: 4600,
    breakthroughSpiritStoneCost: 720,
    baseHp: 590,
    baseAttack: 104,
    baseDefense: 68,
    baseCultivationRate: 24,
    unlockFeatures: ["修炼", "功法", "洞府", "秘境", "丹房"],
  },
  {
    id: "foundation_late",
    name: "筑基后期",
    majorRealm: "筑基期",
    stageName: "后期",
    stageLevel: 3,
    level: 13,
    requiredCultivation: 6200,
    breakthroughSpiritStoneCost: 980,
    baseHp: 700,
    baseAttack: 126,
    baseDefense: 86,
    baseCultivationRate: 28,
    unlockFeatures: ["修炼", "功法", "洞府", "秘境", "丹房"],
  },
  {
    id: "foundation_perfect",
    name: "筑基圆满",
    majorRealm: "筑基期",
    stageName: "圆满",
    stageLevel: 4,
    level: 14,
    requiredCultivation: 8200,
    breakthroughSpiritStoneCost: 1280,
    breakthroughMaterialCost: {
      pills: {
        breakthrough_pill: 1,
      },
      materials: {
        ancient_scroll: 2,
      },
    },
    baseHp: 835,
    baseAttack: 152,
    baseDefense: 108,
    baseCultivationRate: 33,
    unlockFeatures: COMMON_UNLOCK_FEATURES,
  },
];

const ADVANCED_REALM_SPECS: AdvancedRealmSpec[] = [
  {
    idPrefix: "golden_core",
    name: "金丹",
    majorRealm: "金丹期",
    requiredCultivationBase: 11000,
    spiritStoneCostBase: 1700,
    hpStart: 1000,
    hpEnd: 1900,
    attackStart: 185,
    attackEnd: 365,
    defenseStart: 138,
    defenseEnd: 300,
    cultivationRateStart: 39,
    cultivationRateEnd: 72,
  },
  {
    idPrefix: "nascent_soul",
    name: "元婴",
    majorRealm: "元婴期",
    requiredCultivationBase: 52000,
    spiritStoneCostBase: 6000,
    hpStart: 2050,
    hpEnd: 4200,
    attackStart: 400,
    attackEnd: 790,
    defenseStart: 335,
    defenseEnd: 690,
    cultivationRateStart: 82,
    cultivationRateEnd: 150,
  },
  {
    idPrefix: "spirit_transformation",
    name: "化神",
    majorRealm: "化神期",
    requiredCultivationBase: 140000,
    spiritStoneCostBase: 16000,
    hpStart: 4600,
    hpEnd: 8800,
    attackStart: 910,
    attackEnd: 1760,
    defenseStart: 820,
    defenseEnd: 1600,
    cultivationRateStart: 172,
    cultivationRateEnd: 315,
  },
  {
    idPrefix: "void_refinement",
    name: "炼虚",
    majorRealm: "炼虚期",
    requiredCultivationBase: 330000,
    spiritStoneCostBase: 36000,
    hpStart: 9500,
    hpEnd: 16500,
    attackStart: 1850,
    attackEnd: 3250,
    defenseStart: 1650,
    defenseEnd: 2900,
    cultivationRateStart: 340,
    cultivationRateEnd: 590,
  },
  {
    idPrefix: "body_integration",
    name: "合体",
    majorRealm: "合体期",
    requiredCultivationBase: 720000,
    spiritStoneCostBase: 76000,
    hpStart: 18000,
    hpEnd: 30500,
    attackStart: 3500,
    attackEnd: 5900,
    defenseStart: 3100,
    defenseEnd: 5100,
    cultivationRateStart: 640,
    cultivationRateEnd: 1080,
  },
  {
    idPrefix: "mahayana",
    name: "大乘",
    majorRealm: "大乘期",
    requiredCultivationBase: 1500000,
    spiritStoneCostBase: 150000,
    hpStart: 33000,
    hpEnd: 54000,
    attackStart: 6400,
    attackEnd: 10300,
    defenseStart: 5500,
    defenseEnd: 8800,
    cultivationRateStart: 1180,
    cultivationRateEnd: 1880,
  },
  {
    idPrefix: "tribulation",
    name: "渡劫",
    majorRealm: "渡劫期",
    requiredCultivationBase: 3000000,
    spiritStoneCostBase: 280000,
    hpStart: 60000,
    hpEnd: 92000,
    attackStart: 11200,
    attackEnd: 16800,
    defenseStart: 9400,
    defenseEnd: 14000,
    cultivationRateStart: 2080,
    cultivationRateEnd: 3200,
  },
];

const ADVANCED_STAGE_SPECS: AdvancedStageSpec[] = [
  {
    key: "early",
    name: "初期",
    requiredCultivationMultiplier: 1,
    spiritStoneCostMultiplier: 1,
  },
  {
    key: "middle",
    name: "中期",
    requiredCultivationMultiplier: 1.42,
    spiritStoneCostMultiplier: 1.36,
  },
  {
    key: "late",
    name: "后期",
    requiredCultivationMultiplier: 2,
    spiritStoneCostMultiplier: 1.82,
  },
];

export const REALM_CONFIGS: RealmConfig[] = [
  ...BASE_REALM_CONFIGS,
  ...createAdvancedRealmConfigs(15),
];

// 生成金丹及以上境界，保持每个大境界固定为初中后三阶段、每阶段二十重。
function createAdvancedRealmConfigs(startLevel: number): RealmConfig[] {
  const configs: RealmConfig[] = [];

  ADVANCED_REALM_SPECS.forEach((realmSpec, majorIndex) => {
    ADVANCED_STAGE_SPECS.forEach((stageSpec, stageIndex) => {
      for (let stageLevel = 1; stageLevel <= 20; stageLevel += 1) {
        configs.push(buildAdvancedRealmConfig(realmSpec, majorIndex, stageSpec, stageIndex, stageLevel, startLevel));
      }
    });
  });

  return configs;
}

// 构造单个金丹及以上小境界配置，所有数值随大境界、阶段和重数平滑递增。
function buildAdvancedRealmConfig(
  realmSpec: AdvancedRealmSpec,
  majorIndex: number,
  stageSpec: AdvancedStageSpec,
  stageIndex: number,
  stageLevel: number,
  startLevel: number,
): RealmConfig {
  const absoluteAdvancedIndex = majorIndex * 60 + stageIndex * 20 + (stageLevel - 1);
  const level = startLevel + absoluteAdvancedIndex;
  const maxAdvancedIndex = ADVANCED_REALM_SPECS.length * 60 - 1;
  const isFinalRealm = absoluteAdvancedIndex === maxAdvancedIndex;
  const majorProgress = (stageIndex * 20 + (stageLevel - 1)) / 59;
  const stepMultiplier = 1 + (stageLevel - 1) * 0.035;

  return {
    id: `${realmSpec.idPrefix}_${stageSpec.key}_${stageLevel}`,
    name: `${realmSpec.name}${stageSpec.name}${toChineseNumber(stageLevel)}重`,
    majorRealm: realmSpec.majorRealm,
    stageName: stageSpec.name,
    stageLevel,
    level,
    requiredCultivation: isFinalRealm
      ? null
      : Math.floor(realmSpec.requiredCultivationBase * stageSpec.requiredCultivationMultiplier * stepMultiplier),
    breakthroughSpiritStoneCost: isFinalRealm
      ? null
      : Math.floor(realmSpec.spiritStoneCostBase * stageSpec.spiritStoneCostMultiplier * (1 + (stageLevel - 1) * 0.032)),
    breakthroughMaterialCost: isFinalRealm
      ? undefined
      : getAdvancedBreakthroughMaterialCost(majorIndex, stageSpec.key, stageLevel),
    baseHp: Math.floor(interpolate(realmSpec.hpStart, realmSpec.hpEnd, majorProgress)),
    baseAttack: Math.floor(interpolate(realmSpec.attackStart, realmSpec.attackEnd, majorProgress)),
    baseDefense: Math.floor(interpolate(realmSpec.defenseStart, realmSpec.defenseEnd, majorProgress)),
    baseCultivationRate: roundToOne(interpolate(realmSpec.cultivationRateStart, realmSpec.cultivationRateEnd, majorProgress)),
    unlockFeatures: COMMON_UNLOCK_FEATURES,
  };
}

// 配置阶段突破和大境界突破材料，小重突破只消耗修为与灵石。
function getAdvancedBreakthroughMaterialCost(
  majorIndex: number,
  stageKey: AdvancedStageKey,
  stageLevel: number,
): BreakthroughMaterialCost | undefined {
  if (stageLevel !== 20) {
    return undefined;
  }

  if (stageKey === "early") {
    return {
      materials: {
        ancient_scroll: 1 + majorIndex,
      },
    };
  }

  if (stageKey === "middle") {
    return {
      materials: {
        ancient_scroll: 2 + majorIndex,
        cave_stone: 1 + Math.floor(majorIndex / 2),
      },
    };
  }

  return {
    pills: {
      breakthrough_pill: 2 + majorIndex,
    },
    materials: {
      ancient_scroll: 5 + majorIndex * 4,
      cave_stone: 3 + majorIndex * 3,
    },
  };
}

// 按进度在线性区间内取值，用于属性和修炼速度平滑成长。
function interpolate(start: number, end: number, progress: number): number {
  return start + (end - start) * progress;
}

// 保留一位小数，避免基础修炼速度出现过长小数。
function roundToOne(value: number): number {
  return Math.round(value * 10) / 10;
}

// 将 1 到 20 转成境界展示使用的中文数字。
function toChineseNumber(value: number): string {
  const names = [
    "一",
    "二",
    "三",
    "四",
    "五",
    "六",
    "七",
    "八",
    "九",
    "十",
    "十一",
    "十二",
    "十三",
    "十四",
    "十五",
    "十六",
    "十七",
    "十八",
    "十九",
    "二十",
  ];

  return names[value - 1] ?? `${value}`;
}
