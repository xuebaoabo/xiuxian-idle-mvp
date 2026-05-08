import { CAVE_CONFIG } from "../data/cave";
import { REALM_CONFIGS } from "../data/realms";
import { SPIRIT_STONE_PRODUCTION_CONFIG } from "../data/resources";
import { TECHNIQUE_CONFIGS } from "../data/techniques";
import { calculateTreasureBonuses } from "./treasureSystem";
import type {
  BreakthroughShortfalls,
  DerivedStats,
  GameState,
  InventoryItemId,
  PillConfig,
  PillId,
  RealmConfig,
  RealmId,
  TechniqueConfig,
} from "../../types/game";

// 查找当前境界配置；存档异常时回退到第一个境界。
export function getRealmConfig(realmId: RealmId): RealmConfig {
  return REALM_CONFIGS.find((realm) => realm.id === realmId) ?? REALM_CONFIGS[0];
}

// 查找下一境界，最高境界没有下一阶段。
export function getNextRealmConfig(realmId: RealmId): RealmConfig | null {
  const current = getRealmConfig(realmId);
  return REALM_CONFIGS.find((realm) => realm.level === current.level + 1) ?? null;
}

// 判断功法是否满足境界解锁条件。
export function isTechniqueUnlocked(state: GameState, config: TechniqueConfig): boolean {
  const realmUnlocked = getRealmConfig(state.player.realmId).level >= getRealmConfig(config.unlockRealm).level;

  if (config.source === "premium") {
    return realmUnlocked && isPremiumTechniqueStudied(state, config.id);
  }

  return realmUnlocked;
}

// 判断丹药是否满足境界解锁条件；突破丹允许在目标大境界突破前一阶炼制。
export function isPillUnlocked(state: GameState, config: PillConfig): boolean {
  const currentRealm = getRealmConfig(state.player.realmId);
  const unlockRealm = getRealmConfig(config.unlockRealm);

  if (currentRealm.level >= unlockRealm.level) {
    return true;
  }

  if (config.category !== "breakthrough") {
    return false;
  }

  const nextRealm = getNextRealmConfig(state.player.realmId);

  return nextRealm?.majorRealm === unlockRealm.majorRealm;
}

// 格式化功法解锁条件，避免 UI 直接读取境界表。
export function getTechniqueUnlockText(config: TechniqueConfig): string {
  if (config.source === "premium") {
    return "背包研习秘籍";
  }

  return `${getRealmConfig(config.unlockRealm).majorRealm}解锁`;
}

// 格式化丹药解锁条件，供丹房 UI 和系统提示复用。
export function getPillUnlockText(config: PillConfig): string {
  const unlockRealm = getRealmConfig(config.unlockRealm);

  return config.category === "breakthrough"
    ? `${unlockRealm.majorRealm}突破解锁`
    : `${unlockRealm.majorRealm}解锁`;
}

// 计算功法当前等级提供的数值效果。
export function getTechniqueEffectValue(config: TechniqueConfig, level: number): number {
  if (level <= 0) {
    return 0;
  }

  return config.effectBase + (level - 1) * config.effectGrowth;
}

// 计算功法升到下一级所需灵石。
export function getTechniqueUpgradeCost(config: TechniqueConfig, level: number): number {
  return Math.floor(config.costBase * Math.pow(config.costGrowth, level));
}

// 计算聚灵阵升到下一级所需灵石。
export function getGatheringArrayUpgradeCost(level: number): number {
  return Math.floor(CAVE_CONFIG.gatheringArray.costBase * Math.pow(CAVE_CONFIG.gatheringArray.costGrowth, level - 1));
}

// 计算聚灵阵对修为产出的当前加成。
export function getGatheringArrayCultivationBonusRate(level: number): number {
  return level * CAVE_CONFIG.gatheringArray.cultivationBonusPerLevel;
}

// 计算聚灵阵对灵石产出的当前加成。
export function getGatheringArraySpiritStoneBonusRate(level: number): number {
  return level * CAVE_CONFIG.gatheringArray.spiritStoneBonusPerLevel;
}

// 计算药圃当前每分钟灵草产出。
export function getHerbGardenSpiritGrassRatePerMinute(level: number): number {
  if (level <= 0) {
    return 0;
  }

  return CAVE_CONFIG.herbGarden.effectBase + (level - 1) * CAVE_CONFIG.herbGarden.effectGrowth;
}

