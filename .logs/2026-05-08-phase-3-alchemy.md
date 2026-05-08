# 2026-05-08 Phase 3 丹药、炼丹与材料消耗系统

## 本次目标

- 新增 4 种配置化丹药：聚气丹、养元丹、淬体丹、凝神丹。
- 让 Phase 2 秘境材料进入炼丹消耗闭环。
- 支持炼制丹药、使用丹药、丹药背包、永久属性加成和存档迁移。
- 保持修炼、突破、功法、洞府、秘境、战斗、背包材料和 localStorage 存档逻辑兼容。

## 修改文件

- `PLAN.md`
- `src/types/game.ts`
- `src/game/data/pills.ts`
- `src/game/systems/alchemySystem.ts`
- `src/game/systems/initialState.ts`
- `src/game/systems/rewardSystem.ts`
- `src/game/systems/saveSystem.ts`
- `src/game/systems/selectors.ts`
- `src/App.tsx`
- `src/ui/components/AlchemyPanel.tsx`
- `src/ui/components/InventoryPanel.tsx`
- `src/styles.css`
- `tests/phase-2.spec.js`
- `tests/phase-3.spec.js`

## 行为变化

- 新增“丹房 / 炼丹”面板，每种丹药展示说明、拥有数量、材料消耗、灵石消耗、效果、炼制按钮和使用按钮。
- 聚气丹消耗灵草和灵石，使用后立即增加修为，不自动突破。
- 养元丹消耗灵草和妖兽残骨，使用后永久增加气血。
- 淬体丹消耗妖兽残骨和灵石，使用后永久增加防御。
- 凝神丹消耗灵草和古修残卷，使用后永久增加攻击。
- 炼丹失败只会来自材料不足或灵石不足，并写入事件日志。
- 背包面板拆分为材料和丹药两部分。
- 使用永久属性丹后，角色面板、战力计算和秘境战斗读取的最终属性都会立即包含丹药加成。

## 新增丹药系统说明

- `pills.ts`：集中配置丹药 id、名称、说明、效果类型、效果数值、材料消耗和灵石消耗。
- `alchemySystem.ts`：负责检查炼丹条件、消耗材料、消耗灵石、增加丹药、使用丹药和生成反馈文案。
- React 组件只负责展示状态和触发 `craftPill` / `usePill`，不直接写炼丹或属性公式。

## 存档结构变化

- 存档版本升级到 `4`。
- `inventory` 从 Phase 2 的平铺材料结构迁移为：

```text
inventory: {
  materials: {
    spirit_grass: number,
    beast_bone: number,
    ancient_scroll: number,
    cave_stone: number
  },
  pills: {
    qi_gathering_pill: number,
    yuan_nourishing_pill: number,
    body_tempering_pill: number,
    spirit_condensing_pill: number
  }
}
```

- 新增 `pillBonuses`：

```text
pillBonuses: {
  hpBonus: number,
  attackBonus: number,
  defenseBonus: number
}
```

- Phase 2 版本 3 的平铺材料存档会自动迁移到 `inventory.materials`，缺少的 `inventory.pills` 和 `pillBonuses` 会补默认值。

## 验证命令

```powershell
npm run build
npx playwright test tests/phase-3.spec.js --headed --reporter=line
npx playwright test tests/phase-2.spec.js --headed --reporter=line
npx playwright test tests/phase-1-5.spec.js --headed --reporter=line
```

## 验证结果

- `npm run build` 通过。
- Phase 3 Playwright 流程 2 条通过：
  - 页面正常打开。
  - 原有角色、功法、洞府、秘境、材料背包和日志区域正常显示。
  - 青云山外围挑战后可获得灵草。
  - 可炼制并使用聚气丹，修为增加。
  - 可炼制并使用养元丹，气血永久加成增加。
  - 可炼制并使用淬体丹，防御永久加成增加。
  - 可炼制并使用凝神丹，攻击永久加成增加。
  - 刷新后材料、丹药数量和永久属性加成正常恢复。
  - Phase 2 平铺材料存档可迁移到 v4。
  - 移动端无横向滚动。
- Phase 2 Playwright 回归通过。
- Phase 1.5 Playwright 回归通过。
- 桌面截图：`.logs/phase-3-playwright-desktop.png`。
- 移动端截图：`.logs/phase-3-playwright-mobile.png`。

## 未完成事项或风险

- 本阶段未实现丹药品质、炼丹失败率、丹毒、倒计时炼丹、批量炼丹和随机药方。
- 洞府石本阶段只展示，不参与炼丹消耗。
- 灵兽、法宝、宗门、排行榜、PVP、装备、充值和活动系统仍未实现。
- Vite 构建仍提示 Phaser 相关 chunk 超过 500 kB，这是既有打包体积警告，不影响功能。
