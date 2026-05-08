import { DUNGEON_CONFIGS } from "../data/dungeons";
import { PILL_CONFIGS } from "../data/pills";
import { REALM_CONFIGS } from "../data/realms";
import { SHOP_ITEM_CONFIGS } from "../data/shop";
import { TECHNIQUE_CONFIGS } from "../data/techniques";
import type {
  DungeonBattleResult,
  DungeonId,
  DungeonProgressState,
  DungeonStageProgressState,
  EventLogEntry,
  EventLogType,
  GameState,
  LoadedGameState,
  PillBonusesState,
  PillId,
  PillUsageCountsState,
  RealmId,
  ShopState,
  StageResult,
  TechniqueId,
} from "../../types/game";
import { createInitialGameState, SAVE_VERSION } from "./initialState";
import { settleOfflineProgress } from "./offlineSystem";
import { normalizeInventory } from "./rewardSystem";
import { normalizeShopState } from "./shopSystem";
import { normalizeTreasures } from "./treasureSystem";

const SAVE_KEY = "yunshui-xiuxian-save-v1";
const VALID_EVENT_TYPES: EventLogType[] = [
  "gain",
  "upgrade",
  "breakthrough",
  "offline",
  "battle",
  "alchemy",
  "shop",
  "treasure",
  "system",
];
const LEGACY_REALM_MAP: Record<string, RealmId> = {
  引气: "qi_refining_1",
  炼气一层: "qi_refining_1",
  炼气二层: "qi_refining_2",
  炼气三层: "qi_refining_3",
  炼气四层: "qi_refining_4",
  炼气五层: "qi_refining_5",
  炼气六层: "qi_refining_6",
  炼气七层: "qi_refining_7",
  炼气八层: "qi_refining_8",
  炼气九层: "qi_refining_9",
  炼气圆满: "qi_refining_perfect",
  筑基初期: "foundation_early",
  筑基中期: "foundation_middle",
  筑基后期: "foundation_late",
  筑基圆满: "foundation_perfect",
  金丹初期: "golden_core_early_1",
  金丹中期: "golden_core_middle_1",
  金丹后期: "golden_core_late_1",
  金丹圆满: "golden_core_late_20",
  元婴初期: "nascent_soul_early_1",
  元婴中期: "nascent_soul_middle_1",
  元婴后期: "nascent_soul_late_1",
  元婴圆满: "nascent_soul_late_20",
  化神初期: "spirit_transformation_early_1",
  化神中期: "spirit_transformation_middle_1",
  化神后期: "spirit_transformation_late_1",
  化神圆满: "spirit_transformation_late_20",
  凝元: "qi_refining_1",
  筑台: "qi_refining_5",
  玄照: "qi_refining_perfect",
  金华: "foundation_early",
  yin_qi: "qi_refining_1",
  lian_qi_1: "qi_refining_1",
  lian_qi_2: "qi_refining_2",
  lian_qi_3: "qi_refining_3",
  lian_qi_4: "qi_refining_4",
  lian_qi_5: "qi_refining_5",
  lian_qi_6: "qi_refining_6",
  lian_qi_7: "qi_refining_7",
  lian_qi_8: "qi_refining_8",
  lian_qi_9: "qi_refining_9",
  lian_qi_complete: "qi_refining_perfect",
  zhu_ji_early: "foundation_early",
  zhu_ji_middle: "foundation_middle",
  zhu_ji_late: "foundation_late",
  zhu_ji_complete: "foundation_perfect",
  golden_core_early: "golden_core_early_1",
  golden_core_middle: "golden_core_middle_1",
  golden_core_late: "golden_core_late_1",
  golden_core_perfect: "golden_core_late_20",
  nascent_soul_early: "nascent_soul_early_1",
  nascent_soul_middle: "nascent_soul_middle_1",
  nascent_soul_late: "nascent_soul_late_1",
  nascent_soul_perfect: "nascent_soul_late_20",
  spirit_transformation_early: "spirit_transformation_early_1",
  spirit_transformation_middle: "spirit_transformation_middle_1",
  spirit_transformation_late: "spirit_transformation_late_1",
  spirit_transformation_perfect: "spirit_transformation_late_20",
  ning_yuan: "qi_refining_1",
  zhu_tai: "qi_refining_5",
  xuan_zhao: "qi_refining_perfect",
  jin_hua: "foundation_early",
};
const LEGACY_DUNGEON_MAP: Record<string, DungeonId> = {
  qingyun_outskirts: "qingyun_outskirts_1_1",
  mist_forest: "mist_forest_2_1",
  ancient_cave: "ancient_cave_3_1",
};

