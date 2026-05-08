import { INVENTORY_ITEM_CONFIGS } from "../data/items";
import { PILL_CONFIGS } from "../data/pills";
import type {
  ActionResult,
  GameState,
  InventoryItemId,
  PillCategory,
  PillConfig,
  PillEffectType,
  PillId,
} from "../../types/game";
import { getDiscountedAlchemySpiritStoneCost } from "./caveSystem";
import { getAlchemyRoomDiscountRate } from "./selectors";
import { getPillUnlockText, isPillUnlocked } from "./selectors";

export interface MaterialShortfall {
  id: InventoryItemId;
  name: string;
  shortfall: number;
}

export interface CraftCheckResult {
  canCraft: boolean;
  unlocked: boolean;
  unlockText: string;
  sourceRestricted: boolean;
  missingMaterials: MaterialShortfall[];
  originalSpiritStoneCost: number;
  actualSpiritStoneCost: number;
  spiritStoneDiscountRate: number;
  spiritStoneShortfall: number;
}

export interface PillUseCheckResult {
  canUse: boolean;
  unlocked: boolean;
  unlockText: string;
  owned: number;
  usageCount: number;
  usageLimit: number | null;
  reason: string;
}

const PILL_CATEGORY_LABELS: Record<PillCategory, string> = {
  cultivation: "修为丹",
  attribute: "属性丹",
  resource: "资源丹",
  breakthrough: "突破丹",
  high_level: "高阶丹",
};

// 查询丹药配置，炼丹和服丹都通过配置驱动。
export function getPillConfig(pillId: PillId): PillConfig | null {
  return PILL_CONFIGS.find((pill) => pill.id === pillId) ?? null;
}

// 检查炼丹所需境界、材料和灵石是否充足，供 UI 按钮和系统执行复用。
export function checkPillCraft(state: GameState, pill: PillConfig): CraftCheckResult {
  const missingMaterials: MaterialShortfall[] = [];

  for (const item of INVENTORY_ITEM_CONFIGS) {
    const required = pill.materialCost[item.id] ?? 0;

    if (required <= 0) {
      continue;
    }

    const owned = state.inventory.materials[item.id] ?? 0;

    if (owned < required) {
      missingMaterials.push({
        id: item.id,
        name: item.name,
        shortfall: Math.ceil(required - owned),
      });
    }
  }

  const unlocked = isPillUnlocked(state, pill);
  const unlockText = getPillUnlockText(pill);
  const spiritStoneDiscountRate = getAlchemyRoomDiscountRate(state.cave.alchemyRoomLevel);
  const actualSpiritStoneCost = getDiscountedAlchemySpiritStoneCost(
    pill.spiritStoneCost,
    state.cave.alchemyRoomLevel,
  );
  const spiritStoneShortfall = Math.max(0, Math.ceil(actualSpiritStoneCost - state.player.spiritStones));

  return {
    canCraft: pill.source !== "premium" && unlocked && missingMaterials.length === 0 && spiritStoneShortfall === 0,
    unlocked,
    unlockText,
    sourceRestricted: pill.source === "premium",
    missingMaterials,
    originalSpiritStoneCost: pill.spiritStoneCost,
    actualSpiritStoneCost,
    spiritStoneDiscountRate,
    spiritStoneShortfall,
  };
}

