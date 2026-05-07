import { REALM_CONFIGS } from "../data/realms";
import { TECHNIQUE_CONFIGS } from "../data/techniques";
import type {
  DungeonBattleResult,
  DungeonId,
  DungeonProgressState,
  GameState,
  LoadedGameState,
  RealmId,
  TechniqueId,
} from "../../types/game";
import { createInitialGameState, SAVE_VERSION } from "./initialState";
import { settleOfflineProgress } from "./offlineSystem";
import { normalizeInventory } from "./rewardSystem";

const SAVE_KEY = "yunshui-xiuxian-save-v1";
const LEGACY_REALM_MAP: Record<string, RealmId> = {
  ning_yuan: "lian_qi_1",
  zhu_tai: "lian_qi_5",
  xuan_zhao: "lian_qi_complete",
  jin_hua: "zhu_ji_early",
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

  const techniques = { ...fallback.techniques };

  for (const config of TECHNIQUE_CONFIGS) {
    const level = parsed.techniques?.[config.id as TechniqueId];
    techniques[config.id] = typeof level === "number" ? Math.max(0, Math.floor(level)) : 0;
  }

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
    },
    inventory: normalizeInventory(parsed.inventory),
    dungeon: normalizeDungeonProgress(parsed.dungeon, fallback.dungeon),
    createdAt: typeof parsed.createdAt === "number" ? parsed.createdAt : fallback.createdAt,
    lastSavedAt: typeof parsed.lastSavedAt === "number" ? parsed.lastSavedAt : now,
    lastActiveAt: typeof parsed.lastActiveAt === "number" ? parsed.lastActiveAt : now,
  };
}

// 将旧版境界 id 映射到新版境界表，避免老存档读档失败。
function normalizeRealmId(realmId: unknown): RealmId {
  if (typeof realmId !== "string") {
    return "yin_qi";
  }

  const mappedRealmId = LEGACY_REALM_MAP[realmId] ?? realmId;
  const exists = REALM_CONFIGS.some((realm) => realm.id === mappedRealmId);

  return exists ? (mappedRealmId as RealmId) : "yin_qi";
}

// 补齐秘境进度字段，刷新或读取旧存档时不恢复战斗中状态。
function normalizeDungeonProgress(
  dungeon: Partial<DungeonProgressState> | undefined,
  fallback: DungeonProgressState,
): DungeonProgressState {
  return {
    lastDungeonId: normalizeDungeonId(dungeon?.lastDungeonId),
    lastChallengeAt:
      typeof dungeon?.lastChallengeAt === "number" ? Math.max(0, dungeon.lastChallengeAt) : null,
    lastResult: normalizeDungeonResult(dungeon?.lastResult),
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

function normalizeDungeonId(dungeonId: unknown): DungeonId | null {
  if (
    dungeonId === "qingyun_outskirts" ||
    dungeonId === "mist_forest" ||
    dungeonId === "ancient_cave"
  ) {
    return dungeonId;
  }

  return null;
}

function normalizeDungeonResult(result: unknown): DungeonBattleResult | null {
  if (result === "victory" || result === "defeat") {
    return result;
  }

  return null;
}
