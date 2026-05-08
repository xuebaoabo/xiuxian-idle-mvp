import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { advanceGameTime, calculateTimeGains } from "./game/systems/cultivationSystem";
import { breakthroughRealm, getRealmDisplayName } from "./game/systems/realmSystem";
import {
  clearGameState,
  loadGameState,
  loadGameStateWithOfflineProgress,
  saveGameState,
} from "./game/systems/saveSystem";
import { calculateDerivedStats } from "./game/systems/selectors";
import {
  upgradeAlchemyRoom,
  upgradeGatheringArray,
  upgradeHerbGarden,
} from "./game/systems/caveSystem";
import { studyTechniqueBook, upgradeTechnique } from "./game/systems/techniqueSystem";
import { advanceBattleRound, createBattleState, settleBattleNow } from "./game/systems/battleSystem";
import { getDungeonChallengeState, getDungeonConfig, recordDungeonResult } from "./game/systems/dungeonSystem";
import {
  applyDungeonRewardBonuses,
  formatInventoryReward,
  formatRewardBundle,
  grantReward,
} from "./game/systems/rewardSystem";
import { craftPill, usePill } from "./game/systems/alchemySystem";
import { applyTestRecharge, purchaseShopItem } from "./game/systems/shopSystem";
import { usePack } from "./game/systems/inventorySystem";
import { equipTreasure, unlockTreasure, upgradeTreasure } from "./game/systems/treasureSystem";
import type {
  BattleRuntimeState,
  DungeonId,
  EventLogEntry,
  EventLogType,
  GameState,
  OfflineReward,
  PackId,
  PillId,
  ShopItemId,
  TechniqueId,
  TreasureId,
} from "./types/game";
import { AlchemyPanel } from "./ui/components/AlchemyPanel";
import { CavePanel } from "./ui/components/CavePanel";
import { CharacterPanel } from "./ui/components/CharacterPanel";
import { DungeonPanel } from "./ui/components/DungeonPanel";
import { EventLogPanel } from "./ui/components/EventLogPanel";
import { InventoryPanel } from "./ui/components/InventoryPanel";
import { OfflineRewardCard } from "./ui/components/OfflineRewardCard";
import { PhaserStage } from "./ui/components/PhaserStage";
import { StatusNotice } from "./ui/components/StatusNotice";
import { TechniquePanel } from "./ui/components/TechniquePanel";
import { TreasurePanel } from "./ui/components/TreasurePanel";
import { ShopPanel } from "./ui/components/ShopPanel";
import { formatDuration, formatNumber } from "./ui/format";

const AUTO_LOG_INTERVAL_SECONDS = 15;
const DEFAULT_NOTICE = "洞府灵息平稳流转，修为与灵石正在自动增长。";
type ActiveTab =
  | "cultivation"
  | "cave"
  | "dungeon"
  | "alchemy"
  | "technique"
  | "treasure"
  | "shop"
  | "inventory"
  | "logs";

const NAV_TABS: Array<{ id: ActiveTab; label: string }> = [
  { id: "cultivation", label: "修炼" },
  { id: "cave", label: "洞府" },
  { id: "dungeon", label: "秘境" },
  { id: "alchemy", label: "丹房" },
  { id: "technique", label: "功法" },
  { id: "treasure", label: "法宝" },
  { id: "shop", label: "商城" },
  { id: "inventory", label: "背包" },
  { id: "logs", label: "日志" },
];