// 检查丹药是否可服用，并统一输出 UI 按钮文案需要的状态。
export function checkPillUse(state: GameState, pill: PillConfig): PillUseCheckResult {
  const unlocked = isPillUnlocked(state, pill);
  const unlockText = getPillUnlockText(pill);
  const owned = state.inventory.pills[pill.id] ?? 0;
  const usageCount = state.pillUsageCounts[pill.id] ?? 0;
  const usageLimit = pill.usageLimit ?? null;

  if (!unlocked) {
    return {
      canUse: false,
      unlocked,
      unlockText,
      owned,
      usageCount,
      usageLimit,
      reason: unlockText,
    };
  }

  if (pill.effectType === "breakthrough") {
    return {
      canUse: false,
      unlocked,
      unlockText,
      owned,
      usageCount,
      usageLimit,
      reason: "用于大境界突破",
    };
  }

  if (owned <= 0) {
    return {
      canUse: false,
      unlocked,
      unlockText,
      owned,
      usageCount,
      usageLimit,
      reason: "无丹药",
    };
  }

  if (usageLimit !== null && usageCount >= usageLimit) {
    return {
      canUse: false,
      unlocked,
      unlockText,
      owned,
      usageCount,
      usageLimit,
      reason: "已达服用上限",
    };
  }

  return {
    canUse: true,
    unlocked,
    unlockText,
    owned,
    usageCount,
    usageLimit,
    reason: "使用",
  };
}

// 消耗材料和灵石炼制丹药；当前版本没有随机失败。
export function craftPill(state: GameState, pillId: PillId): ActionResult {
  const pill = getPillConfig(pillId);

  if (!pill) {
    return {
      state,
      ok: false,
      message: "未找到该丹药配置。",
    };
  }

  const check = checkPillCraft(state, pill);

  if (check.sourceRestricted) {
    return {
      state,
      ok: false,
      message: `${pill.name}需通过商城获取，无法炼制。`,
    };
  }

  if (!check.unlocked) {
    return {
      state,
      ok: false,
      message: `${pill.name}需${check.unlockText}后炼制。`,
    };
  }

  if (check.missingMaterials.length > 0) {
    return {
      state,
      ok: false,
      message: `${formatMissingMaterials(check.missingMaterials)}不足，无法炼制${pill.name}。`,
    };
  }

  if (check.spiritStoneShortfall > 0) {
    return {
      state,
      ok: false,
      message: `灵石不足，还差 ${check.spiritStoneShortfall}，无法炼制${pill.name}。`,
    };
  }

  const materials = { ...state.inventory.materials };

  for (const item of INVENTORY_ITEM_CONFIGS) {
    const cost = pill.materialCost[item.id] ?? 0;

    if (cost > 0) {
      materials[item.id] = Math.max(0, (materials[item.id] ?? 0) - cost);
    }
  }

  return {
    state: {
      ...state,
      player: {
        ...state.player,
        spiritStones: state.player.spiritStones - check.actualSpiritStoneCost,
      },
      inventory: {
        ...state.inventory,
        materials,
        pills: {
          ...state.inventory.pills,
          [pill.id]: (state.inventory.pills[pill.id] ?? 0) + 1,
        },
      },
    },
    ok: true,
    message: getCraftSuccessMessage(pill.name, check.originalSpiritStoneCost, check.actualSpiritStoneCost),
  };
}

// 使用丹药并写入修为、永久属性、资源倍率或服用次数，不触发自动突破。
export function usePill(state: GameState, pillId: PillId): ActionResult {
  const pill = getPillConfig(pillId);

  if (!pill) {
    return {
      state,
      ok: false,
      message: "未找到该丹药配置。",
    };
  }

  const useCheck = checkPillUse(state, pill);

  if (!useCheck.canUse) {
    return {
      state,
      ok: false,
      message:
        pill.effectType === "breakthrough"
          ? `${pill.name}用于大境界突破，不能直接服用。`
          : `${pill.name}${useCheck.reason}，无法使用。`,
    };
  }

  const baseState: GameState = {
    ...state,
    inventory: {
      ...state.inventory,
      pills: {
        ...state.inventory.pills,
        [pillId]: useCheck.owned - 1,
      },
    },
    pillUsageCounts: {
      ...state.pillUsageCounts,
      [pillId]: useCheck.usageCount + 1,
    },
  };

  if (pill.effectType === "cultivation") {
    return {
      state: {
        ...baseState,
        player: {
          ...baseState.player,
          cultivation: baseState.player.cultivation + pill.effectValue,
        },
      },
      ok: true,
      message: `使用${pill.name}，修为增加 ${pill.effectValue}。`,
    };
  }

  return {
    state: {
      ...baseState,
      pillBonuses: applyPillBonus(baseState, pill),
    },
    ok: true,
    message: `使用${pill.name}，${getPillEffectName(pill.effectType)}永久提升 ${formatPillEffectValue(pill)}。`,
  };
}

