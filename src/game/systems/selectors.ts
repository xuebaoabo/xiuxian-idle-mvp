import { CAVE_CONFIG } from "../data/cave";
import { REALM_CONFIGS } from "../data/realms";
import { SPIRIT_STONE_PRODUCTION_CONFIG } from "../data/resources";
import { TECHNIQUE_CONFIGS } from "../data/techniques";
import type {
  DerivedStats,
  GameState,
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
  }

  const gatheringArrayBonusRate = getGatheringArrayCultivationBonusRate(
    state.cave.gatheringArrayLevel,
  );
  const gatheringArraySpiritStoneBonusRate = getGatheringArraySpiritStoneBonusRate(
    state.cave.gatheringArrayLevel,
  );
  const cultivationRate = cultivationRateFlat * (1 + gatheringArrayBonusRate);
  const spiritStoneRatePerMinute =
    SPIRIT_STONE_PRODUCTION_CONFIG.basePerMinute * (1 + gatheringArraySpiritStoneBonusRate);
  const spiritStoneRatePerSecond = spiritStoneRatePerMinute / 60;
  const requiredCultivation = realm.requiredCultivation;
  const requiredSpiritStones = realm.requiredSpiritStones;
  const cultivationProgress =
    requiredCultivation === null ? 1 : Math.min(1, state.player.cultivation / requiredCultivation);
  const cultivationShortfall =
    requiredCultivation === null ? 0 : Math.max(0, requiredCultivation - state.player.cultivation);
  const spiritStoneShortfall =
    requiredSpiritStones === null ? 0 : Math.max(0, requiredSpiritStones - state.player.spiritStones);
  const hasBreakthroughCultivation = cultivationShortfall <= 0;
  const hasBreakthroughSpiritStones = spiritStoneShortfall <= 0;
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
    spiritStoneRatePerMinute,
    spiritStoneRatePerSecond,
    power,
    requiredCultivation,
    requiredSpiritStones,
    cultivationProgress,
    cultivationShortfall,
    spiritStoneShortfall,
    hasBreakthroughCultivation,
    hasBreakthroughSpiritStones,
    canBreakthrough:
      requiredCultivation !== null &&
      requiredSpiritStones !== null &&
      nextRealm !== null &&
      hasBreakthroughCultivation &&
      hasBreakthroughSpiritStones,
  };
}
