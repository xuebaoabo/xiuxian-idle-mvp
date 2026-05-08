# 2026-05-08 Phase 4.6 功法数量扩展

## 本次目标

- 继续完成中断的 Phase 4.6：只扩展功法数量和功法展示，不新增商城、丹药、灵兽、宗门、排行榜或真实 PVP。
- 将存档版本从 v7 升级到 v8，并保证旧功法等级和既有存档字段不丢失。
- 补齐 Phase 4.6 Playwright 测试，并继续运行 Phase 4.5 到 Phase 1.5 回归测试。

## 中断恢复检查结果

- 开始前已读取 `PLAN.md`、`AGENTS.md` 和最近 `.logs` 记录。
- 工作区已有大量未提交改动，包含 Phase 3、Phase 3.5、Phase 4、Phase 4.5 和部分 Phase 4.6 内容；本次未回滚、未丢弃已有代码。
- 首次运行 `npm run build` 失败，关键报错为 `src/game/systems/saveSystem.ts` 中旧功法对象等级兼容逻辑的 TypeScript 类型收窄错误。
- 已按最小范围修复该类型错误，随后 `npm run build` 通过。

## 修改文件

- `PLAN.md`
- `src/App.tsx`
- `src/types/game.ts`
- `src/game/data/techniques.ts`
- `src/game/systems/initialState.ts`
- `src/game/systems/saveSystem.ts`
- `src/game/systems/selectors.ts`
- `src/game/systems/techniqueSystem.ts`
- `src/game/systems/cultivationSystem.ts`
- `src/game/systems/offlineSystem.ts`
- `src/game/systems/rewardSystem.ts`
- `src/ui/components/TechniquePanel.tsx`
- `src/ui/components/CharacterPanel.tsx`
- `src/styles.css`
- `tests/phase-4-6.spec.js`
- `tests/phase-4-5.spec.js`
- `tests/phase-4.spec.js`
- `tests/phase-3-5.spec.js`
- `tests/phase-3.spec.js`
- `tests/phase-2.spec.js`

## 行为变化

- 功法面板按修炼、气血、攻击、防御、资源、离线分组展示。
- 未达到境界的功法显示“未解锁”，升级按钮禁用，并显示对应大境界解锁条件。
- 灵石不足时升级按钮显示差额，满级时显示“已满级”。
- 秘境灵石奖励加成日志会按来源显示“探幽铃生效”或“探云诀生效”。
- 移动端功法卡保持单列布局，无横向滚动。

## 新增功法说明

- 修炼类：太清吐纳法、玄元归息经。
- 气血类：长生诀、紫府养命经。
- 攻击类：青冥剑诀、雷火真诀。
- 防御类：玄甲诀、金身诀。
- 资源类：灵脉经、百草录、探云诀。
- 离线类：归息法。
- 所有新增功法 `source` 均为 `normal`，`premium` 仅保留类型预留，未实现购买逻辑。

## 功法解锁说明

- 炼气期：只解锁静心诀、养元篇、破锋录、守一章。
- 筑基期：解锁太清吐纳法、长生诀、青冥剑诀、玄甲诀、灵脉经。
- 金丹期：解锁玄元归息经、紫府养命经、雷火真诀、金身诀、百草录。
- 元婴期：解锁探云诀、归息法。

## 属性接入说明

- `cultivationRate` 接入修炼速度、在线修为、战力。
- `hp`、`attack`、`defense` 接入角色属性、秘境战斗和战力。
- `spiritStoneRateBonus` 接入在线和离线灵石产出。
- `spiritGrassRateBonus` 接入药圃在线和离线灵草产出。
- `dungeonSpiritStoneRewardBonus` 接入秘境胜利后的灵石奖励。
- `offlineCultivationBonus` 只接入离线修为收益。
- UI 只调用 selectors 和 systems，不在组件内写核心成长公式。

## 存档结构变化

- 当前存档版本升级为 v8。
- v7 存档读取后会自动写回 v8。
- 旧存档已有功法等级会保留。
- 新增功法缺失时自动补为 0 级。
- `player`、`cave`、`inventory.pills`、`pillBonuses`、`treasures`、`dungeonProgress` 和 `events` 已在 Phase 4.6 测试中覆盖保留。

## 验证命令

- `npm run build`
- `npx playwright test tests/phase-4-6.spec.js`
- `npx playwright test tests/phase-2.spec.js tests/phase-4-5.spec.js`
- `npx playwright test tests/phase-3-5.spec.js`
- `npx playwright test tests/phase-2.spec.js`
- `npx playwright test tests/phase-4-5.spec.js tests/phase-4.spec.js tests/phase-3-5.spec.js tests/phase-3.spec.js tests/phase-2.spec.js tests/phase-1-5.spec.js --workers=1`
- `npm run build`

## 验证结果

- 初始 `npm run build` 失败，已修复 `saveSystem.ts` 类型错误。
- 修复后 `npm run build` 通过。
- Phase 4.6 专项测试通过，1 个测试通过。
- Phase 2 与 Phase 4.5 修正断言后单独复跑通过，2 个测试通过。
- Phase 3.5 修正测试种子存档竞态后单独复跑通过，2 个测试通过。
- 指定回归测试串行运行通过，9 个测试通过。
- 最终 `npm run build` 通过。
- 已生成 Phase 4.6 桌面和移动端截图：`.logs/phase-4-6-playwright-desktop.png`、`.logs/phase-4-6-playwright-mobile.png`。

## 未完成事项或风险

- Vite 仍提示 Phaser 产物 chunk 超过 500 kB，这是既有体积提示，本阶段未做拆包优化。
- Playwright 回归集合在 Windows 高并发运行时曾出现截图文件打开异常；单测和 `--workers=1` 完整回归均通过。
- 本阶段未实现商城、`premium` 功法购买、丹药扩展、灵兽、宗门、排行榜、真实 PVP、活动系统或抽卡。