// 读取 localStorage 存档，异常或版本不匹配时回到初始状态。
export function loadGameState(now = Date.now()): GameState {
  if (typeof window === "undefined") {
    return createInitialGameState();
  }

  const rawSave = window.localStorage.getItem(SAVE_KEY);

  if (!rawSave) {
    return createInitialGameState();
  }

  try {
    const parsed = JSON.parse(rawSave) as Partial<GameState>;
    return normalizeGameState(parsed, now);
  } catch {
    return createInitialGameState();
  }
}

// 读取存档并结算离线收益，供应用启动时调用。
export function loadGameStateWithOfflineProgress(now = Date.now()): LoadedGameState {
  const state = loadGameState(now);
  return settleOfflineProgress(state, now);
}

// 写入 localStorage，保存内容保持为纯 JSON 数据。
export function saveGameState(state: GameState, now = Date.now()): void {
  if (typeof window === "undefined") {
    return;
  }

  const savedState: GameState = {
    ...state,
    version: SAVE_VERSION,
    lastSavedAt: now,
    lastActiveAt: now,
  };

  window.localStorage.setItem(SAVE_KEY, JSON.stringify(savedState));
}

// 清除本地存档，方便开发阶段验证初始流程。
export function clearGameState(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(SAVE_KEY);
}

// 补齐旧存档或异常存档缺失的字段。
function normalizeGameState(parsed: Partial<GameState>, now: number): GameState {
  const fallback = createInitialGameState();

  if (!parsed.player) {
    return fallback;
  }

  const shop = normalizeShopState(parsed.shop);
  const rawSaveVersion = typeof parsed.version === "number" ? parsed.version : 0;
  const savedTechniqueSource = parsed.techniques && typeof parsed.techniques === "object" ? parsed.techniques : {};
  const techniques = { ...fallback.techniques };

  for (const config of TECHNIQUE_CONFIGS) {
    const saved = savedTechniqueSource?.[config.id as TechniqueId] as unknown;
    const level =
      typeof saved === "number"
        ? saved
        : typeof (saved as { level?: unknown } | undefined)?.level === "number"
          ? ((saved as { level: number }).level)
          : 0;

    if (config.source === "premium") {
      const purchasedInPhase48 = rawSaveVersion <= 10 && isShopTechniquePurchased(shop, config.id);
      const savedAsStudied = rawSaveVersion >= 11 && Object.prototype.hasOwnProperty.call(savedTechniqueSource, config.id);
      const shouldKeepPremiumTechnique = level > 0 || purchasedInPhase48 || savedAsStudied;

      if (shouldKeepPremiumTechnique) {
        techniques[config.id] = Math.min(config.maxLevel, Math.max(0, Math.floor(level)));
      }

      continue;
    }

    techniques[config.id] = Math.min(config.maxLevel, Math.max(0, Math.floor(level)));
  }

  const stageProgress = normalizeStageProgress(parsed, fallback.dungeonProgress);
  const dungeon = normalizeDungeonProgress(parsed.dungeon, fallback.dungeon, stageProgress);

  return {
    version: SAVE_VERSION,
    player: {
      name: typeof parsed.player.name === "string" ? parsed.player.name : fallback.player.name,
      realmId: normalizeRealmId(parsed.player.realmId),
      cultivation:
        typeof parsed.player.cultivation === "number" ? Math.max(0, parsed.player.cultivation) : 0,
      spiritStones:
        typeof parsed.player.spiritStones === "number"
          ? Math.max(0, parsed.player.spiritStones)
          : fallback.player.spiritStones,
    },
    techniques,
    cave: {
      gatheringArrayLevel:
        typeof parsed.cave?.gatheringArrayLevel === "number"
          ? Math.max(1, Math.floor(parsed.cave.gatheringArrayLevel))
          : fallback.cave.gatheringArrayLevel,
      herbGardenLevel:
        typeof parsed.cave?.herbGardenLevel === "number"
          ? Math.max(1, Math.floor(parsed.cave.herbGardenLevel))
          : fallback.cave.herbGardenLevel,
      alchemyRoomLevel:
        typeof parsed.cave?.alchemyRoomLevel === "number"
          ? Math.max(1, Math.floor(parsed.cave.alchemyRoomLevel))
          : fallback.cave.alchemyRoomLevel,
    },
    inventory: normalizeInventory(parsed.inventory),
    pillBonuses: normalizePillBonuses(parsed.pillBonuses, fallback.pillBonuses),
    pillUsageCounts: normalizePillUsageCounts(parsed.pillUsageCounts, fallback.pillUsageCounts),
    shop,
    treasures: normalizeTreasures(parsed.treasures),
    dungeon,
    dungeonProgress: stageProgress,
    events: normalizeEvents(parsed.events, fallback.events),
    createdAt: typeof parsed.createdAt === "number" ? parsed.createdAt : fallback.createdAt,
    lastSavedAt: typeof parsed.lastSavedAt === "number" ? parsed.lastSavedAt : now,
    lastActiveAt: typeof parsed.lastActiveAt === "number" ? parsed.lastActiveAt : now,
  };
}

