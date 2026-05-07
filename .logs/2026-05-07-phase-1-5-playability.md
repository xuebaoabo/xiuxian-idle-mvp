# 2026-05-07 Phase 1.5 基础可玩性增强

## 本次目标

在不加入灵兽、法宝、丹药、宗门、排行榜、真实 PVP、复杂秘境和大型战斗系统的前提下，增强现有修炼、突破、功法、洞府、存档和 UI，让游戏具备基础资源闭环与离线收益。

## 修改文件

- `PLAN.md`
- `.gitignore`
- `package.json`
- `package-lock.json`
- `src/App.tsx`
- `src/styles.css`
- `src/types/game.ts`
- `src/game/data/cave.ts`
- `src/game/data/realms.ts`
- `src/game/data/resources.ts`
- `src/game/systems/caveSystem.ts`
- `src/game/systems/cultivationSystem.ts`
- `src/game/systems/initialState.ts`
- `src/game/systems/offlineSystem.ts`
- `src/game/systems/realmSystem.ts`
- `src/game/systems/saveSystem.ts`
- `src/game/systems/selectors.ts`
- `src/game/systems/techniqueSystem.ts`
- `src/game/scenes/CultivationScene.ts`
- `src/ui/format.ts`
- `src/ui/components/CavePanel.tsx`
- `src/ui/components/CharacterPanel.tsx`
- `src/ui/components/EventLogPanel.tsx`
- `src/ui/components/OfflineRewardCard.tsx`
- `src/ui/components/TechniquePanel.tsx`
- `tests/phase-1-5.spec.js`

## 行为变化

- 增加洞府灵脉基础灵石产出。
- 在线收益现在同时增加修为和灵石。
- 聚灵阵同时提升修为产出和灵石产出。
- 角色面板显示每分钟灵石产出、聚灵阵修为加成和灵石加成。
- 存档版本升级到 v2，并新增 `lastSavedAt`、`lastActiveAt`。
- 老 v1 存档会自动补齐新字段，并将旧境界 id 映射到新境界表。
- 重新进入游戏时会按最多 8 小时结算离线修为和灵石收益。
- 增加离线收益提示卡。
- 境界扩展到引气、炼气一层至炼气九层、炼气圆满、筑基初期至筑基圆满。
- 突破增加灵石消耗，按钮会显示缺少修为或缺少灵石。
- 功法卡显示当前效果、下级效果、升级消耗和升级增量。
- 功法和聚灵阵升级失败会提示还差多少灵石。
- 增加最近 20 条事件日志，记录自动收益、升级、突破和离线结算。
- 移动端继续保持单列布局，并压缩顶部与洞府场景高度。
- 新增 Playwright Phase 1.5 交互测试。

## 验证命令

```text
npm install -D @playwright/test@1.59.1
npm run build
npx playwright test tests/phase-1-5.spec.js --reporter=line
npx playwright screenshot --wait-for-selector '[data-testid="app-root"]' --wait-for-timeout 2000 --viewport-size=1366,980 --full-page http://127.0.0.1:5173 .logs\phase-1-5-home.png
```

## 验证结果

- `npm run build` 成功。
- Playwright 交互测试 1 条通过。
- 测试覆盖：打开页面、等待修为增长、升级静心诀、升级聚灵阵、等待灵石增长、刷新恢复存档、模拟 2 小时离线收益、移动端无横向滚动。
- 桌面截图：`.logs/phase-1-5-playwright-desktop.png`。
- 移动端截图：`.logs/phase-1-5-playwright-mobile.png`。
- Playwright 临时 `test-results/` 已清理，并加入 `.gitignore`。
- build 仍有 Phaser 打包 chunk 超过 500 kB 的 Vite 提示，不影响构建通过。

## 未完成事项或风险

- 本阶段没有实现秘境、丹药、法宝、灵兽、宗门和 PVP。
- 灵石来源目前只有洞府灵脉，后续秘境上线前资源节奏仍偏轻。
- 离线收益按当前修炼速度直接计算，早期离线数小时会快速推高修为；当前已用 8 小时上限控制爆量。
- Playwright 测试依赖本地 dev server `http://127.0.0.1:5173` 处于可访问状态。
