import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { advanceGameTime, calculateTimeGains } from "./game/systems/cultivationSystem";
import { breakthroughRealm } from "./game/systems/realmSystem";
import {
  clearGameState,
  loadGameState,
  loadGameStateWithOfflineProgress,
  saveGameState,
} from "./game/systems/saveSystem";
import { calculateDerivedStats } from "./game/systems/selectors";
import { upgradeGatheringArray } from "./game/systems/caveSystem";
import { upgradeTechnique } from "./game/systems/techniqueSystem";
import { advanceBattleRound, createBattleState, settleBattleNow } from "./game/systems/battleSystem";
import { recordDungeonResult } from "./game/systems/dungeonSystem";
import { formatInventoryReward, formatRewardBundle, grantReward } from "./game/systems/rewardSystem";
import type {
  BattleRuntimeState,
  DungeonId,
  EventLogEntry,
  EventLogType,
  GameState,
  OfflineReward,
  TechniqueId,
} from "./types/game";
import { CavePanel } from "./ui/components/CavePanel";
import { CharacterPanel } from "./ui/components/CharacterPanel";
import { DungeonPanel } from "./ui/components/DungeonPanel";
import { EventLogPanel } from "./ui/components/EventLogPanel";
import { InventoryPanel } from "./ui/components/InventoryPanel";
import { OfflineRewardCard } from "./ui/components/OfflineRewardCard";
import { PhaserStage } from "./ui/components/PhaserStage";
import { StatusNotice } from "./ui/components/StatusNotice";
import { TechniquePanel } from "./ui/components/TechniquePanel";
import { formatDuration, formatNumber } from "./ui/format";

const AUTO_LOG_INTERVAL_SECONDS = 15;
const DEFAULT_NOTICE = "洞府灵息平稳流转，修为与灵石正在自动增长。";