// 将旧版境界 id 映射到传统修仙境界表，避免老存档读档失败。
function normalizeRealmId(realmId: unknown): RealmId {
  if (typeof realmId !== "string") {
    return "qi_refining_1";
  }

  const mappedRealmId = LEGACY_REALM_MAP[realmId] ?? realmId;
  const exists = REALM_CONFIGS.some((realm) => realm.id === mappedRealmId);

  return exists ? (mappedRealmId as RealmId) : "qi_refining_1";
}

// 补齐秘境进度字段，刷新或读取旧存档时不恢复战斗中状态。
function normalizeDungeonProgress(
  dungeon: Partial<DungeonProgressState> | undefined,
  fallback: DungeonProgressState,
  stageProgress: DungeonStageProgressState,
): DungeonProgressState {
  const lastDungeonId = normalizeDungeonId(dungeon?.lastDungeonId);
  const lastResult = normalizeDungeonResult(dungeon?.lastResult);
  const clearedStages =
    lastDungeonId && lastResult === "victory" && !stageProgress.clearedStages.includes(lastDungeonId)
      ? [...stageProgress.clearedStages, lastDungeonId]
      : stageProgress.clearedStages;

  return {
    clearedStages,
    recentResults: {
      ...stageProgress.recentResults,
      ...(lastDungeonId && lastResult
        ? {
            [lastDungeonId]: {
              result: lastResult === "victory" ? "win" : "lose",
              clearedAt:
                typeof dungeon?.lastChallengeAt === "number" ? Math.max(0, dungeon.lastChallengeAt) : Date.now(),
            },
          }
        : {}),
    },
    lastDungeonId,
    lastChallengeAt:
      typeof dungeon?.lastChallengeAt === "number" ? Math.max(0, dungeon.lastChallengeAt) : null,
    lastResult,
    totalWins:
      typeof dungeon?.totalWins === "number"
        ? Math.max(0, Math.floor(dungeon.totalWins))
        : fallback.totalWins,
    totalLosses:
      typeof dungeon?.totalLosses === "number"
        ? Math.max(0, Math.floor(dungeon.totalLosses))
        : fallback.totalLosses,
  };
}

// 兼容 v6 旧 dungeon 字段、v7 dungeonProgress 字段，以及可能的 stageProgress 字段。
function normalizeStageProgress(
  parsed: Partial<GameState> & { stageProgress?: unknown },
  fallback: DungeonStageProgressState,
): DungeonStageProgressState {
  const source = getStageProgressSource(parsed);
  const clearedStages = new Set<DungeonId>();
  const recentResults: DungeonStageProgressState["recentResults"] = {};

  if (Array.isArray(source?.clearedStages)) {
    for (const stageId of source.clearedStages) {
      const normalized = normalizeDungeonId(stageId);

      if (normalized) {
        clearedStages.add(normalized);
      }
    }
  }

  if (source?.recentResults && typeof source.recentResults === "object") {
    for (const [stageId, value] of Object.entries(source.recentResults)) {
      const normalizedStageId = normalizeDungeonId(stageId);
      const normalizedResult = normalizeStageResult((value as { result?: unknown })?.result);
      const clearedAt = (value as { clearedAt?: unknown })?.clearedAt;

      if (!normalizedStageId || !normalizedResult) {
        continue;
      }

      recentResults[normalizedStageId] = {
        result: normalizedResult,
        clearedAt: typeof clearedAt === "number" ? Math.max(0, clearedAt) : Date.now(),
      };

      if (normalizedResult === "win") {
        clearedStages.add(normalizedStageId);
      }
    }
  }

  const lastDungeonId = normalizeDungeonId(parsed.dungeon?.lastDungeonId);
  const lastResult = normalizeDungeonResult(parsed.dungeon?.lastResult);

  if (lastDungeonId && lastResult) {
    const stageResult = lastResult === "victory" ? "win" : "lose";

    recentResults[lastDungeonId] = {
      result: stageResult,
      clearedAt:
        typeof parsed.dungeon?.lastChallengeAt === "number"
          ? Math.max(0, parsed.dungeon.lastChallengeAt)
          : Date.now(),
    };

    if (stageResult === "win") {
      clearedStages.add(lastDungeonId);
    }
  }

  return {
    clearedStages: clearedStages.size > 0 ? Array.from(clearedStages) : fallback.clearedStages,
    recentResults:
      Object.keys(recentResults).length > 0 ? recentResults : fallback.recentResults,
  };
}

