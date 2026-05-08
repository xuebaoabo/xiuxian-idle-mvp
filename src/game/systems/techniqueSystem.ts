import { TECHNIQUE_CONFIGS } from "../data/techniques";
import type { ActionResult, GameState, TechniqueConfig, TechniqueId } from "../../types/game";
import {
  getRealmConfig,
  getTechniqueUnlockText,
  getTechniqueUpgradeCost,
  isTechniqueUnlocked,
} from "./selectors";

export interface TechniqueBookStudyCheckResult {
  canStudy: boolean;
  owned: number;
  studied: boolean;
  reason: string;
}

// 升级功法并扣除灵石，具体效果由派生属性统一计算。
export function upgradeTechnique(state: GameState, techniqueId: TechniqueId): ActionResult {
  const config = TECHNIQUE_CONFIGS.find((technique) => technique.id === techniqueId);

  if (!config) {
    return {
      state,
      ok: false,
      message: "未找到该功法。",
    };
  }

  const currentLevel = state.techniques[techniqueId] ?? 0;

  if (!isTechniqueUnlocked(state, config)) {
    return {
      state,
      ok: false,
      message: `${config.name}尚未解锁，${getTechniqueUnlockText(config)}。`,
    };
  }

  if (currentLevel >= config.maxLevel) {
    return {
      state,
      ok: false,
      message: `${config.name}已修至当前上限。`,
    };
  }

  const cost = getTechniqueUpgradeCost(config, currentLevel);

  if (state.player.spiritStones < cost) {
    const shortfall = Math.ceil(cost - state.player.spiritStones);

    return {
      state,
      ok: false,
      message: `灵石不足，还差 ${shortfall}。`,
    };
  }

  return {
    state: {
      ...state,
      player: {
        ...state.player,
        spiritStones: state.player.spiritStones - cost,
      },
      techniques: {
        ...state.techniques,
        [techniqueId]: currentLevel + 1,
      },
    },
    ok: true,
    message: `${config.name}提升至 ${currentLevel + 1} 层，${getTechniqueEffectUpgradeText(config.effectType)}。`,
  };
}

// 检查功法秘籍是否可以研习，背包 UI 和实际执行共用同一套判断。
export function checkTechniqueBookStudy(state: GameState, config: TechniqueConfig): TechniqueBookStudyCheckResult {
  const owned = state.inventory.techniqueBooks[config.id] ?? 0;
  const studied = isTechniqueStudied(state, config.id);
  const realmUnlocked = config.source === "premium" ? isTechniqueUnlockedByRealm(state, config) : true;

  if (studied) {
    return {
      canStudy: false,
      owned,
      studied,
      reason: "已研习",
    };
  }

  if (owned <= 0) {
    return {
      canStudy: false,
      owned,
      studied,
      reason: "无秘籍",
    };
  }

  if (!realmUnlocked) {
    return {
      canStudy: false,
      owned,
      studied,
      reason: `${getRealmConfig(config.unlockRealm).majorRealm}后可研习`,
    };
  }

  return {
    canStudy: true,
    owned,
    studied,
    reason: "研习",
  };
}

// 研习功法秘籍只负责解锁功法等级 0，不直接增加任何属性。
export function studyTechniqueBook(state: GameState, techniqueId: TechniqueId): ActionResult {
  const config = TECHNIQUE_CONFIGS.find((technique) => technique.id === techniqueId);

  if (!config) {
    return {
      state,
      ok: false,
      message: "未找到该功法秘籍。",
    };
  }

  const check = checkTechniqueBookStudy(state, config);

  if (!check.canStudy) {
    return {
      state,
      ok: false,
      message: `${config.name}${check.reason}，无法研习。`,
    };
  }

  return {
    state: {
      ...state,
      inventory: {
        ...state.inventory,
        techniqueBooks: {
          ...state.inventory.techniqueBooks,
          [techniqueId]: check.owned - 1,
        },
      },
      techniques: {
        ...state.techniques,
        [techniqueId]: 0,
      },
    },
    ok: true,
    message: `研习${config.name}成功，已解锁功法，当前为 0 层。`,
  };
}

// 将功法效果类型转成升级反馈文案。
function getTechniqueEffectUpgradeText(effectType: string): string {
  if (effectType === "cultivationRate") {
    return "修为产出提升";
  }

  if (effectType === "hp") {
    return "气血提升";
  }

  if (effectType === "attack") {
    return "攻击提升";
  }

  if (effectType === "defense") {
    return "防御提升";
  }

  if (effectType === "spiritStoneRateBonus") {
    return "灵石产出提升";
  }

  if (effectType === "spiritGrassRateBonus") {
    return "灵草产出提升";
  }

  if (effectType === "spiritStoneAndGrassRateBonus") {
    return "灵石与灵草产出提升";
  }

  if (effectType === "dungeonSpiritStoneRewardBonus") {
    return "秘境灵石奖励提升";
  }

  return "功法效果提升";
}

// 判断功法是否已写入存档，premium 功法用它区分已购秘籍和已研习。
function isTechniqueStudied(state: GameState, techniqueId: TechniqueId): boolean {
  return Object.prototype.hasOwnProperty.call(state.techniques, techniqueId);
}

// 研习 premium 功法时仍要求达到配置境界，避免高 tier 秘籍提前生效。
function isTechniqueUnlockedByRealm(state: GameState, config: TechniqueConfig): boolean {
  return getRealmConfig(state.player.realmId).level >= getRealmConfig(config.unlockRealm).level;
}
