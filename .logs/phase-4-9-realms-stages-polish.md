# Phase 4.9 境界扩展、秘境适配、商城背包收口

## 本次目标

- 扩展金丹之后的境界阶段结构，并新增炼虚、合体、大乘、渡劫。
- 兼容旧境界 id，存档版本升级到 v12。
- 补充高阶秘境章节，继续复用现有自动战斗与统一奖励逻辑。
- 将 `inventory.packs` 接入背包使用入口，灵石包和材料包购买后不再直接发放。

## 修改文件

- `PLAN.md`
- `src/types/game.ts`
- `src/game/data/realms.ts`
- `src/game/data/dungeons.ts`
- `src/game/data/monsters.ts`
- `src/game/data/shop.ts`
- `src/game/data/packs.ts`
- `src/game/systems/initialState.ts`
- `src/game/systems/saveSystem.ts`
- `src/game/systems/realmSystem.ts`
- `src/game/systems/rewardSystem.ts`
- `src/game/systems/shopSystem.ts`
- `src/game/systems/inventorySystem.ts`
- `src/App.tsx`
- `src/ui/components/CharacterPanel.tsx`
- `src/ui/components/InventoryPanel.tsx`
- `tests/phase-4-9.spec.js`
- 境界 / 秘境 / 商城 / 背包相关旧测试断言。

## 新增境界说明

- 新增炼虚、合体、大乘、渡劫四个大境界。
- 暂未新增真仙、金仙、太乙、大罗、道祖。
- 金丹至渡劫使用稳定 id：`golden_core_early_1` 到 `tribulation_late_20`。
- `tribulation_late_20` 是当前阶段上限，`requiredCultivation` 和 `breakthroughSpiritStoneCost` 为 `null`。

## 境界结构调整说明

- 炼气保留一层到九层 / 圆满。
- 筑基保留初期 / 中期 / 后期 / 圆满。
- 金丹及以后统一为初期一重到二十重、中期一重到二十重、后期一重到二十重。
- 后期二十重在 UI 额外显示为“某某圆满”，底层 id 仍保持 `*_late_20`。
- 小重突破消耗修为和灵石；阶段二十重突破追加少量材料；大境界突破追加破境丹、古修残卷和洞府石。

## 旧境界迁移说明

- 存档版本从 v11 升级到 v12。
- 旧 id 迁移示例：
  - `golden_core_early` -> `golden_core_early_1`
  - `golden_core_middle` -> `golden_core_middle_1`
  - `golden_core_late` -> `golden_core_late_1`
  - `golden_core_perfect` -> `golden_core_late_20`
  - `nascent_soul_perfect` -> `nascent_soul_late_20`
  - `spirit_transformation_perfect` -> `spirit_transformation_late_20`
- 迁移保留 `player`、`techniques`、`cave`、`inventory`、`pillBonuses`、`pillUsageCounts`、`treasures`、`dungeonProgress`、`shop` 和 `events`。

## 新增秘境章节说明

- 新增 4 个章节，每章 3 个关卡：
  - 虚空裂隙：炼虚期。
  - 天渊古境：合体期。
  - 星陨荒原：大乘期。
  - 九霄劫域：渡劫期。
- 新增怪物只提供气血、攻击、防御、速度和基础掉落。
- 新关卡继续掉落灵石、灵草、妖兽残骨、古修残卷、洞府石和少量丹药。
- 探幽铃、探云诀等秘境灵石奖励加成仍走 `applyDungeonRewardBonuses`。

## 商城背包收口说明

- 新增 `src/game/data/packs.ts` 配置灵石包和材料包。
- 商城灵石包与材料包购买后写入 `inventory.packs`。
- 背包新增“礼包”分组，点击使用后发放灵石或材料。
- 功法秘籍和丹药购买后仍进入背包，不直接解锁或生效。

## 数值风险报告

- 境界数量显著增加，当前金丹到渡劫按小步成长生成；后期总时长会明显拉长，但不会被单个灵石包直接打穿。
- 大境界突破材料随大境界递增，破境丹、古修残卷、洞府石会成为中后期主要门槛。
- 仙玉阁灵石包改为背包使用后，仍是固定 500 / 2000 / 5000 灵石，不直接提供突破或满级能力。
- 高阶丹药、premium 功法和法宝仍可能叠加推高战力；本阶段只检查风险，没有大幅重做既有数值。
- 高阶秘境重复奖励温和增加，但九霄劫域后段仍可能成为后续版本的资源主要来源，需要后续继续观察。

## 验证命令

- `npm run build`
- `npx playwright test tests/phase-4-9.spec.js --workers=1`
- `npx playwright test tests/phase-4-8.spec.js --workers=1`
- `npx playwright test tests/phase-4-7.spec.js --workers=1`
- `npx playwright test tests/phase-4-5.spec.js tests/phase-4-8-1.spec.js --workers=1`

## 验证结果

- `npm run build` 通过。
- Phase 4.9 专项测试通过。
- Phase 4.8 商城相关测试通过。
- Phase 4.7 丹药 / 突破材料相关测试通过。
- Phase 4.5 境界 / 秘境相关测试与 Phase 4.8.1 商城 / 背包 / 秘境 UI 测试分段通过。
- Vite 仍提示 Phaser 打包 chunk 超过 500 kB，这是既有体积提示，本阶段未做拆包优化。
- 曾尝试将上述相关测试合并到单条命令执行，但工具超时未返回完整结果；随后已按分段命令复跑通过。

## 未完成事项或风险

- 未运行完整全量回归测试，符合本阶段要求。
- 未新增开发调试面板和存档导入导出。
- 未新增灵兽、宗门、排行榜、真实支付、抽卡、活动系统或真实 PVP。
- 高阶境界和高阶秘境数值仍需要后续真实游玩时长观察。
