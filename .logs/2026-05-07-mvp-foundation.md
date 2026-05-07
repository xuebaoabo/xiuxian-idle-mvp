# 2026-05-07 MVP 基础实现

## 本次目标

按照 `PLAN.md` 实现 MVP 第一阶段子集：React + TypeScript + Phaser 基础结构、主界面、角色信息、自动修炼、境界突破、功法升级、洞府聚灵阵和 localStorage 本地存档。

## 修改文件

- `package.json`
- `package-lock.json`
- `index.html`
- `tsconfig.json`
- `tsconfig.node.json`
- `vite.config.ts`
- `.gitignore`
- `src/main.tsx`
- `src/App.tsx`
- `src/styles.css`
- `src/vite-env.d.ts`
- `src/types/game.ts`
- `src/game/data/realms.ts`
- `src/game/data/techniques.ts`
- `src/game/data/cave.ts`
- `src/game/systems/initialState.ts`
- `src/game/systems/selectors.ts`
- `src/game/systems/cultivationSystem.ts`
- `src/game/systems/realmSystem.ts`
- `src/game/systems/techniqueSystem.ts`
- `src/game/systems/caveSystem.ts`
- `src/game/systems/saveSystem.ts`
- `src/game/scenes/CultivationScene.ts`
- `src/game/createPhaserGame.ts`
- `src/ui/format.ts`
- `src/ui/components/CharacterPanel.tsx`
- `src/ui/components/TechniquePanel.tsx`
- `src/ui/components/CavePanel.tsx`
- `src/ui/components/PhaserStage.tsx`
- `src/ui/components/StatusNotice.tsx`
- `PLAN.md`
- `AGENTS.md`

## 行为变化

- 初始化 Vite + React + TypeScript + Phaser 工程。
- 数据配置放在 `src/game/data`。
- 养成逻辑放在 `src/game/systems`。
- UI 组件放在 `src/ui/components`。
- Phaser 场景只负责洞府氛围表现，并通过事件接收 React 传入的只读快照。
- 每秒自动增加修为。
- 修为达标后可突破至下一境界，MVP 阶段必定成功。
- 功法升级消耗灵石并影响修炼速度、气血、攻击或防御。
- 洞府聚灵阵升级消耗灵石并提升修为产出。
- localStorage 自动保存和读取进度，存档 key 为 `yunshui-xiuxian-save-v1`。
- 更新 `PLAN.md` 和 `AGENTS.md` 的目录边界，和本次要求的 `src/game/data`、`src/game/systems` 保持一致。

## 验证命令

```text
npm install
npm run build
Start-Process -FilePath npm -ArgumentList 'run','dev','--','--port','5173' -WorkingDirectory 'D:\mycode\GameTest' -WindowStyle Hidden
Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:5173' -TimeoutSec 10
npx playwright install chromium
npx playwright screenshot --wait-for-selector '[data-testid="app-root"]' --wait-for-timeout 2500 --viewport-size=1366,900 --full-page http://127.0.0.1:5173 .logs\playwright-home-full.png
npx playwright screenshot --wait-for-selector '[data-testid="app-root"]' --wait-for-timeout 1500 --viewport-size=390,844 --save-storage .logs\playwright-storage.json http://127.0.0.1:5173 .logs\playwright-mobile.png
```

## 验证结果

- `npm install` 成功。
- `npm run build` 成功。
- Vite dev server 在 `http://127.0.0.1:5173` 返回 HTTP 200。
- Playwright 桌面截图正常：`.logs/playwright-home-full.png`。
- Playwright 移动截图正常：`.logs/playwright-mobile.png`。
- Playwright storage 快照显示 localStorage 已写入修为进度：`.logs/playwright-storage.json`。
- build 存在 Phaser 打包体积超过 500 kB 的 Vite 提示，不影响构建通过。

## 未完成事项或风险

- 本次按要求未实现灵兽、法宝、丹药、宗门、排行榜、真实 PVP 和复杂副本。
- 当前灵石只有初始资源来源，后续秘境或离线收益实现前，升级次数有限。
- `@playwright-interactive` 没有在当前工具环境中暴露为可调用插件，本次使用 Playwright CLI 完成等效页面验证。