// 补齐丹药永久加成字段，保证 Phase 3 之前的存档属性计算正常。
function normalizePillBonuses(
  bonuses: Partial<PillBonusesState> | undefined,
  fallback: PillBonusesState,
): PillBonusesState {
  return {
    hpBonus:
      typeof bonuses?.hpBonus === "number"
        ? Math.max(0, Math.floor(bonuses.hpBonus))
        : fallback.hpBonus,
    attackBonus:
      typeof bonuses?.attackBonus === "number"
        ? Math.max(0, Math.floor(bonuses.attackBonus))
        : fallback.attackBonus,
    defenseBonus:
      typeof bonuses?.defenseBonus === "number"
        ? Math.max(0, Math.floor(bonuses.defenseBonus))
        : fallback.defenseBonus,
    cultivationRateBonus:
      typeof bonuses?.cultivationRateBonus === "number"
        ? Math.max(0, bonuses.cultivationRateBonus)
        : fallback.cultivationRateBonus,
    spiritStoneRateBonus:
      typeof bonuses?.spiritStoneRateBonus === "number"
        ? Math.max(0, bonuses.spiritStoneRateBonus)
        : fallback.spiritStoneRateBonus,
    offlineCultivationBonus:
      typeof bonuses?.offlineCultivationBonus === "number"
        ? Math.max(0, bonuses.offlineCultivationBonus)
        : fallback.offlineCultivationBonus,
  };
}

// 补齐丹药服用次数，v8 及更早存档缺失时全部默认为 0。
function normalizePillUsageCounts(
  usageCounts: Partial<Record<PillId, unknown>> | undefined,
  fallback: PillUsageCountsState,
): PillUsageCountsState {
  const normalized = { ...fallback };

  for (const pill of PILL_CONFIGS) {
    const value = usageCounts?.[pill.id];
    normalized[pill.id] = typeof value === "number" ? Math.max(0, Math.floor(value)) : 0;
  }

  return normalized;
}

function normalizeEvents(events: unknown, fallback: EventLogEntry[]): EventLogEntry[] {
  if (!Array.isArray(events)) {
    return fallback;
  }

  return events
    .map((event, index) => normalizeEvent(event, index))
    .filter((event): event is EventLogEntry => event !== null)
    .slice(0, 20);
}

// 兼容 Phase 4.8 旧规则：已购买 premium 功法曾经直接解锁，迁移时不能丢失。
function isShopTechniquePurchased(shop: ShopState, techniqueId: TechniqueId): boolean {
  return SHOP_ITEM_CONFIGS.some(
    (item) =>
      item.reward.type === "technique" &&
      item.reward.techniqueId === techniqueId &&
      (shop.purchases[item.id] ?? 0) > 0,
  );
}

function normalizeEvent(event: unknown, index: number): EventLogEntry | null {
  if (!event || typeof event !== "object") {
    return null;
  }

  const source = event as Partial<EventLogEntry>;

  if (typeof source.text !== "string") {
    return null;
  }

  const type = VALID_EVENT_TYPES.includes(source.type as EventLogType)
    ? (source.type as EventLogType)
    : "system";
  const createdAt = typeof source.createdAt === "number" ? Math.max(0, source.createdAt) : Date.now();

  return {
    id: typeof source.id === "string" ? source.id : `${createdAt}-${index}`,
    createdAt,
    type,
    text: source.text,
  };
}

function normalizeDungeonId(dungeonId: unknown): DungeonId | null {
  if (typeof dungeonId !== "string") {
    return null;
  }

  const mappedDungeonId = LEGACY_DUNGEON_MAP[dungeonId] ?? dungeonId;

  return DUNGEON_CONFIGS.some((dungeon) => dungeon.id === mappedDungeonId)
    ? (mappedDungeonId as DungeonId)
    : null;
}

function normalizeDungeonResult(result: unknown): DungeonBattleResult | null {
  if (result === "victory" || result === "defeat") {
    return result;
  }

  if (result === "win") {
    return "victory";
  }

  if (result === "lose") {
    return "defeat";
  }

  return null;
}

function normalizeStageResult(result: unknown): StageResult | null {
  if (result === "win" || result === "lose") {
    return result;
  }

  if (result === "victory") {
    return "win";
  }

  if (result === "defeat") {
    return "lose";
  }

  return null;
}

function getStageProgressSource(
  parsed: Partial<GameState> & { stageProgress?: unknown },
): Partial<DungeonStageProgressState> | undefined {
  if (parsed.dungeonProgress && typeof parsed.dungeonProgress === "object") {
    return parsed.dungeonProgress as Partial<DungeonStageProgressState>;
  }

  if (parsed.stageProgress && typeof parsed.stageProgress === "object") {
    return parsed.stageProgress as Partial<DungeonStageProgressState>;
  }

  if (parsed.dungeon && typeof parsed.dungeon === "object") {
    return parsed.dungeon as Partial<DungeonStageProgressState>;
  }

  return undefined;
}
