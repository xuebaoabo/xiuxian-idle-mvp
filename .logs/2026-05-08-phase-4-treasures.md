# 2026-05-08 Phase 4 法宝系统恢复与补全

## 本次目标

- 恢复检查 Phase 4 法宝系统中断状态。
- 在不推进 Phase 5、不破坏 Phase 1 / 1.5 / 2 / 3 / 3.5 功能的前提下补全法宝系统。
- 完成法宝配置、炼制、装备、强化、属性接入、存档迁移、UI、Playwright 测试和回归验证。

## 中断恢复检查结果

- `git status` 显示工作区已有大量未提交改动，包含 Phase 3、Phase 3.5 和部分 Phase 4 文件；本次没有丢弃或回滚这些改动。
- `PLAN.md` 已包含“Phase 4：法宝系统”，本次以后续 Phase 4 章节为准，未按早期“法宝只设计不实装”的旧限制回退。
- 已存在 `src/game/data/treasures.ts`、`src/game/systems/treasureSystem.ts`、`src/ui/components/TreasurePanel.tsx`。
- `tests/phase-4.spec.js` 原本缺失，本次新增。
- 已存在的 `src/types/game.ts`、`src/game/systems/initialState.ts`、`src/game/systems/saveSystem.ts`、`src/game/systems/selectors.ts`、`src/game/systems/rewardSystem.ts`、`src/game/systems/cultivationSystem.ts`、`src/App.tsx`、`src/styles.css` 都已有 Phase 3.5 / Phase 4 相关改动，本次只补必要缺口。
- 开发前运行 `npm run build`，结果通过。

## 修改文件

- `src/game/data/treasures.ts`
- `src/game/systems/treasureSystem.ts`
- `src/App.tsx`
- `tests/phase-4.spec.js`
- `tests/phase-3-5.spec.js`
- `tests/phase-3.spec.js`
- `tests/phase-2.spec.js`
- `.logs/2026-05-08-phase-4-treasures.md`

## 行为变化

- 法宝炼制现在只解锁并设为 1 级，不再自动装备；装备必须通过“装备”按钮触发。
- 探幽铃炼制和强化消耗调整为古修残卷 + 洞府石，不再消耗灵石，符合 Phase 4 配置要求。
- 秘境胜利后，战斗奖励展示同步为应用探幽铃加成后的最终奖励。
- 保留法宝强化、装备、缺材料提示、缺灵石提示、满级提示和事件日志写入。
- 回归测试中对 Phase 3.5 药圃在线产出导致的灵草小数增长做了兼容断言；未改变旧功能逻辑。

## 新增法宝系统说明

- 4 个固定法宝：青竹剑、玄玉佩、归元鼎、探幽铃。
- 支持炼制 / 解锁、装备、强化。
- 固定槽位：攻伐、护身、聚灵、探秘分别对应 `attack`、`defense`、`cultivation`、`exploration`。
- 不包含随机词条、随机品质、抽卡、洗练、觉醒或复杂技能。

## 法宝属性接入说明

- 青竹剑：通过统一 selector 增加攻击，影响角色面板、战力和秘境战斗。
- 玄玉佩：通过统一 selector 增加气血，影响角色面板、战力和秘境战斗。
- 归元鼎：通过统一 selector 增加修炼速度百分比，影响在线修炼和离线收益。
- 探幽铃：通过 `rewardSystem.applyDungeonRewardBonuses` 读取统一法宝加成，影响秘境胜利灵石奖励。

## 存档结构变化

- 当前存档版本为 v6。
- `treasures` 字段包含 `owned` 和 `equipped`。
- `saveSystem.normalizeGameState` 会为 v5 或更早存档自动补齐默认法宝状态。
- 已验证老存档的 `cave`、`inventory.materials`、`inventory.pills`、`pillBonuses` 不会因迁移丢失。

## 验证命令

- `npm run build`
- `npx playwright test tests/phase-4.spec.js tests/phase-3-5.spec.js tests/phase-3.spec.js tests/phase-2.spec.js tests/phase-1-5.spec.js`
- `npm run build`

## 验证结果

- 初始 build 通过。
- Phase 4 Playwright 测试新增并通过。
- Phase 3.5 / Phase 3 / Phase 2 / Phase 1.5 回归测试全部通过，共 8 个测试通过。
- 最终 build 通过。
- Playwright 已生成 Phase 4 桌面和移动端截图：`.logs/phase-4-playwright-desktop.png`、`.logs/phase-4-playwright-mobile.png`。

## 未完成事项或风险

- Vite build 仍提示产物 chunk 大于 500 kB，这是现有 Phaser 依赖导致的体积提示，本次未做拆包优化。
- 当前仍停留在 Phase 4；未开始灵兽、宗门、排行榜、PVP、充值、活动等 Phase 5 或后续功能。
