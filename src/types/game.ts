export type RealmId =
  | "yin_qi"
  | "lian_qi_1"
  | "lian_qi_2"
  | "lian_qi_3"
  | "lian_qi_4"
  | "lian_qi_5"
  | "lian_qi_6"
  | "lian_qi_7"
  | "lian_qi_8"
  | "lian_qi_9"
  | "lian_qi_complete"
  | "zhu_ji_early"
  | "zhu_ji_middle"
  | "zhu_ji_late"
  | "zhu_ji_complete";

export type TechniqueId = "still_mind" | "yuan_body" | "edge_record" | "guard_scroll";

export type TechniqueEffectType = "cultivationRate" | "hp" | "attack" | "defense";

export type InventoryItemId = "spirit_grass" | "beast_bone" | "ancient_scroll" | "cave_stone";

export type DungeonId = "qingyun_outskirts" | "mist_forest" | "ancient_cave";

export type MonsterId = "mountain_spirit" | "forest_beast" | "cave_remnant";

export type DungeonDifficulty = "低" | "中" | "高";

export type BattleStatus = "running" | "victory" | "defeat";

export type DungeonBattleResult = "victory" | "defeat";

export interface RealmConfig {
  id: RealmId;
  name: string;
  level: number;
  requiredCultivation: number | null;
  requiredSpiritStones: number | null;
  baseHp: number;
  baseAttack: number;
  baseDefense: number;
  baseCultivationRate: number;
}

export interface TechniqueConfig {
  id: TechniqueId;
  name: string;
  description: string;
  maxLevel: number;
  costBase: number;
  costGrowth: number;
  effectType: TechniqueEffectType;
  effectBase: number;
  effectGrowth: number;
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
}

export interface InventoryItemConfig {
  id: InventoryItemId;
  name: string;
  description: string;
}

export interface RewardAmountRange {
  min: number;
  max: number;
}

export interface RewardDropTable {
  spiritStones?: RewardAmountRange;
  cultivation?: RewardAmountRange;
  items?: Partial<Record<InventoryItemId, RewardAmountRange>>;
}

export interface RewardBundle {
  spiritStones: number;
  cultivation: number;
  items: Partial<Record<InventoryItemId, number>>;
}

export interface DungeonConfig {
  id: DungeonId;
  name: string;
  description: string;
  recommendedPower: number;
  difficulty: DungeonDifficulty;
  monsterIds: MonsterId[];
  baseDrops: RewardDropTable;
  unlockCondition: {
    type: "power";
    requiredPower: number;
  };
}

export interface MonsterConfig {
  id: MonsterId;
  name: string;
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  dungeonId: DungeonId;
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
}

export type InventoryState = Record<InventoryItemId, number>;

export interface DungeonProgressState {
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
  dungeon: DungeonProgressState;
  createdAt: number;
  lastSavedAt: number;
  lastActiveAt: number;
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
  spiritStoneRatePerMinute: number;
  spiritStoneRatePerSecond: number;
  power: number;
  requiredCultivation: number | null;
  requiredSpiritStones: number | null;
  cultivationProgress: number;
  cultivationShortfall: number;
  spiritStoneShortfall: number;
  hasBreakthroughCultivation: boolean;
  hasBreakthroughSpiritStones: boolean;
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

export type EventLogType = "gain" | "upgrade" | "breakthrough" | "offline" | "battle" | "system";

export interface EventLogEntry {
  id: string;
  createdAt: number;
  type: EventLogType;
  text: string;
}
