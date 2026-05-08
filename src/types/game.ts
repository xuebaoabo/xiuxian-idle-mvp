export type RealmId = string;

export type TechniqueId = string;

export type TechniqueCategory = "cultivation" | "hp" | "attack" | "defense" | "resource";

export type TechniqueSource = "normal" | "premium";

export type TechniqueEffectType =
  | "cultivationRate"
  | "hp"
  | "attack"
  | "defense"
  | "spiritStoneRateBonus"
  | "spiritGrassRateBonus"
  | "spiritStoneAndGrassRateBonus"
  | "dungeonSpiritStoneRewardBonus"
  | "offlineCultivationBonus";

export type InventoryItemId = "spirit_grass" | "beast_bone" | "ancient_scroll" | "cave_stone";

export type PillId =
  | "qi_gathering_pill"
  | "yuan_nourishing_pill"
  | "body_tempering_pill"
  | "spirit_condensing_pill"
  | "spirit_gathering_pill"
  | "returning_breath_pill"
  | "breakthrough_pill"
  | "wealth_gathering_pill"
  | "heavenly_origin_pill"
  | "dragon_blood_pill"
  | "army_breaking_pill"
  | "mystic_armor_pill"
  | "dao_comprehension_pill";

export type PillCategory = "cultivation" | "attribute" | "resource" | "breakthrough" | "high_level";

export type PillEffectType =
  | "cultivation"
  | "hp"
  | "attack"
  | "defense"
  | "cultivationRateBonus"
  | "spiritStoneRateBonus"
  | "offlineCultivationBonus"
  | "breakthrough";

export type PillSource = "craft" | "premium";

export type CaveBuildingId = "herb_garden" | "alchemy_room";

export type CaveBuildingEffectType = "spiritGrassRate" | "alchemySpiritStoneDiscount";

export type TreasureId = "bamboo_sword" | "jade_pendant" | "yuan_cauldron" | "exploring_bell";

export type TreasureType = "攻伐" | "护身" | "聚灵" | "探秘";

export type TreasureSlot = "attack" | "defense" | "cultivation" | "exploration";

export type TreasureEffectType =
  | "attack_bonus"
  | "hp_bonus"
  | "cultivation_rate_bonus"
  | "dungeon_spirit_stone_reward_bonus";

export type DungeonChapterId =
  | "qingyun_outskirts"
  | "mist_forest"
  | "ancient_cave"
  | "bamboo_gorge"
  | "guixu_platform"
  | "void_rift"
  | "heavenly_abyss"
  | "starfall_wasteland"
  | "nine_heavens_tribulation";

export type DungeonId =
  | "qingyun_outskirts_1_1"
  | "qingyun_outskirts_1_2"
  | "qingyun_outskirts_1_3"
  | "mist_forest_2_1"
  | "mist_forest_2_2"
  | "mist_forest_2_3"
  | "ancient_cave_3_1"
  | "ancient_cave_3_2"
  | "ancient_cave_3_3"
  | "bamboo_gorge_4_1"
  | "bamboo_gorge_4_2"
  | "bamboo_gorge_4_3"
  | "guixu_platform_5_1"
  | "guixu_platform_5_2"
  | "guixu_platform_5_3"
  | "void_rift_6_1"
  | "void_rift_6_2"
  | "void_rift_6_3"
  | "heavenly_abyss_7_1"
  | "heavenly_abyss_7_2"
  | "heavenly_abyss_7_3"
  | "starfall_wasteland_8_1"
  | "starfall_wasteland_8_2"
  | "starfall_wasteland_8_3"
  | "nine_heavens_tribulation_9_1"
  | "nine_heavens_tribulation_9_2"
  | "nine_heavens_tribulation_9_3";

export type MonsterId =
  | "mountain_spirit"
  | "green_vine_spirit"
  | "forest_beast"
  | "mist_wolf"
  | "cave_remnant"
  | "ancient_obsession"
  | "bamboo_shadow"
  | "guixu_stone_puppet"
  | "void_rift_wanderer"
  | "void_rift_guardian"
  | "heavenly_abyss_beast"
  | "heavenly_abyss_remnant"
  | "starfall_colossus"
  | "meteor_spirit"
  | "tribulation_shadow"
  | "nine_heavens_guardian";

