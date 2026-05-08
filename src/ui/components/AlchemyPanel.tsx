import { PILL_CONFIGS } from "../../game/data/pills";
import {
  checkPillCraft,
  checkPillUse,
  formatPillEffect,
  formatPillMaterialCost,
  getPillCategoryLabel,
} from "../../game/systems/alchemySystem";
import type { GameState, PillCategory, PillId } from "../../types/game";
import { formatNumber, formatPercent } from "../format";

interface AlchemyPanelProps {
  state: GameState;
  onCraft: (pillId: PillId) => void;
  onUse: (pillId: PillId) => void;
}

const PILL_CATEGORY_ORDER: PillCategory[] = [
  "cultivation",
  "attribute",
  "resource",
  "breakthrough",
  "high_level",
];

export function AlchemyPanel({ state, onCraft, onUse }: AlchemyPanelProps) {
  return (
    <section className="panel alchemy-panel" aria-labelledby="alchemy-title">
      <div className="panel-heading">
        <p className="eyebrow">丹房</p>
        <h2 id="alchemy-title">炼丹</h2>
      </div>

      <div className="alchemy-group-list">
        {PILL_CATEGORY_ORDER.map((category) => {
          const pills = PILL_CONFIGS.filter((pill) => pill.category === category);

          return (
            <section className="alchemy-group" key={category} aria-labelledby={`pill-category-${category}`}>
              <h3 id={`pill-category-${category}`}>{getPillCategoryLabel(category)}</h3>
              <div className="alchemy-list">
                {pills.map((pill) => {
                  const craftCheck = checkPillCraft(state, pill);
                  const useCheck = checkPillUse(state, pill);
                  const owned = state.inventory.pills[pill.id] ?? 0;

                  return (
                    <article
                      className={`alchemy-card ${craftCheck.unlocked ? "" : "is-locked"}`}
                      key={pill.id}
                      data-testid={`pill-card-${pill.id}`}
                    >
                      <div>
                        <div className="card-title-row">
                          <h4>{pill.name}</h4>
                          <span data-testid={`pill-owned-${pill.id}`}>拥有 {formatNumber(owned)}</span>
                        </div>
                        <p>{pill.description}</p>
                        <div className="effect-list">
                          <p className="effect-line">效果：{formatPillEffect(pill)}</p>
                          <p>解锁境界：{craftCheck.unlockText}</p>
                          {!craftCheck.unlocked ? <p className="locked-text">未解锁：{craftCheck.unlockText}</p> : null}
                          <p>材料：{formatPillMaterialCost(pill)}</p>
                          <p>原消耗：{formatNumber(craftCheck.originalSpiritStoneCost)} 灵石</p>
                          <p>丹房减免：{formatPercent(craftCheck.spiritStoneDiscountRate)}</p>
                          <p>实际消耗：{formatNumber(craftCheck.actualSpiritStoneCost)} 灵石</p>
                          <p data-testid={`pill-usage-${pill.id}`}>
                            已服用 {formatNumber(useCheck.usageCount)} /{" "}
                            {useCheck.usageLimit === null ? "不限" : formatNumber(useCheck.usageLimit)}
                          </p>
                        </div>
                      </div>

                      <div className="alchemy-actions">
                        <button
                          type="button"
                          onClick={() => onCraft(pill.id)}
                          disabled={craftCheck.sourceRestricted}
                          data-testid={`craft-pill-${pill.id}`}
                        >
                          {getCraftButtonText(craftCheck)}
                        </button>
                        <button
                          className="ghost-action"
                          type="button"
                          onClick={() => onUse(pill.id)}
                          disabled={!useCheck.canUse}
                          data-testid={`use-pill-${pill.id}`}
                        >
                          {useCheck.reason}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}

function getCraftButtonText(craftCheck: ReturnType<typeof checkPillCraft>): string {
  if (craftCheck.sourceRestricted) {
    return "商城获取";
  }

  if (!craftCheck.unlocked) {
    return craftCheck.unlockText;
  }

  if (craftCheck.missingMaterials.length > 0) {
    return `缺少${craftCheck.missingMaterials
      .map((item) => `${item.name} ${formatNumber(item.shortfall)}`)
      .join("、")}`;
  }

  if (craftCheck.spiritStoneShortfall > 0) {
    return `缺少灵石 ${formatNumber(craftCheck.spiritStoneShortfall)}`;
  }

  return "炼制";
}