export function App() {
  const [initialLoad] = useState(() => loadGameStateWithOfflineProgress());
  const [gameState, setGameState] = useState<GameState>(initialLoad.state);
  const [notice, setNotice] = useState(() =>
    initialLoad.offlineReward ? getOfflineNotice(initialLoad.offlineReward) : DEFAULT_NOTICE,
  );
  const [offlineReward, setOfflineReward] = useState<OfflineReward | null>(
    initialLoad.offlineReward,
  );
  const [battleState, setBattleState] = useState<BattleRuntimeState | null>(null);
  const [eventLogs, setEventLogs] = useState<EventLogEntry[]>(() => {
    if (initialLoad.offlineReward) {
      return [createEventLog(getOfflineNotice(initialLoad.offlineReward), "offline")];
    }

    return [createEventLog("开始闭关修炼，洞府灵脉已运转。", "system")];
  });
  const gameStateRef = useRef(gameState);
  const settledBattleIdRef = useRef<string | null>(null);
  const logSeqRef = useRef(0);
  const autoGainRef = useRef({
    seconds: 0,
    cultivation: 0,
    spiritStones: 0,
  });
  const stats = useMemo(() => calculateDerivedStats(gameState), [gameState]);

  const appendLog = useCallback((text: string, type: EventLogType = "system") => {
    logSeqRef.current += 1;
    const entry: EventLogEntry = {
      id: `${Date.now()}-${logSeqRef.current}`,
      createdAt: Date.now(),
      type,
      text,
    };

    setEventLogs((currentLogs) => [entry, ...currentLogs].slice(0, 20));
  }, []);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentState = gameStateRef.current;
      const gains = calculateTimeGains(currentState, 1);
      const nextState = advanceGameTime(currentState, 1);

      gameStateRef.current = nextState;
      setGameState(nextState);

      autoGainRef.current.seconds += 1;
      autoGainRef.current.cultivation += gains.cultivation;
      autoGainRef.current.spiritStones += gains.spiritStones;

      if (autoGainRef.current.seconds >= AUTO_LOG_INTERVAL_SECONDS) {
        appendLog(
          `自动修炼 ${formatDuration(autoGainRef.current.seconds)}：获得修为 +${formatNumber(
            autoGainRef.current.cultivation,
            1,
          )}，灵石 +${formatNumber(autoGainRef.current.spiritStones, 1)}。`,
          "gain",
        );
        autoGainRef.current = {
          seconds: 0,
          cultivation: 0,
          spiritStones: 0,
        };
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [appendLog]);

  useEffect(() => {
    saveGameState(gameState);
  }, [gameState]);

  useEffect(() => {
    if (battleState?.status !== "running") {
      return;
    }

    const timer = window.setInterval(() => {
      setBattleState((currentBattle) =>
        currentBattle?.status === "running" ? advanceBattleRound(currentBattle) : currentBattle,
      );
    }, 600);

    return () => window.clearInterval(timer);
  }, [battleState?.id, battleState?.status]);

  useEffect(() => {
    if (!battleState || battleState.status === "running" || settledBattleIdRef.current === battleState.id) {
      return;
    }

    settledBattleIdRef.current = battleState.id;

    if (battleState.status === "victory" && battleState.reward) {
      const rewardText = formatRewardBundle(battleState.reward);
      const inventoryText = formatInventoryReward(battleState.reward);
      const rewardedState = grantReward(gameStateRef.current, battleState.reward);
      const nextState = recordDungeonResult(rewardedState, battleState.dungeonId, "victory");
      const message = `挑战${battleState.dungeonName}胜利，击败${battleState.monsterName}，获得${rewardText}。`;

      gameStateRef.current = nextState;
      setGameState(nextState);
      setNotice(message);
      appendLog(`挑战${battleState.dungeonName}胜利，击败${battleState.monsterName}。`, "battle");
      appendLog(`获得${rewardText}。`, "gain");

      if (inventoryText) {
        appendLog(`背包材料增加：${inventoryText}。`, "gain");
      }

      return;
    }

    const nextState = recordDungeonResult(gameStateRef.current, battleState.dungeonId, "defeat");
    const message = `挑战${battleState.dungeonName}失败，${battleState.playerName}气血耗尽。请提升境界、功法或聚灵阵后再来挑战。`;

    gameStateRef.current = nextState;
    setGameState(nextState);
    setNotice(message);
    appendLog(message, "battle");
  }, [appendLog, battleState]);

  const phaserSnapshot = useMemo(
    () => ({
      realmName: stats.realm.name,
      cultivationRate: stats.cultivationRate,
      spiritStoneRatePerMinute: stats.spiritStoneRatePerMinute,
      power: stats.power,
      canBreakthrough: stats.canBreakthrough,
    }),
    [stats],
  );

  function applyResult(result: { state: GameState; message: string; ok?: boolean }, type: EventLogType): void {
    gameStateRef.current = result.state;
    setGameState(result.state);
    setNotice(result.message);

    if (result.ok) {
      appendLog(result.message, type);
    }
  }

  function handleBreakthrough(): void {
    applyResult(breakthroughRealm(gameStateRef.current), "breakthrough");
  }

  function handleTechniqueUpgrade(techniqueId: TechniqueId): void {
    applyResult(upgradeTechnique(gameStateRef.current, techniqueId), "upgrade");
  }

  function handleGatheringArrayUpgrade(): void {
    applyResult(upgradeGatheringArray(gameStateRef.current), "upgrade");
  }

  function handleDungeonChallenge(dungeonId: DungeonId): void {
    const currentState = gameStateRef.current;
    const currentStats = calculateDerivedStats(currentState);
    const nextBattle = createBattleState(dungeonId, currentState.player.name, currentStats);

    if (!nextBattle) {
      setNotice("未找到该秘境配置。");
      return;
    }

    settledBattleIdRef.current = null;
    setBattleState(nextBattle);
    setNotice(`开始挑战${nextBattle.dungeonName}，遭遇${nextBattle.monsterName}。`);
    appendLog(`开始挑战秘境：${nextBattle.dungeonName}，遭遇${nextBattle.monsterName}。`, "battle");
  }

  function handleQuickSettleBattle(): void {
    setBattleState((currentBattle) => (currentBattle ? settleBattleNow(currentBattle) : currentBattle));
  }

  function handleResetSave(): void {
    const confirmed = window.confirm("确定要清空本地存档吗？此操作无法撤销。");

    if (!confirmed) {
      return;
    }

    clearGameState();
    const freshState = loadGameState();
    gameStateRef.current = freshState;
    autoGainRef.current = {
      seconds: 0,
      cultivation: 0,
      spiritStones: 0,
    };
    setGameState(freshState);
    setOfflineReward(null);
    setNotice("本地存档已重置。");
    setEventLogs([createEventLog("本地存档已重置。", "system")]);
  }

  return (
    <main className="app-shell" data-testid="app-root">
      <header className="topbar">
        <div>
          <p className="eyebrow">单机放置修仙 MVP</p>
          <h1>云水问道</h1>
        </div>
        <button className="ghost-action" type="button" onClick={handleResetSave} data-testid="reset-save">
          重置存档
        </button>
      </header>

      <section className="stage-band">
        <PhaserStage snapshot={phaserSnapshot} />
        <StatusNotice message={notice} />
      </section>

      {offlineReward ? (
        <OfflineRewardCard reward={offlineReward} onClose={() => setOfflineReward(null)} />
      ) : null}

      <section className="content-grid">
        <CharacterPanel state={gameState} stats={stats} onBreakthrough={handleBreakthrough} />
        <TechniquePanel state={gameState} onUpgrade={handleTechniqueUpgrade} />
        <CavePanel state={gameState} stats={stats} onUpgrade={handleGatheringArrayUpgrade} />
        <InventoryPanel state={gameState} />
        <DungeonPanel
          state={gameState}
          stats={stats}
          battle={battleState}
          onChallenge={handleDungeonChallenge}
          onQuickSettle={handleQuickSettleBattle}
        />
        <EventLogPanel logs={eventLogs} />
      </section>
    </main>
  );
}

function createEventLog(text: string, type: EventLogType): EventLogEntry {
  return {
    id: `${Date.now()}-${type}`,
    createdAt: Date.now(),
    type,
    text,
  };
}

function getOfflineNotice(reward: OfflineReward): string {
  return `离线修炼 ${formatDuration(reward.countedSeconds)}，获得修为 +${formatNumber(
    reward.cultivation,
    1,
  )}，灵石 +${formatNumber(reward.spiritStones, 1)}。${reward.capped ? "已按 8 小时上限结算。" : ""}`;
}
