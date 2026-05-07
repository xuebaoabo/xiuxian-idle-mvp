import Phaser from "phaser";
import { CultivationScene } from "./scenes/CultivationScene";

// 创建 Phaser 实例，外部 React 组件负责挂载和销毁。
export function createPhaserGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: parent.clientWidth || 720,
    height: parent.clientHeight || 360,
    backgroundColor: "#f6f8f1",
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [CultivationScene],
  });
}
