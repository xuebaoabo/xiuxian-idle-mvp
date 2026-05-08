# 2026-05-08 Phase 3.5 洞府扩展、药圃、丹房等级与页面结构优化

## 本次目标

- 在不新增大型系统的前提下，完善“洞府 → 丹药 → 秘境”的成长闭环。
- 新增药圃，让灵草拥有在线和离线稳定产出。
- 新增丹房等级，让炼丹灵石消耗随等级降低。
- 让洞府石开始用于药圃和丹房升级。
- 增加轻量 Tab 导航，避免页面随功能增加而持续拉长。

## 修改文件

- `PLAN.md`
- `src/types/game.ts`
- `src/game/data/cave.ts`
- `src/game/data/items.ts`
- `src/game/systems/caveSystem.ts`
- `src/game/systems/alchemySystem.ts`
- `src/game/systems/cultivationSystem.ts`
- `src/game/systems/offlineSystem.ts`
- `src/game/systems/initialState.ts`
- `src/game/systems/saveSystem.ts`
- `src/game/systems/selectors.ts`
- `src/App.tsx`
- `src/ui/components/CavePanel.tsx`
- `src/ui/components/AlchemyPanel.tsx`
- `src/ui/components/InventoryPanel.tsx`
- `src/ui/components/OfflineRewardCard.tsx`
- `src/styles.css`
- `tests/phase-1-5.spec.js`
- `tests/phase-2.spec.js`
- `tests/phase-3.spec.js`
- `tests/phase-3-5.spec.js`

## 行为变化

- 主界面新增功能 Tab：修炼、洞府、秘境、丹房、背包、日志。
- 顶部新增核心状态摘要，常驻展示境界、战力、修为、灵石和灵草。
- 洞府面板扩展为聚灵阵、药圃、丹房三张建筑卡。
- 药圃在线产出灵草，并低频写入事件日志。
- 离线收益现在包含灵草。
- 丹房等级会降低炼丹灵石消耗，炼丹卡显示原消耗、丹房减免和实际消耗。
- 背包材料增加来源和用途说明。

## 新增洞府建筑说明

- 药圃：默认 1 级，每分钟产出少量灵草；升级消耗灵石，2 级后开始消耗洞府石。
- 丹房：默认 1 级，降低炼丹灵石消耗；升级消耗灵石，2 级后开始消耗洞府石。
- 聚灵阵保持原有修为和灵石产出加成逻辑，没有重写。

## 药圃产出说明

- 药圃产出按秒累计进入 `inventory.materials.spirit_grass`。
- 灵草允许保存小数，背包展示保留 1 位小数。
- 离线收益沿用现有 8 小时上限，并同步结算药圃灵草。

## 丹房等级说明

- 丹房等级按配置化效果计算炼丹灵石减免。
- 当前公式为：1 级减免 2%，每级增加 2%，最高 30%。
- 实际炼丹灵石消耗由 `alchemySystem` 调用洞府系统计算，UI 不写减免公式。

## 存档结构变化

- 存档版本升级到 `5`。
- `cave` 新增字段：

```text
cave: {
  gatheringArrayLevel: number,
  herbGardenLevel: number,
  alchemyRoomLevel: number
}
```

- v4 旧存档缺少 `herbGardenLevel` 和 `alchemyRoomLevel` 时会补默认值 `1`。
- 旧存档的 `inventory.materials`、`inventory.pills` 和 `pillBonuses` 会保留。

## 验证命令

```powershell
npm run build
npx playwright test tests/phase-3-5.spec.js --headed --reporter=line
npx playwright test tests/phase-3.spec.js --headed --reporter=line
npx playwright test tests/phase-2.spec.js --headed --reporter=line
npx playwright test tests/phase-1-5.spec.js --headed --reporter=line
```

## 验证结果

- `npm run build` 通过。
- Phase 3.5 Playwright 流程 2 条通过：
  - Tab 导航可切换。
  - 药圃在线灵草收益增长。
  - 药圃升级后等级保存。
  - 丹房升级后炼丹减免增加。
  - 聚气丹炼制扣除减免后的灵石。
  - 刷新后药圃等级、丹房等级、材料和丹药正常恢复。
  - v4 存档可迁移到 v5，材料、丹药和永久加成未丢失。
  - 移动端无横向滚动。
- Phase 3 Playwright 回归通过。
- Phase 2 Playwright 回归通过。
- Phase 1.5 Playwright 回归通过。
- 桌面截图：`.logs/phase-3-5-playwright-desktop.png`。
- 移动端截图：`.logs/phase-3-5-playwright-mobile.png`。

## 未完成事项或风险

- 本阶段未实现法宝、灵兽、宗门、排行榜、PVP、装备、复杂技能、充值和活动系统。
- 未实现丹药品质、炼丹失败率、丹毒、倒计时炼丹和批量炼丹。
- 洞府石目前只用于药圃和丹房升级，后续法宝或洞府扩展仍需另行规划。
- Vite 构建仍提示 Phaser 相关 chunk 超过 500 kB，这是既有打包体积警告，不影响功能。