export function App() {
  const [initialLoad] = useState(() => loadGameStateWithOfflineProgress());
  const [gameState, setGameState] = useState<GameState>(() => {
    if (!initialLoad.offlineReward) {
      return initialLoad.state;
    }

    const offlineLog = createEventLog(getOfflineNotice(initialLoad.offlineReward), "offline");

    return {
      ...initialLoad.state,
      events: [offlineLog, ...(initialLoad.state.events ?? [])].slice(0, 20),
    };
  });
  const [activeTab, setActiveTab] = useState<ActiveTab>("cultivation");
  const [notice, setNotice] = useState(() =>
    initialLoad.offlineReward ? getOfflineNotice(initialLoad.offlineReward) : DEFAULT_NOTICE,
  );
  const [offlineReward, setOfflineReward] = useState<OfflineReward | null>(
    initialLoad.offlineReward,
  );
  const [battleState, setBattleState] = useState<BattleRuntimeState | null>(null);
  const [eventLogs, setEventLogs] = useState<EventLogEntry[]>(() => {
    const savedEvents = gameState.events ?? [];

    return savedEvents.length > 0 ? savedEvents : [createEventLog("开始闭关修炼，洞府灵脉已运转。", "system")];
  });
  const gameStateRef = useRef(gameState);
  const settledBattleIdRef = useRef<string | null>(null);
  const logSeqRef = useRef(0);
  const autoGainRef = useRef({
    seconds: 0,
    cultivation: 0,
    spiritStones: 0,
    spiritGrass: 0,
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

    const nextEvents = [entry, ...(gameStateRef.current.events ?? [])].slice(0, 20);
    const nextState = {
      ...gameStateRef.current,
      events: nextEvents,
    };

    gameStateRef.current = nextState;
    setGameState(nextState);
    setEventLogs(nextEvents);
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
      autoGainRef.current.spiritGrass += gains.spiritGrass;

      if (autoGainRef.current.seconds >= AUTO_LOG_INTERVAL_SECONDS) {
        appendLog(
          `自动修炼 ${formatDuration(autoGainRef.current.seconds)}：获得修为 +${formatNumber(
            autoGainRef.current.cultivation,
            1,
          )}，灵石 +${formatNumber(autoGainRef.current.spiritStones, 1)}。`,
          "gain",
        );

        if (autoGainRef.current.spiritGrass > 0) {
          appendLog(
            `药圃灵气凝露，获得灵草 +${formatNumber(autoGainRef.current.spiritGrass, 1)}。`,
            "gain",
          );
        }

        autoGainRef.current = {
          seconds: 0,
          cultivation: 0,
          spiritStones: 0,
          spiritGrass: 0,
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
      const baseReward = battleState.reward;
      const rewardBonusStats = calculateDerivedStats(gameStateRef.current);
      const finalReward = applyDungeonRewardBonuses(gameStateRef.current, baseReward);
      const rewardLabel =
        battleState.rewardType === "firstClear" ? "首次通关奖励" : "重复挑战奖励";
      const rewardText = formatRewardBundle(finalReward);
      const inventoryText = formatInventoryReward(finalReward);
      const rewardedState = grantReward(gameStateRef.current, finalReward);
      const nextState = recordDungeonResult(rewardedState, battleState.dungeonId, "victory");
      const message = `挑战${battleState.dungeonName}胜利，击败${battleState.monsterName}，获得${rewardLabel}：${rewardText}。`;

      setBattleState((currentBattle) =>
        currentBattle?.id === battleState.id ? { ...currentBattle, reward: finalReward } : currentBattle,
      );
      gameStateRef.current = nextState;
      setGameState(nextState);
      setNotice(message);
      appendLog(`挑战${battleState.dungeonName}胜利，击败${battleState.monsterName}。`, "battle");
      appendLog(`获得${rewardLabel}：${rewardText}。`, "gain");

      if (battleState.rewardType === "firstClear") {
        appendLog(`首次通关${battleState.dungeonName}。`, "battle");
      }

      if (finalReward.spiritStones > baseReward.spiritStones) {
        const bonusSources = [
          rewardBonusStats.treasureDungeonSpiritStoneRewardBonusRate > 0 ? "探幽铃生效" : null,
          rewardBonusStats.techniqueDungeonSpiritStoneRewardBonusRate > 0 ? "探云诀生效" : null,
        ].filter(Boolean);

        appendLog(
          `${bonusSources.join("，")}，秘境灵石奖励额外增加 ${finalReward.spiritStones - baseReward.spiritStones}。`,
          "treasure",
        );
      }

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
      realmName: getRealmDisplayName(stats.realm),
      cultivationRate: stats.cultivationRate,
      spiritStoneRatePerMinute: stats.spiritStoneRatePerMinute,
      power: stats.power,
      canBreakthrough: stats.canBreakthrough,
    }),
    [stats],
  );

  function applyResult(
    result: { state: GameState; message: string; ok?: boolean },
    type: EventLogType,
    logFailure = false,
  ): void {
    gameStateRef.current = result.state;
    setGameState(result.state);
    setNotice(result.message);

    if (result.ok) {
      saveGameState(result.state);
    }

    if (result.ok || logFailure) {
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
    applyResult(upgradeGatheringArray(gameStateRef.current), "upgrade", true);
  }

  function handleHerbGardenUpgrade(): void {
    applyResult(upgradeHerbGarden(gameStateRef.current), "upgrade", true);
  }

  function handleAlchemyRoomUpgrade(): void {
    applyResult(upgradeAlchemyRoom(gameStateRef.current), "upgrade", true);
  }

  function handleCraftPill(pillId: PillId): void {
    applyResult(craftPill(gameStateRef.current, pillId), "alchemy", true);
  }

  function handleUsePill(pillId: PillId): void {
    applyResult(usePill(gameStateRef.current, pillId), "alchemy", true);
  }

  function handleUsePack(packId: PackId): void {
    applyResult(usePack(gameStateRef.current, packId), "gain", true);
  }

  function handleStudyTechniqueBook(techniqueId: TechniqueId): void {
    applyResult(studyTechniqueBook(gameStateRef.current, techniqueId), "upgrade", true);
  }

  function handleTestRecharge(tierId: string): void {
    applyResult(applyTestRecharge(gameStateRef.current, tierId), "shop", true);
  }

  function handlePurchaseShopItem(itemId: ShopItemId): void {
    applyResult(purchaseShopItem(gameStateRef.current, itemId), "shop", true);
  }

  function handleUnlockTreasure(treasureId: TreasureId): void {
    applyResult(unlockTreasure(gameStateRef.current, treasureId), "treasure", true);
  }

  function handleEquipTreasure(treasureId: TreasureId): void {
    applyResult(equipTreasure(gameStateRef.current, treasureId), "treasure", true);
  }

  function handleUpgradeTreasure(treasureId: TreasureId): void {
    applyResult(upgradeTreasure(gameStateRef.current, treasureId), "treasure", true);
  }

  function handleDungeonChallenge(dungeonId: DungeonId): void {
    const currentState = gameStateRef.current;
    const currentStats = calculateDerivedStats(currentState);
    const dungeon = getDungeonConfig(dungeonId);

    if (!dungeon) {
      setNotice("未找到该秘境配置。");
      return;
    }

    const challengeState = getDungeonChallengeState(currentState, dungeon, currentStats.power);

    if (!challengeState.unlocked) {
      setNotice(challengeState.reason);
      appendLog(challengeState.reason, "battle");
      return;
    }

    const nextBattle = createBattleState(
      dungeonId,
      currentState.player.name,
      currentStats,
      challengeState.rewardType,
    );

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
    const resetLog = createEventLog("本地存档已重置。", "system");
    const resetState = {
      ...freshState,
      events: [resetLog],
    };
    gameStateRef.current = resetState;
    autoGainRef.current = {
      seconds: 0,
      cultivation: 0,
      spiritStones: 0,
      spiritGrass: 0,
    };
    setGameState(resetState);
    setOfflineReward(null);
    setNotice("本地存档已重置。");
    setEventLogs([resetLog]);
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

      <section className="summary-strip" aria-label="核心状态">
        <div>
          <span>境界</span>
          <strong>{getRealmDisplayName(stats.realm)}</strong>
        </div>
        <div>
          <span>战力</span>
          <strong>{formatNumber(stats.power)}</strong>
        </div>
        <div>
          <span>修为</span>
          <strong>{formatNumber(gameState.player.cultivation, 1)}</strong>
        </div>
        <div>
          <span>灵石</span>
          <strong>{formatNumber(gameState.player.spiritStones, 1)}</strong>
        </div>
        <div>
          <span>灵草</span>
          <strong>{formatNumber(gameState.inventory.materials.spirit_grass ?? 0, 1)}</strong>
        </div>
        <div>
          <span>仙玉</span>
          <strong data-testid="summary-immortal-jade">{formatNumber(gameState.shop.immortalJade)}</strong>
        </div>
      </section>

      <nav className="section-tabs" aria-label="功能分页">
        {NAV_TABS.map((tab) => (
          <button
            className={activeTab === tab.id ? "is-active" : ""}
            type="button"
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            data-testid={`tab-${tab.id}`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <section className={`content-grid tab-content tab-${activeTab}`} data-testid={`tab-panel-${activeTab}`}>
        {activeTab === "cultivation" ? (
          <>
            <CharacterPanel state={gameState} stats={stats} onBreakthrough={handleBreakthrough} />
            <TechniquePanel state={gameState} onUpgrade={handleTechniqueUpgrade} />
          </>
        ) : null}

        {activeTab === "cave" ? (
          <CavePanel
            state={gameState}
            stats={stats}
            onUpgradeGatheringArray={handleGatheringArrayUpgrade}
            onUpgradeHerbGarden={handleHerbGardenUpgrade}
            onUpgradeAlchemyRoom={handleAlchemyRoomUpgrade}
          />
        ) : null}

        {activeTab === "dungeon" ? (
          <DungeonPanel
            state={gameState}
            stats={stats}
            battle={battleState}
            onChallenge={handleDungeonChallenge}
            onQuickSettle={handleQuickSettleBattle}
          />
        ) : null}

        {activeTab === "alchemy" ? (
          <AlchemyPanel state={gameState} onCraft={handleCraftPill} onUse={handleUsePill} />
        ) : null}

        {activeTab === "technique" ? (
          <TechniquePanel state={gameState} onUpgrade={handleTechniqueUpgrade} />
        ) : null}

        {activeTab === "treasure" ? (
          <TreasurePanel
            state={gameState}
            stats={stats}
            onUnlock={handleUnlockTreasure}
            onEquip={handleEquipTreasure}
            onUpgrade={handleUpgradeTreasure}
          />
        ) : null}

        {activeTab === "shop" ? (
          <ShopPanel
            state={gameState}
            onRecharge={handleTestRecharge}
            onPurchase={handlePurchaseShopItem}
          />
        ) : null}

        {activeTab === "inventory" ? (
          <InventoryPanel
            state={gameState}
            onUsePill={handleUsePill}
            onStudyTechniqueBook={handleStudyTechniqueBook}
            onUsePack={handleUsePack}
          />
        ) : null}

        {activeTab === "logs" ? <EventLogPanel logs={eventLogs} /> : null}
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
  )}，灵石 +${formatNumber(reward.spiritStones, 1)}，灵草 +${formatNumber(
    reward.spiritGrass,
    1,
  )}。${reward.capped ? "已按 8 小时上限结算。" : ""}`;
}
