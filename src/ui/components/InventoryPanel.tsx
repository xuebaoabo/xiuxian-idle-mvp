import { INVENTORY_ITEM_CONFIGS } from "../../game/data/items";
import type { GameState } from "../../types/game";
import { formatNumber } from "../format";

interface InventoryPanelProps {
  state: GameState;
}

export function InventoryPanel({ state }: InventoryPanelProps) {
  return (
    <section className="panel inventory-panel" aria-labelledby="inventory-title">
      <div className="panel-heading">
        <p className="eyebrow">背包</p>
        <h2 id="inventory-title">秘境材料</h2>
      </div>

      <div className="inventory-list">
        {INVENTORY_ITEM_CONFIGS.map((item) => (
          <div className="inventory-item" key={item.id} data-testid={`inventory-item-${item.id}`}>
            <div>
              <strong>{item.name}</strong>
              <p>{item.description}</p>
            </div>
            <span>{formatNumber(state.inventory[item.id] ?? 0)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
