import { TECHNIQUE_CONFIGS } from "../data/techniques";
import type { ActionResult, GameState, TechniqueId } from "../../types/game";
import { getTechniqueUpgradeCost } from "./selectors";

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

  return "防御提升";
}
