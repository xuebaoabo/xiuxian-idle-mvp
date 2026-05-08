import { INVENTORY_ITEM_CONFIGS } from "../../game/data/items";
import { PACK_CONFIGS } from "../../game/data/packs";
import { PILL_CONFIGS } from "../../game/data/pills";
import { TECHNIQUE_CONFIGS } from "../../game/data/techniques";
import { checkPillUse, formatPillEffect } from "../../game/systems/alchemySystem";
import { checkPackUse, formatPackReward } from "../../game/systems/inventorySystem";
import { checkTechniqueBookStudy } from "../../game/systems/techniqueSystem";
import type { GameState, PackId, PillId, TechniqueCategory, TechniqueId } from "../../types/game";
import { formatNumber } from "../format";

interface InventoryPanelProps {
  state: GameState;
  onUsePill: (pillId: PillId) => void;
  onStudyTechniqueBook: (techniqueId: TechniqueId) => void;
  onUsePack: (packId: PackId) => void;
}

const TECHNIQUE_CATEGORY_LABELS: Record<TechniqueCategory, string> = {
  cultivation: "修炼",
  hp: "气血",
  attack: "攻击",
  defense: "防御",
  resource: "资源",
};

export function InventoryPanel({ state, onUsePill, onStudyTechniqueBook, onUsePack }: InventoryPanelProps) {
  const visibleTechniqueBooks = TECHNIQUE_CONFIGS.filter(
    (technique) => (state.inventory.techniqueBooks[technique.id] ?? 0) > 0,
  );
  const visiblePacks = PACK_CONFIGS.filter((pack) => (state.inventory.packs[pack.id] ?? 0) > 0);

  return (
    <section className="panel inventory-panel" aria-labelledby="inventory-title">
      <div className="panel-heading">
        <p className="eyebrow">背包</p>
        <h2 id="inventory-title">材料与消耗品</h2>
      </div>

      <div className="inventory-section">
        <h3>材料</h3>
        <div className="inventory-list">
          {INVENTORY_ITEM_CONFIGS.map((item) => (
            <div className="inventory-item" key={item.id} data-testid={`inventory-item-${item.id}`}>
              <div>
                <strong>{item.name}</strong>
                <p>{item.description}</p>
                <p>来源：{item.sources}</p>
                <p>用途：{item.usage}</p>
              </div>
              <span>{formatNumber(state.inventory.materials[item.id] ?? 0, item.id === "spirit_grass" ? 1 : 0)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="inventory-section">
        <h3>礼包</h3>
        {visiblePacks.length > 0 ? (
          <div className="inventory-list">
            {visiblePacks.map((pack) => {
              const useCheck = checkPackUse(state, pack);

              return (
                <div
                  className="inventory-item inventory-action-item"
                  key={pack.id}
                  data-testid={`inventory-pack-${pack.id}`}
                >
                  <div>
                    <strong>{pack.name}</strong>
                    <p>{pack.description}</p>
                    <p>奖励：{formatPackReward(pack)}</p>
                  </div>
                  <div className="inventory-actions">
                    <span>拥有 {formatNumber(useCheck.owned)}</span>
                    <button
                      type="button"
                      onClick={() => onUsePack(pack.id)}
                      disabled={!useCheck.canUse}
                      data-testid={`inventory-use-pack-${pack.id}`}
                    >
                      {useCheck.reason}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="muted" data-testid="inventory-packs-empty">
            暂无礼包。
          </p>
        )}
      </div>

      <div className="inventory-section">
        <h3>功法秘籍</h3>
        {visibleTechniqueBooks.length > 0 ? (
          <div className="inventory-list">
            {visibleTechniqueBooks.map((technique) => {
              const studyCheck = checkTechniqueBookStudy(state, technique);

              return (
                <div
                  className="inventory-item inventory-action-item"
                  key={technique.id}
                  data-testid={`inventory-technique-book-${technique.id}`}
                >
                  <div>
                    <strong>{technique.name}</strong>
                    <p>{technique.description}</p>
                    <p>类型：{TECHNIQUE_CATEGORY_LABELS[technique.category]}</p>
                    <p>状态：{studyCheck.studied ? "已研习" : "未研习"}</p>
                  </div>
                  <div className="inventory-actions">
                    <span>拥有 {formatNumber(studyCheck.owned)}</span>
                    <button
                      type="button"
                      onClick={() => onStudyTechniqueBook(technique.id)}
                      disabled={!studyCheck.canStudy}
                      data-testid={`study-technique-book-${technique.id}`}
                    >
                      {studyCheck.reason}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="muted" data-testid="inventory-technique-books-empty">
            暂无功法秘籍。
          </p>
        )}
      </div>

      <div className="inventory-section">
        <h3>丹药</h3>
        <div className="inventory-list">
          {PILL_CONFIGS.map((pill) => {
            const useCheck = checkPillUse(state, pill);

            return (
              <div className="inventory-item inventory-action-item" key={pill.id} data-testid={`inventory-pill-${pill.id}`}>
                <div>
                  <strong>{pill.name}</strong>
                  <p>{pill.description}</p>
                  <p>效果：{formatPillEffect(pill)}</p>
                  <p>
                    已服用 {formatNumber(useCheck.usageCount)} /{" "}
                    {useCheck.usageLimit === null ? "不限" : formatNumber(useCheck.usageLimit)}
                  </p>
                </div>
                <div className="inventory-actions">
                  <span>拥有 {formatNumber(useCheck.owned)}</span>
                  <button
                    type="button"
                    onClick={() => onUsePill(pill.id)}
                    disabled={!useCheck.canUse}
                    data-testid={`inventory-use-pill-${pill.id}`}
                  >
                    {useCheck.reason}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