export type DungeonDifficulty = "低" | "中" | "高" | "极高";

export type BattleStatus = "running" | "victory" | "defeat";

export type DungeonBattleResult = "victory" | "defeat";

export type StageResult = "win" | "lose";

export type DungeonRewardType = "firstClear" | "repeat";

export interface BreakthroughMaterialCost {
  materials?: Partial<Record<InventoryItemId, number>>;
  pills?: Partial<Record<PillId, number>>;
}

export interface RealmConfig {
  id: RealmId;
  name: string;
  majorRealm: string;
  stageName: string;
  stageLevel: number;
  level: number;
  requiredCultivation: number | null;
  breakthroughSpiritStoneCost: number | null;
  breakthroughMaterialCost?: BreakthroughMaterialCost;
  baseHp: number;
  baseAttack: number;
  baseDefense: number;
  baseCultivationRate: number;
  unlockFeatures: string[];
}

export interface TechniqueConfig {
  id: TechniqueId;
  name: string;
  description: string;
  category: TechniqueCategory;
  maxLevel: number;
  costBase: number;
  costGrowth: number;
  effectType: TechniqueEffectType;
  effectBase: number;
  effectGrowth: number;
  unlockRealm: RealmId;
  unlockStage?: string;
  source: TechniqueSource;
}

export interface CaveConfig {
  gatheringArray: {
    name: string;
    maxLevel: number;
    costBase: number;
    costGrowth: number;
    cultivationBonusPerLevel: number;
    spiritStoneBonusPerLevel: number;
  };
  herbGarden: CaveBuildingConfig;
  alchemyRoom: CaveBuildingConfig;
}

export interface CaveBuildingConfig {
  id: CaveBuildingId;
  name: string;
  description: string;
  maxLevel: number;
  baseCostSpiritStones: number;
  baseCostCaveStone: number;
  costGrowth: number;
  effectType: CaveBuildingEffectType;
  effectBase: number;
  effectGrowth: number;
}

export interface InventoryItemConfig {
  id: InventoryItemId;
  name: string;
  description: string;
  sources: string;
  usage: string;
}

export interface PillConfig {
  id: PillId;
  name: string;
  description: string;
  category: PillCategory;
  effectType: PillEffectType;
  effectValue: number;
  materialCost: Partial<Record<InventoryItemId, number>>;
  spiritStoneCost: number;
  unlockRealm: RealmId;
  usageLimit?: number;
  source: PillSource;
}

export type ShopItemId = string;

export type ShopArea = "market" | "premium";

export type ShopCurrency = "spirit_stones" | "immortal_jade";

export type ShopCategory = "technique" | "spirit_stone" | "pill" | "material";

export type ShopPurchaseType = "permanent_unlock" | "consumable_pack";

export type PackId = string;

export type PackCategory = "spirit_stone" | "material";

export interface PackReward {
  spiritStones?: number;
  materials?: Partial<Record<InventoryItemId, number>>;
}

export interface PackConfig {
  id: PackId;
  name: string;
  description: string;
  category: PackCategory;
  reward: PackReward;
}

export type ShopReward =
  | {
      type: "technique";
      techniqueId: TechniqueId;
    }
  | {
      type: "spirit_stones";
      amount: number;
    }
  | {
      type: "pill";
      pillId: PillId;
      amount: number;
    }
  | {
      type: "material";
      itemId: InventoryItemId;
      amount: number;
    }
  | {
      type: "pack";
      packId: PackId;
      amount: number;
    };

export interface ShopItemConfig {
  id: ShopItemId;
  name: string;
  description: string;
  area: ShopArea;
  category: ShopCategory;
  currency: ShopCurrency;
  price: number;
  purchaseType: ShopPurchaseType;
  dailyLimit?: number | null;
  totalLimit?: number;
  reward: ShopReward;
  unlockRealm?: RealmId;
}