// 格式化炼丹材料消耗，避免 UI 写死材料名称。
export function formatPillMaterialCost(pill: PillConfig): string {
  const parts: string[] = [];

  for (const item of INVENTORY_ITEM_CONFIGS) {
    const amount = pill.materialCost[item.id] ?? 0;

    if (amount > 0) {
      parts.push(`${item.name} x${amount}`);
    }
  }

  return parts.length > 0 ? parts.join("、") : "无";
}

// 格式化丹药效果，供丹房和提示统一使用。
export function formatPillEffect(pill: PillConfig): string {
  if (pill.effectType === "breakthrough") {
    return "大境界突破材料";
  }

  return `${getPillEffectName(pill.effectType)} +${formatPillEffectValue(pill)}`;
}

// 格式化丹药分类名称，供丹房按组展示。
export function getPillCategoryLabel(category: PillCategory): string {
  return PILL_CATEGORY_LABELS[category];
}

function applyPillBonus(state: GameState, pill: PillConfig): GameState["pillBonuses"] {
  return {
    hpBonus: state.pillBonuses.hpBonus + (pill.effectType === "hp" ? pill.effectValue : 0),
    attackBonus: state.pillBonuses.attackBonus + (pill.effectType === "attack" ? pill.effectValue : 0),
    defenseBonus: state.pillBonuses.defenseBonus + (pill.effectType === "defense" ? pill.effectValue : 0),
    cultivationRateBonus:
      state.pillBonuses.cultivationRateBonus +
      (pill.effectType === "cultivationRateBonus" ? pill.effectValue : 0),
    spiritStoneRateBonus:
      state.pillBonuses.spiritStoneRateBonus +
      (pill.effectType === "spiritStoneRateBonus" ? pill.effectValue : 0),
    offlineCultivationBonus:
      state.pillBonuses.offlineCultivationBonus +
      (pill.effectType === "offlineCultivationBonus" ? pill.effectValue : 0),
  };
}

function getPillEffectName(effectType: PillEffectType): string {
  if (effectType === "hp") {
    return "气血";
  }

  if (effectType === "attack") {
    return "攻击";
  }

  if (effectType === "defense") {
    return "防御";
  }

  if (effectType === "cultivationRateBonus") {
    return "修炼速度";
  }

  if (effectType === "spiritStoneRateBonus") {
    return "灵石产出";
  }

  if (effectType === "offlineCultivationBonus") {
    return "离线修为收益";
  }

  return "修为";
}

function formatPillEffectValue(pill: PillConfig): string {
  if (
    pill.effectType === "cultivationRateBonus" ||
    pill.effectType === "spiritStoneRateBonus" ||
    pill.effectType === "offlineCultivationBonus"
  ) {
    return `${Math.round(pill.effectValue * 100)}%`;
  }

  return `${pill.effectValue}`;
}

function formatMissingMaterials(shortfalls: MaterialShortfall[]): string {
  return shortfalls.map((item) => item.name).join("、");
}

function getCraftSuccessMessage(
  pillName: string,
  originalSpiritStoneCost: number,
  actualSpiritStoneCost: number,
): string {
  if (actualSpiritStoneCost < originalSpiritStoneCost) {
    return `炼制${pillName}成功，丹房减免使灵石消耗降至 ${actualSpiritStoneCost}，获得${pillName} x1。`;
  }

  return `炼制${pillName}成功，获得${pillName} x1。`;
}
