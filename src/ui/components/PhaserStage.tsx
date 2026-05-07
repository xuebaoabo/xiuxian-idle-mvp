import { useEffect, useRef } from "react";
import Phaser from "phaser";
import { createPhaserGame } from "../../game/createPhaserGame";
import type { PhaserCultivationSnapshot } from "../../types/game";

interface PhaserStageProps {
  snapshot: PhaserCultivationSnapshot;
}

export function PhaserStage({ snapshot }: PhaserStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const latestSnapshotRef = useRef(snapshot);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) {
      return;
    }

    gameRef.current = createPhaserGame(containerRef.current);
    const game = gameRef.current;
    const emitLatestSnapshot = () => {
      game.events.emit("cultivation:snapshot", latestSnapshotRef.current);
    };

    game.events.on("cultivation:ready", emitLatestSnapshot);

    return () => {
      game.events.off("cultivation:ready", emitLatestSnapshot);
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  useEffect(() => {
    latestSnapshotRef.current = snapshot;
    gameRef.current?.events.emit("cultivation:snapshot", snapshot);
  }, [snapshot]);

  return <div className="phaser-stage" ref={containerRef} aria-label="洞府修炼场景" />;
}