export interface TestRechargeTier {
  id: string;
  name: string;
  yuan: number;
  jade: number;
}

export interface TreasureCost {
  spiritStones: number;
  ancientScroll: number;
  caveStone: number;
}

export interface TreasureConfig {
  id: TreasureId;
  name: string;
  type: TreasureType;
  slot: TreasureSlot;
  description: string;
  effectType: TreasureEffectType;
  baseEffectValue: number;
  effectGrowth: number;
  maxLevel: number;
  unlockCost: TreasureCost;
  upgradeCostBase: TreasureCost;
  upgradeCostGrowth: number;
}

export interface RewardAmountRange {
  min: number;
  max: number;
}

export interface RewardDropTable {
  spiritStones?: RewardAmountRange;
  cultivation?: RewardAmountRange;
  items?: Partial<Record<InventoryItemId, RewardAmountRange>>;
  pills?: Partial<Record<PillId, RewardAmountRange>>;
}

export interface RewardBundle {
  spiritStones: number;
  cultivation: number;
  items: Partial<Record<InventoryItemId, number>>;
  pills: Partial<Record<PillId, number>>;
}

export interface DungeonConfig {
  id: DungeonId;
  dungeonId: DungeonChapterId;
  chapterName: string;
  stageId: DungeonId;
  stageName: string;
  name: string;
  description: string;
  recommendedPower: number;
  recommendedRealm: string;
  requiredRealm: RealmId;
  previousStageId?: DungeonId;
  difficulty: DungeonDifficulty;
  monsterIds: MonsterId[];
  firstClearReward: RewardDropTable;
  repeatReward: RewardDropTable;
  dropMaterials: InventoryItemId[];
}

export interface MonsterConfig {
  id: MonsterId;
  name: string;
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  drops: RewardDropTable;
}

export interface PlayerState {
  name: string;
  realmId: RealmId;
  cultivation: number;
  spiritStones: number;
}

export interface CaveState {
  gatheringArrayLevel: number;
  herbGardenLevel: number;
  alchemyRoomLevel: number;
}

export type MaterialInventoryState = Record<InventoryItemId, number>;

export type PillInventoryState = Record<PillId, number>;

export type TechniqueBookInventoryState = Record<TechniqueId, number>;

export type PackInventoryState = Record<PackId, number>;

export interface InventoryState {
  materials: MaterialInventoryState;
  pills: PillInventoryState;
  techniqueBooks: TechniqueBookInventoryState;
  packs: PackInventoryState;
}

export interface PillBonusesState {
  hpBonus: number;
  attackBonus: number;
  defenseBonus: number;
  cultivationRateBonus: number;
  spiritStoneRateBonus: number;
  offlineCultivationBonus: number;
}

export type PillUsageCountsState = Record<PillId, number>;

export interface ShopDailyPurchaseState {
  date: string;
  count: number;
}

export interface ShopPurchaseRecord {
  id: string;
  itemId: string;
  itemName: string;
  costAmount: number;
  costCurrency: ShopCurrency;
  costJade: number;
  purchasedAt: number;
}

export interface ShopState {
  immortalJade: number;
  purchases: Record<string, number>;
  dailyPurchases: Record<string, ShopDailyPurchaseState>;
  records: ShopPurchaseRecord[];
}

export interface TreasureOwnedState {
  unlocked: boolean;
  level: number;
}

export interface TreasureState {
  owned: Record<TreasureId, TreasureOwnedState>;
  equipped: Record<TreasureSlot, TreasureId | null>;
}

export interface TreasureBonuses {
  hpBonus: number;
  attackBonus: number;
  cultivationRateBonusRate: number;
  dungeonSpiritStoneRewardBonusRate: number;
}

export interface StageRecentResult {
  result: StageResult;
  clearedAt: number;
}

export interface DungeonStageProgressState {
  clearedStages: DungeonId[];
  recentResults: Partial<Record<DungeonId, StageRecentResult>>;
}