// 计算丹房当前炼丹灵石减免比例。
export function getAlchemyRoomDiscountRate(level: number): number {
  if (level <= 0) {
    return 0;
  }

  return Math.min(0.3, CAVE_CONFIG.alchemyRoom.effectBase + (level - 1) * CAVE_CONFIG.alchemyRoom.effectGrowth);
}

// 计算功法升一级带来的直接增量。
export function getTechniqueUpgradeGain(config: TechniqueConfig, level: number): number {
  if (level >= config.maxLevel) {
    return 0;
  }

  return getTechniqueEffectValue(config, level + 1) - getTechniqueEffectValue(config, level);
}

// 汇总所有配置和存档，得出 UI 与系统都可复用的派生属性。
export function calculateDerivedStats(state: GameState): DerivedStats {
  const realm = getRealmConfig(state.player.realmId);
  const nextRealm = getNextRealmConfig(state.player.realmId);

  let hp = realm.baseHp;
  let attack = realm.baseAttack;
  let defense = realm.baseDefense;
  let cultivationRateFlat = realm.baseCultivationRate;
  let techniqueSpiritStoneBonusRate = 0;
  let techniqueSpiritGrassBonusRate = 0;
  let techniqueDungeonSpiritStoneRewardBonusRate = 0;
  const techniqueOfflineCultivationBonusRate = 0;

  for (const config of TECHNIQUE_CONFIGS) {
    const level = state.techniques[config.id] ?? 0;
    const value = getTechniqueEffectValue(config, level);

    if (config.effectType === "hp") {
      hp += value;
    }

    if (config.effectType === "attack") {
      attack += value;
    }

    if (config.effectType === "defense") {
      defense += value;
    }

    if (config.effectType === "cultivationRate") {
      cultivationRateFlat += value;
    }

    if (config.effectType === "spiritStoneRateBonus") {
      techniqueSpiritStoneBonusRate += value;
    }

    if (config.effectType === "spiritGrassRateBonus") {
      techniqueSpiritGrassBonusRate += value;
    }

    if (config.effectType === "spiritStoneAndGrassRateBonus") {
      techniqueSpiritStoneBonusRate += value;
      techniqueSpiritGrassBonusRate += value;
    }

    if (config.effectType === "dungeonSpiritStoneRewardBonus") {
      techniqueDungeonSpiritStoneRewardBonusRate += value;
    }

  }

  hp += state.pillBonuses.hpBonus;
  attack += state.pillBonuses.attackBonus;
  defense += state.pillBonuses.defenseBonus;
  const pillCultivationRateBonusRate = state.pillBonuses.cultivationRateBonus;
  const pillSpiritStoneBonusRate = state.pillBonuses.spiritStoneRateBonus;
  const pillOfflineCultivationBonusRate = 0;

  const treasureBonuses = calculateTreasureBonuses(state.treasures);
  hp += treasureBonuses.hpBonus;
  attack += treasureBonuses.attackBonus;

  const gatheringArrayBonusRate = getGatheringArrayCultivationBonusRate(
    state.cave.gatheringArrayLevel,
  );
  const gatheringArraySpiritStoneBonusRate = getGatheringArraySpiritStoneBonusRate(
    state.cave.gatheringArrayLevel,
  );
  const herbGardenSpiritGrassRatePerMinute = getHerbGardenSpiritGrassRatePerMinute(
    state.cave.herbGardenLevel,
  ) * (1 + techniqueSpiritGrassBonusRate);
  const herbGardenSpiritGrassRatePerSecond = herbGardenSpiritGrassRatePerMinute / 60;
  const alchemySpiritStoneDiscountRate = getAlchemyRoomDiscountRate(state.cave.alchemyRoomLevel);
  const cultivationRate =
    cultivationRateFlat *
    (1 +
      gatheringArrayBonusRate +
      treasureBonuses.cultivationRateBonusRate +
      pillCultivationRateBonusRate);
  const offlineCultivationRate = realm.baseCultivationRate * (1 + gatheringArrayBonusRate);
  const spiritStoneRatePerMinute =
    SPIRIT_STONE_PRODUCTION_CONFIG.basePerMinute *
    (1 + gatheringArraySpiritStoneBonusRate + techniqueSpiritStoneBonusRate + pillSpiritStoneBonusRate);
  const spiritStoneRatePerSecond = spiritStoneRatePerMinute / 60;
  const requiredCultivation = realm.requiredCultivation;
  const requiredSpiritStones = realm.breakthroughSpiritStoneCost;
  const breakthroughMaterialCost = realm.breakthroughMaterialCost;
  const breakthroughShortfalls = calculateBreakthroughShortfalls(state, breakthroughMaterialCost);
  const cultivationProgress =
    requiredCultivation === null ? 1 : Math.min(1, state.player.cultivation / requiredCultivation);
  const cultivationShortfall =
    requiredCultivation === null ? 0 : Math.max(0, requiredCultivation - state.player.cultivation);
  const spiritStoneShortfall =
    requiredSpiritStones === null ? 0 : Math.max(0, requiredSpiritStones - state.player.spiritStones);
  const hasBreakthroughCultivation = cultivationShortfall <= 0;
  const hasBreakthroughSpiritStones = spiritStoneShortfall <= 0;
  const hasBreakthroughMaterials =
    Object.values(breakthroughShortfalls.materials).every((amount) => !amount || amount <= 0) &&
    Object.values(breakthroughShortfalls.pills).every((amount) => !amount || amount <= 0);
  const power = Math.floor(
    realm.level * 100 + hp * 0.28 + attack * 9 + defense * 7 + cultivationRate * 12,
  );

  return {
    realm,
    nextRealm,
    hp: Math.floor(hp),
    attack: Math.floor(attack),
    defense: Math.floor(defense),
    cultivationRate,
    gatheringArrayBonusRate,
    gatheringArraySpiritStoneBonusRate,
    herbGardenSpiritGrassRatePerMinute,
    herbGardenSpiritGrassRatePerSecond,
    alchemySpiritStoneDiscountRate,
    techniqueSpiritStoneBonusRate,
    techniqueSpiritGrassBonusRate,
    techniqueDungeonSpiritStoneRewardBonusRate,
    techniqueOfflineCultivationBonusRate,
    pillCultivationRateBonusRate,
    pillSpiritStoneBonusRate,
    pillOfflineCultivationBonusRate,
    treasureHpBonus: treasureBonuses.hpBonus,
    treasureAttackBonus: treasureBonuses.attackBonus,
    treasureCultivationRateBonusRate: treasureBonuses.cultivationRateBonusRate,
    treasureDungeonSpiritStoneRewardBonusRate: treasureBonuses.dungeonSpiritStoneRewardBonusRate,
    offlineCultivationRate,
    spiritStoneRatePerMinute,
    spiritStoneRatePerSecond,
    power,
    requiredCultivation,
    requiredSpiritStones,
    breakthroughMaterialCost,
    breakthroughShortfalls,
    cultivationProgress,
    cultivationShortfall,
    spiritStoneShortfall,
    hasBreakthroughCultivation,
    hasBreakthroughSpiritStones,
    hasBreakthroughMaterials,
    canBreakthrough:
      requiredCultivation !== null &&
      requiredSpiritStones !== null &&
      nextRealm !== null &&
      hasBreakthroughCultivation &&
      hasBreakthroughSpiritStones &&
      hasBreakthroughMaterials,
  };
}

function isPremiumTechniqueStudied(state: GameState, techniqueId: TechniqueConfig["id"]): boolean {
  return Object.prototype.hasOwnProperty.call(state.techniques, techniqueId);
}

function calculateBreakthroughShortfalls(
  state: GameState,
  cost: RealmConfig["breakthroughMaterialCost"],
): BreakthroughShortfalls {
  const materials: BreakthroughShortfalls["materials"] = {};
  const pills: BreakthroughShortfalls["pills"] = {};

  if (cost?.materials) {
    for (const [itemId, required] of Object.entries(cost.materials) as Array<[InventoryItemId, number]>) {
      const owned = state.inventory.materials[itemId] ?? 0;
      const missing = Math.max(0, required - owned);

      if (missing > 0) {
        materials[itemId] = missing;
      }
    }
  }

  if (cost?.pills) {
    for (const [pillId, required] of Object.entries(cost.pills) as Array<[PillId, number]>) {
      const owned = state.inventory.pills[pillId] ?? 0;
      const missing = Math.max(0, required - owned);

      if (missing > 0) {
        pills[pillId] = missing;
      }
    }
  }

  return {
    materials,
    pills,
  };
}
