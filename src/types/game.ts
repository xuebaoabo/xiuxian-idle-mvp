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

export interface PlayerState {
  name: string;
  realmId: RealmId;
  cultivation: number;
  spiritStones: number;
}

export interface CaveState {
  gatheringArrayLevel: number;
}

export interface GameState {
  version: number;
  player: PlayerState;
  techniques: Record<TechniqueId, number>;
  cave: CaveState;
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

export type EventLogType = "gain" | "upgrade" | "breakthrough" | "offline" | "system";

export interface EventLogEntry {
  id: string;
  createdAt: number;
  type: EventLogType;
  text: string;
}