export interface DungeonProgressState extends DungeonStageProgressState {
  lastDungeonId: DungeonId | null;
  lastChallengeAt: number | null;
  lastResult: DungeonBattleResult | null;
  totalWins: number;
  totalLosses: number;
}

export interface GameState {
  version: number;
  player: PlayerState;
  techniques: Record<TechniqueId, number>;
  cave: CaveState;
  inventory: InventoryState;
  pillBonuses: PillBonusesState;
  pillUsageCounts: PillUsageCountsState;
  shop: ShopState;
  treasures: TreasureState;
  dungeon: DungeonProgressState;
  dungeonProgress: DungeonStageProgressState;
  events: EventLogEntry[];
  createdAt: number;
  lastSavedAt: number;
  lastActiveAt: number;
}

export interface BreakthroughShortfalls {
  materials: Partial<Record<InventoryItemId, number>>;
  pills: Partial<Record<PillId, number>>;
}

export interface DerivedStats {
  realm: RealmConfig;
  nextRealm: RealmConfig | null;
  hp: number;
  attack: number;
  defense: number;
  cultivationRate: number;
  gatheringArrayBonusRate: number;
  gatheringArraySpiritStoneBonusRate: number;
  herbGardenSpiritGrassRatePerMinute: number;
  herbGardenSpiritGrassRatePerSecond: number;
  alchemySpiritStoneDiscountRate: number;
  techniqueSpiritStoneBonusRate: number;
  techniqueSpiritGrassBonusRate: number;
  techniqueDungeonSpiritStoneRewardBonusRate: number;
  techniqueOfflineCultivationBonusRate: number;
  pillCultivationRateBonusRate: number;
  pillSpiritStoneBonusRate: number;
  pillOfflineCultivationBonusRate: number;
  treasureHpBonus: number;
  treasureAttackBonus: number;
  treasureCultivationRateBonusRate: number;
  treasureDungeonSpiritStoneRewardBonusRate: number;
  offlineCultivationRate: number;
  spiritStoneRatePerMinute: number;
  spiritStoneRatePerSecond: number;
  power: number;
  requiredCultivation: number | null;
  requiredSpiritStones: number | null;
  breakthroughMaterialCost?: BreakthroughMaterialCost;
  breakthroughShortfalls: BreakthroughShortfalls;
  cultivationProgress: number;
  cultivationShortfall: number;
  spiritStoneShortfall: number;
  hasBreakthroughCultivation: boolean;
  hasBreakthroughSpiritStones: boolean;
  hasBreakthroughMaterials: boolean;
  canBreakthrough: boolean;
}

export interface ActionResult {
  state: GameState;
  message: string;
  ok: boolean;
}

export interface BattleRuntimeState {
  id: string;
  dungeonId: DungeonId;
  dungeonName: string;
  rewardType: DungeonRewardType;
  monsterId: MonsterId;
  monsterName: string;
  playerName: string;
  playerMaxHp: number;
  playerHp: number;
  playerAttack: number;
  playerDefense: number;
  monsterMaxHp: number;
  monsterHp: number;
  monsterAttack: number;
  monsterDefense: number;
  round: number;
  status: BattleStatus;
  logs: string[];
  reward: RewardBundle | null;
  createdAt: number;
}

export interface PhaserCultivationSnapshot {
  realmName: string;
  cultivationRate: number;
  spiritStoneRatePerMinute: number;
  power: number;
  canBreakthrough: boolean;
}

export interface TimeGains {
  cultivation: number;
  spiritStones: number;
  spiritGrass: number;
}

export interface OfflineReward extends TimeGains {
  offlineSeconds: number;
  countedSeconds: number;
  capped: boolean;
}

export interface LoadedGameState {
  state: GameState;
  offlineReward: OfflineReward | null;
}

export type EventLogType =
  | "gain"
  | "upgrade"
  | "breakthrough"
  | "offline"
  | "battle"
  | "alchemy"
  | "shop"
  | "treasure"
  | "system";

export interface EventLogEntry {
  id: string;
  createdAt: number;
  type: EventLogType;
  text: string;
}
