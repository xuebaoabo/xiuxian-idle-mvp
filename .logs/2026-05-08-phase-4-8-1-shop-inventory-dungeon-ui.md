# 2026-05-08 Phase 4.8.1 商城结构、背包使用与秘境 UI 优化

## 本次目标

- 在 Phase 4.8 已完成的本地测试商城基础上补充商城结构、背包使用和秘境展示。
- 保证商城购买的功法和丹药先进入背包，不能购买后直接生效。
- 固定离线收益，不再叠加功法、丹药、法宝或商城道具倍率。
- 扩展仙玉阁 premium 功法到 5 类共 50 本。

## 修改文件

- `PLAN.md`
- `src/types/game.ts`
- `src/game/data/techniques.ts`
- `src/game/data/pills.ts`
- `src/game/data/shop.ts`
- `src/game/systems/initialState.ts`
- `src/game/systems/saveSystem.ts`
- `src/game/systems/rewardSystem.ts`
- `src/game/systems/shopSystem.ts`
- `src/game/systems/techniqueSystem.ts`
- `src/game/systems/alchemySystem.ts`
- `src/game/systems/cultivationSystem.ts`
- `src/game/systems/selectors.ts`
- `src/game/systems/realmSystem.ts`
- `src/App.tsx`
- `src/ui/components/ShopPanel.tsx`
- `src/ui/components/InventoryPanel.tsx`
- `src/ui/components/TechniquePanel.tsx`
- `src/ui/components/DungeonPanel.tsx`
- `src/styles.css`
- `tests/phase-4-8-1.spec.js`
- `tests/phase-4-8.spec.js`
- `tests/phase-4-7.spec.js`
- `tests/phase-4-6.spec.js`
- 既有回归测试中的存档版本断言。

## 行为变化

- 商城新增“坊市 / 仙玉阁”二级切换。
- 坊市使用灵石；仙玉阁使用仙玉。
- 测试充值仍为本地测试充值，不产生真实支付。
- 丹药和功法购买后进入背包，不直接生效。
- 背包新增功法秘籍分组和丹药使用按钮。
- 功法秘籍研习后才解锁功法，等级为 0。
- 破境丹仍显示为大境界突破材料，不能直接使用。
- 秘境关卡默认紧凑显示，详情按需展开。

## 商城拆分说明

- 坊市出售低阶丹药、基础材料小包和低阶功法秘籍，货币为灵石。
- 仙玉阁出售 premium 功法秘籍、灵石包和高阶丹药，货币为仙玉。
- 仙玉只来自测试充值，未接入任何支付 SDK。

## 坊市说明

- 上架聚气丹、养元丹、淬体丹、凝神丹。
- 上架灵草小包、妖兽残骨小包、古修残卷小包、洞府石小包。
- 上架静心诀残卷、养元篇残卷、破锋录残卷、守一章残卷。
- 坊市不出售 premium 功法、高阶氪金丹药、直接突破道具或满级法宝。

## 仙玉阁说明

- 灵石包和丹药商品暂不设置每日限购。
- premium 功法秘籍总限购 1 次。
- 高阶丹药可以继续购买，但服用仍受 `pillUsageCounts` 限制。

## premium 功法扩展说明

- 5 类功法：修炼、气血、攻击、防御、资源。
- 每类 10 本，共 50 本。
- 每 2 本一个 tier，tier 越高价格、解锁境界和升级成本越高。
- 购买只获得秘籍，研习只解锁，属性仍由升级后生效。

## 离线收益固定说明

- 归息法改为普通修炼速度功法。
- 归息丹改为普通修炼速度丹药。
- 旧存档中的 `offlineCultivationBonus` 字段保留，但不再接入离线收益计算。
- 离线收益只按基础境界、聚灵阵、洞府灵脉和药圃基础产出结算。

## 背包使用功法秘籍说明

- 新增 `inventory.techniqueBooks`。
- 商城购买功法后写入 `inventory.techniqueBooks[techniqueId] += 1`。
- 背包研习秘籍后消耗 1 本并写入 `techniques[techniqueId] = 0`。
- 已研习功法不会重复消耗秘籍。

## 背包使用丹药说明

- 背包丹药使用继续走 `usePill`。
- 使用后减少 `inventory.pills[pillId]`。
- 高阶丹药服用次数继续写入 `pillUsageCounts`。
- 达到服用上限后背包使用按钮禁用。

## 秘境 UI 折叠优化说明

- 默认卡片只显示关卡名、推荐战力、推荐境界、状态、首通状态、主要掉落和操作按钮。
- 点击“详情”后显示关卡描述、怪物信息、首通奖励、重复奖励、最近挑战结果和详细掉落。
- 桌面端关卡使用自适应紧凑网格，移动端保持单列。

## 存档结构变化

- 存档版本升级为 v11。
- `inventory` 新增：

```text
techniqueBooks: Record<TechniqueId, number>
packs: Record<string, number>
```

- v10 及更早存档读取时自动补齐 `techniqueBooks` 和 `packs`。
- Phase 4.8 旧规则下已购买并直接解锁的 premium 功法迁移时保留为已研习状态。

## 验证命令

- `npm run build`
- `npx playwright test tests/phase-4-8-1.spec.js --workers=1`
- `npx playwright test tests/phase-4-8.spec.js --workers=1`

## 验证结果

- `npm run build` 通过。
- Phase 4.8.1 专项测试通过，1 个测试通过。
- Phase 4.8 回归测试未完整跑完：旧断言仍按每日限购读取 `dailyPurchases`，已改为读取总购买次数；用户表示自行验证，未继续运行完整回归。
- Vite 仍提示 Phaser 打包 chunk 超过 500 kB，这是既有体积提示，本阶段未做拆包优化。

## 未完成事项或风险

- 未继续运行 Phase 4.8 至 Phase 1.5 的完整回归测试，需后续由用户或下一轮验证。
- 当前灵石包仍按 Phase 4.8 实现购买后直接发放灵石，本阶段优先保证功法和丹药先进背包。
- `inventory.packs` 已补结构但暂未接入礼包使用 UI。

## 特别说明

- Phase 4.8 已经完成，本阶段没有重做商城基础。
- 所有充值都是本地测试充值，不产生真实支付。
- 商城购买的功法和丹药必须先进入背包，不能购买后直接生效。
- 不再新增离线类功法，离线收益固定。
