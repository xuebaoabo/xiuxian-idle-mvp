import { useState } from "react";
import { SHOP_ITEM_CONFIGS } from "../../game/data/shop";
import {
  canPurchaseShopItem,
  formatShopCurrency,
  formatShopReward,
  getPurchaseRecords,
  getTestRechargeTiers,
} from "../../game/systems/shopSystem";
import type { GameState, ShopArea, ShopCategory, ShopItemConfig, ShopItemId } from "../../types/game";
import { formatNumber } from "../format";

interface ShopPanelProps {
  state: GameState;
  onRecharge: (tierId: string) => void;
  onPurchase: (itemId: ShopItemId) => void;
}

const SHOP_AREAS: Array<{ area: ShopArea; label: string; description: string }> = [
  {
    area: "market",
    label: "坊市",
    description: "消耗灵石购买低阶丹药、基础材料和低阶功法秘籍。",
  },
  {
    area: "premium",
    label: "仙玉阁",
    description: "消耗仙玉购买 premium 功法秘籍、灵石包和高阶丹药。",
  },
];

const SHOP_CATEGORIES: Array<{ category: ShopCategory; label: string }> = [
  { category: "technique", label: "功法秘籍" },
  { category: "spirit_stone", label: "灵石包" },
  { category: "pill", label: "丹药" },
  { category: "material", label: "材料" },
];

export function ShopPanel({ state, onRecharge, onPurchase }: ShopPanelProps) {
  const [activeArea, setActiveArea] = useState<ShopArea>("market");
  const records = getPurchaseRecords(state);
  const activeAreaConfig = SHOP_AREAS.find((area) => area.area === activeArea) ?? SHOP_AREAS[0];

  return (
    <section className="panel shop-panel" aria-labelledby="shop-title">
      <div className="panel-heading">
        <p className="eyebrow">商城</p>
        <h2 id="shop-title">坊市与仙玉阁</h2>
      </div>

      <div className="shop-balance">
        <div>
          <span>灵石</span>
          <strong data-testid="shop-spirit-stone-balance">{formatNumber(state.player.spiritStones, 1)}</strong>
        </div>
        <div>
          <span>仙玉余额</span>
          <strong data-testid="shop-jade-balance">{formatNumber(state.shop.immortalJade)}</strong>
        </div>
        <p>仙玉是本地测试虚拟货币，只用于当前 localStorage 存档。测试充值，不产生真实支付。</p>
      </div>

      <section className="shop-section" aria-labelledby="test-recharge-title">
        <div className="shop-section-heading">
          <h3 id="test-recharge-title">测试充值</h3>
          <p className="warning-text">测试充值，不产生真实支付。</p>
        </div>
        <div className="recharge-grid">
          {getTestRechargeTiers().map((tier) => (
            <button
              type="button"
              key={tier.id}
              onClick={() => onRecharge(tier.id)}
              data-testid={`test-recharge-${tier.id}`}
            >
              {tier.name} · {formatNumber(tier.jade)} 仙玉
            </button>
          ))}
        </div>
      </section>

      <div className="shop-area-tabs" role="tablist" aria-label="商城分类">
        {SHOP_AREAS.map((area) => (
          <button
            className={activeArea === area.area ? "is-active" : ""}
            type="button"
            key={area.area}
            onClick={() => setActiveArea(area.area)}
            role="tab"
            aria-selected={activeArea === area.area}
            data-testid={`shop-subtab-${area.area}`}
          >
            {area.label}
          </button>
        ))}
      </div>

      <section className="shop-section" aria-labelledby={`shop-area-${activeArea}`}>
        <div className="shop-section-heading">
          <div>
            <h3 id={`shop-area-${activeArea}`}>{activeAreaConfig.label}</h3>
            <p>{activeAreaConfig.description}</p>
          </div>
        </div>
        <div className="shop-category-list">
          {SHOP_CATEGORIES.map((category) => {
            const items = SHOP_ITEM_CONFIGS.filter(
              (item) => item.area === activeArea && item.category === category.category,
            );

            if (items.length === 0) {
              return null;
            }

            return (
              <section
                className="shop-section"
                key={`${activeArea}-${category.category}`}
                aria-labelledby={`shop-${activeArea}-${category.category}`}
              >
                <div className="shop-section-heading">
                  <h3 id={`shop-${activeArea}-${category.category}`}>{category.label}</h3>
                </div>
                <div className="shop-list">
                  {items.map((item) => (
                    <ShopItemCard item={item} key={item.id} state={state} onPurchase={onPurchase} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </section>

      <section className="shop-section purchase-records" aria-labelledby="purchase-record-title">
        <div className="shop-section-heading">
          <h3 id="purchase-record-title">购买记录</h3>
        </div>
        {records.length > 0 ? (
          <ol className="purchase-record-list" data-testid="purchase-record-list">
            {records.map((record) => (
              <li key={record.id}>
                <span>{formatRecordTime(record.purchasedAt)}</span>
                <strong>{record.itemName}</strong>
                <em>
                  {formatNumber(record.costAmount)} {formatShopCurrency(record.costCurrency)}
                </em>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted" data-testid="purchase-record-empty">
            暂无购买记录。
          </p>
        )}
      </section>
    </section>
  );
}

interface ShopItemCardProps {
  item: ShopItemConfig;
  state: GameState;
  onPurchase: (itemId: ShopItemId) => void;
}

function ShopItemCard({ item, state, onPurchase }: ShopItemCardProps) {
  const check = canPurchaseShopItem(state, item.id);

  return (
    <article className={`shop-card ${check.canPurchase ? "" : "is-limited"}`} data-testid={`shop-item-${item.id}`}>
      <div>
        <div className="card-title-row">
          <h4>{item.name}</h4>
          <span>
            {formatNumber(item.price)} {formatShopCurrency(item.currency)}
          </span>
        </div>
        <p>{item.description}</p>
        <div className="shop-meta">
          <span>奖励：{formatShopReward(item)}</span>
          <span>每日限购：{typeof item.dailyLimit === "number" ? `${check.dailyCount} / ${item.dailyLimit}` : "无"}</span>
          <span>总限购：{item.totalLimit === undefined ? "无" : `${check.totalCount} / ${item.totalLimit}`}</span>
          <span>已购买次数：{formatNumber(check.totalCount)}</span>
          {!check.canPurchase ? <span className="warning-text">购买限制：{formatShopReason(check.reason)}</span> : null}
        </div>
      </div>
      <div className="shop-actions">
        <button
          type="button"
          onClick={() => onPurchase(item.id)}
          data-testid={`buy-shop-item-${item.id}`}
        >
          {getPurchaseButtonText(check.canPurchase, check.reason)}
        </button>
      </div>
    </article>
  );
}

function getPurchaseButtonText(canPurchase: boolean, reason: string): string {
  if (canPurchase) {
    return "购买";
  }

  if (reason === "今日限购已达") {
    return "今日已售罄";
  }

  if (reason === "总限购已达") {
    return "已售罄";
  }

  return reason;
}

function formatShopReason(reason: string): string {
  return reason === "今日限购已达" ? "今日已售罄" : reason;
}

function formatRecordTime(purchasedAt: number): string {
  return new Date(purchasedAt).toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
