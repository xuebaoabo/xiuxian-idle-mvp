import Phaser from "phaser";
import type { PhaserCultivationSnapshot } from "../../types/game";

// Phaser 只负责洞府氛围表现，养成数据由 React 和 systems 管理。
export class CultivationScene extends Phaser.Scene {
  private background?: Phaser.GameObjects.Graphics;
  private orb?: Phaser.GameObjects.Arc;
  private rings: Phaser.GameObjects.Arc[] = [];
  private realmText?: Phaser.GameObjects.Text;
  private rateText?: Phaser.GameObjects.Text;
  private snapshot: PhaserCultivationSnapshot = {
    realmName: "引气",
    cultivationRate: 0,
    spiritStoneRatePerMinute: 0,
    power: 0,
    canBreakthrough: false,
  };

  public constructor() {
    super("CultivationScene");
  }

  // 创建洞府场景和事件桥接。
  public create(): void {
    this.background = this.add.graphics();
    this.orb = this.add.circle(0, 0, 34, 0x7fb8a8, 0.86);
    this.orb.setStrokeStyle(2, 0xf1d58a, 0.8);
    this.realmText = this.add.text(0, 0, "", {
      color: "#18332f",
      fontFamily: "serif",
      fontSize: "22px",
      fontStyle: "bold",
    });
    this.rateText = this.add.text(0, 0, "", {
      color: "#315650",
      fontFamily: "serif",
      fontSize: "14px",
    });

    for (let index = 0; index < 3; index += 1) {
      const ring = this.add.circle(0, 0, 58 + index * 22);
      ring.setStrokeStyle(1, 0x7fb8a8, 0.22);
      this.rings.push(ring);
    }

    this.game.events.on("cultivation:snapshot", this.handleSnapshot, this);
    this.scale.on("resize", this.drawScene, this);
    this.drawScene();
    this.game.events.emit("cultivation:ready");
  }

  // 每帧只更新表现层的轻量动画。
  public update(time: number): void {
    const pulse = 1 + Math.sin(time / 520) * 0.045;
    const breakthroughPulse = this.snapshot.canBreakthrough ? 1.12 : 1;

    this.orb?.setScale(pulse * breakthroughPulse);

    this.rings.forEach((ring, index) => {
      ring.rotation += 0.002 + index * 0.001;
      ring.setAlpha(this.snapshot.canBreakthrough ? 0.35 : 0.18 + index * 0.04);
    });
  }

  // 离开场景时解除事件监听。
  public shutdown(): void {
    this.game.events.off("cultivation:snapshot", this.handleSnapshot, this);
    this.scale.off("resize", this.drawScene, this);
  }

  // 接收 React 传入的只读快照，用于更新画面文案和强弱状态。
  private handleSnapshot(snapshot: PhaserCultivationSnapshot): void {
    this.snapshot = snapshot;
    this.updateText();
  }

  // 根据当前画布尺寸重绘水墨洞府背景。
  private drawScene(): void {
    const width = this.scale.width;
    const height = this.scale.height;
    const centerX = width / 2;
    const centerY = height / 2 + 8;

    this.background?.clear();
    this.background?.fillStyle(0xf6f8f1, 1);
    this.background?.fillRect(0, 0, width, height);

    this.background?.fillStyle(0xdde9df, 1);
    this.background?.fillEllipse(width * 0.5, height * 0.76, width * 0.88, height * 0.22);

    this.drawMountain(width * 0.08, height * 0.68, width * 0.4, height * 0.22, 0x829690, 0.42);
    this.drawMountain(width * 0.38, height * 0.7, width * 0.5, height * 0.28, 0x667b76, 0.34);
    this.drawMountain(width * 0.64, height * 0.67, width * 0.32, height * 0.2, 0x9aafa6, 0.38);

    this.background?.lineStyle(1, 0xb94738, 0.7);
    this.background?.lineBetween(width * 0.12, height * 0.22, width * 0.24, height * 0.18);
    this.background?.lineBetween(width * 0.12, height * 0.25, width * 0.3, height * 0.28);

    this.orb?.setPosition(centerX, centerY);
    this.rings.forEach((ring) => ring.setPosition(centerX, centerY));
    this.realmText?.setPosition(centerX, centerY - 114);
    this.rateText?.setPosition(centerX, centerY + 98);
    this.realmText?.setOrigin(0.5);
    this.rateText?.setOrigin(0.5);
    this.updateText();
  }

  // 绘制简化山形，避免引入外部素材。
  private drawMountain(
    x: number,
    y: number,
    width: number,
    height: number,
    color: number,
    alpha: number,
  ): void {
    this.background?.fillStyle(color, alpha);
    this.background?.beginPath();
    this.background?.moveTo(x, y);
    this.background?.lineTo(x + width * 0.28, y - height);
    this.background?.lineTo(x + width * 0.54, y - height * 0.46);
    this.background?.lineTo(x + width * 0.78, y - height * 0.88);
    this.background?.lineTo(x + width, y);
    this.background?.closePath();
    this.background?.fillPath();
  }

  // 更新场景内少量状态文案，主要信息仍由 DOM UI 展示。
  private updateText(): void {
    this.realmText?.setText(`${this.snapshot.realmName} · 洞府静修`);
    this.rateText?.setText(
      `修为 +${this.snapshot.cultivationRate.toFixed(1)}/秒 · 灵石 +${this.snapshot.spiritStoneRatePerMinute.toFixed(
        1,
      )}/分钟 · 战力 ${Math.floor(this.snapshot.power)}`,
    );
  }
}
