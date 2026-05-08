# 2026-05-08 Phase 4.5 传统境界与关卡扩展

## 本次目标

- 将当前境界体系调整为传统修仙境界，扩展到炼气期、筑基期、金丹期、元婴期、化神期。
- 将秘境扩展为章节 + 关卡结构，并加入关卡解锁、首通奖励、重复挑战奖励和关卡进度存档。
- 将存档版本升级到 v7，兼容 v6 旧存档、旧境界 id、法宝、洞府、背包、丹药加成和事件日志。
- 新增 Phase 4.5 Playwright 测试并继续运行 Phase 1.5 到 Phase 4 回归测试。

## 修改文件

- `PLAN.md`
- `src/types/game.ts`
- `src/game/data/realms.ts`
- `src/game/data/dungeons.ts`
- `src/game/data/monsters.ts`
- `src/game/data/items.ts`
- `src/game/systems/initialState.ts`
- `src/game/systems/saveSystem.ts`
- `src/game/systems/selectors.ts`
- `src/game/systems/realmSystem.ts`
- `src/game/systems/dungeonSystem.ts`
- `src/game/systems/battleSystem.ts`
- `src/game/systems/rewardSystem.ts`
- `src/App.tsx`
- `src/ui/components/CharacterPanel.tsx`
- `src/ui/components/DungeonPanel.tsx`
- `src/styles.css`
- `tests/phase-4-5.spec.js`
- `tests/phase-4.spec.js`
- `tests/phase-3-5.spec.js`
- `tests/phase-3.spec.js`
- `tests/phase-2.spec.js`

## 行为变化

- 初始境界从旧 `yin_qi` 迁移为 `qi_refining_1`，显示为炼气期 / 炼气一层。
- 角色面板显示大境界、小境界、突破修为、灵石和突破材料检查。
- 小境界突破只消耗修为与灵石。
- 大境界突破额外检查并消耗现有丹药或材料。
- 秘境页按章节展示 15 个关卡，包含推荐战力、推荐境界、最低境界、首通状态、主要掉落、首通奖励、重复奖励和最近结果。
- 关卡根据最低境界和前置通关解锁，战力偏低只提示风险，不额外加入体力或门票。
- 战斗胜利后按首通 / 重复奖励结算，并写入关卡进度。
- 探幽铃仍通过统一奖励加成逻辑影响新关卡灵石奖励。

## 传统境界扩展说明

- 新境界 id 使用稳定英文 id，例如 `qi_refining_1`、`foundation_early`、`golden_core_perfect`、`spirit_transformation_perfect`。
- 境界配置增加 `majorRealm`、`stageName`、`breakthroughSpiritStoneCost`、`breakthroughMaterialCost` 和 `unlockFeatures`。
- 本阶段只做到化神圆满，不扩展炼虚、合体、大乘、渡劫。

## 旧存档迁移说明

- 存档版本从 v6 升级到 v7。
- `saveSystem.normalizeGameState` 会将旧 `yin_qi`、`lian_qi_*`、`lian_qi_complete`、`zhu_ji_*` 和早期自定义境界迁移到传统境界 id。
- 无法识别的旧境界回退到 `qi_refining_1`。
- 旧 `dungeon.lastDungeonId` 会迁移到对应第一关，例如 `qingyun_outskirts` 到 `qingyun_outskirts_1_1`。
- 新增 `dungeonProgress`，包含 `clearedStages` 和 `recentResults`。
- 旧 `player`、`techniques`、`cave`、`inventory`、`pills`、`pillBonuses`、`treasures` 和 `events` 会保留。

## 战斗关卡扩展说明

- 新增 5 个章节，每章 3 个关卡，共 15 个关卡。
- 章节包括青云山外围、迷雾森林、古修洞府、幽竹涧、归墟残台。
- 新增怪物配置：山精、青藤妖、林中妖兽、雾隐狼、洞府残魂、古修执念、幽竹灵影、归墟石傀。
- 怪物仍只包含气血、攻击、防御和基础掉落，不加入复杂 AI 或技能。

## 首通 / 重复奖励说明

- 关卡胜利时根据 `dungeonProgress.clearedStages` 区分首通和重复挑战。
- 首通奖励只发一次，奖励高于重复挑战。
- 重复挑战奖励每次胜利发放，用于日常刷灵草、妖兽残骨、古修残卷、洞府石和少量丹药。
- 本阶段不发仙玉，也不引入商城字段。

## 存档结构变化

- 当前存档版本：v7。
- 新增 `dungeonProgress.clearedStages`。
- 新增 `dungeonProgress.recentResults`。
- `dungeon` 保留最近挑战统计字段，并同步包含首通进度，兼容旧测试和旧数据读取。
- 新增 `events` 到可存档状态，用于保留旧事件日志。

## 验证命令

- `npm run build`
- `npx playwright test tests/phase-4-5.spec.js`
- `npx playwright test tests/phase-4.spec.js tests/phase-3-5.spec.js tests/phase-3.spec.js tests/phase-2.spec.js tests/phase-1-5.spec.js`
- `npm run build`

## 验证结果

- 初始 `npm run build` 通过。
- `npx playwright test tests/phase-4-5.spec.js` 通过，1 个测试通过。
- Phase 4 / Phase 3.5 / Phase 3 / Phase 2 / Phase 1.5 回归测试通过，8 个测试通过。
- 最终 `npm run build` 通过。
- Playwright 已生成 Phase 4.5 桌面和移动端截图：`.logs/phase-4-5-playwright-desktop.png`、`.logs/phase-4-5-playwright-mobile.png`。
- Vite 仍提示 Phaser 相关产物 chunk 大于 500 kB，这是既有体积提示，本阶段未做拆包优化。

## 未完成事项或风险

- Vite 产物仍可能提示 Phaser chunk 超过 500 kB，本阶段不做拆包优化。
- 本阶段未实现商城、仙玉、灵兽、宗门、排行榜、真实 PVP、活动系统、法宝品质、法宝随机词条或抽卡。
