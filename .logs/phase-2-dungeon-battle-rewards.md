# Phase 2 秘境、自动战斗与掉落奖励系统

## 本次目标

- 新增秘境挑战入口和 3 个秘境配置。
- 新增 3 类怪物配置。
- 新增自动普通攻击战斗流程。
- 新增掉落奖励发放和基础背包。
- 保持现有修炼、突破、功法、洞府、离线收益和存档逻辑兼容。

## 修改文件

- `src/types/game.ts`
- `src/game/data/items.ts`
- `src/game/data/dungeons.ts`
- `src/game/data/monsters.ts`
- `src/game/systems/battleSystem.ts`
- `src/game/systems/dungeonSystem.ts`
- `src/game/systems/rewardSystem.ts`
- `src/game/systems/initialState.ts`
- `src/game/systems/saveSystem.ts`
- `src/App.tsx`
- `src/ui/components/DungeonPanel.tsx`
- `src/ui/components/InventoryPanel.tsx`
- `src/styles.css`
- `tests/phase-2.spec.js`

## 行为变化

- 主界面新增“秘境挑战”区域，包含青云山外围、迷雾森林、古修洞府。
- 战力达到推荐值时按钮显示“开始挑战”，低于推荐值时显示“战力偏低”，但仍允许挑战。
- 挑战后自动进入回合制普通攻击战斗，每 600ms 推进一回合。
- 支持“快速结算”。
- 胜利后发放灵石、材料和少量修为，并写入事件日志。
- 失败不扣除已有资源，并提示提升境界、功法或聚灵阵。
- 新增“秘境材料”背包区域，展示灵草、妖兽残骨、古修残卷、洞府石。
- 存档版本升级到 `3`，老存档会自动补齐 `inventory` 和 `dungeon` 字段。

## 新增系统说明

- `battleSystem.ts`：负责创建战斗、推进回合、快速结算。
- `dungeonSystem.ts`：负责读取秘境/怪物配置、生成秘境奖励、记录最近挑战结果。
- `rewardSystem.ts`：负责背包默认值、老存档背包补全、掉落随机、奖励合并和奖励发放。

## 验证命令

```powershell
npm run build
npx playwright test tests/phase-2.spec.js --headed
npx playwright test tests/phase-1-5.spec.js --headed
```

## 验证结果

- `npm run build` 通过。
- Phase 2 Playwright 流程通过：
  - 页面正常打开。
  - 原有角色、功法、洞府、日志区域正常显示。
  - 青云山外围可以挑战。
  - 自动战斗日志正常推进。
  - 胜利后灵石和灵草增加。
  - 刷新后背包和灵石存档恢复正常。
  - 移动端无横向滚动。
- Phase 1.5 Playwright 回归通过。

## 未完成事项或风险

- 本阶段未实现灵兽、法宝、丹药、宗门、排行榜、PVP、装备、充值、活动和复杂技能系统。
- Vite 构建仍提示 Phaser 相关 chunk 超过 500 kB，这是现有打包体积警告，不影响本阶段功能。
- 本机 Playwright 默认 headless shell 缺失，本次使用 `--headed` 完成浏览器验证。
