import type { OfflineReward } from "../../types/game";
import { formatDuration, formatNumber } from "../format";

interface OfflineRewardCardProps {
  reward: OfflineReward;
  onClose: () => void;
}

export function OfflineRewardCard({ reward, onClose }: OfflineRewardCardProps) {
  return (
    <section className="offline-card" aria-label="离线收益">
      <div>
        <p className="eyebrow">离线收益</p>
        <strong>
          离线修炼 {formatDuration(reward.countedSeconds)}
          {reward.capped ? "，已按 8 小时上限结算" : ""}
        </strong>
        <p>
          获得修为 +{formatNumber(reward.cultivation, 1)}，灵石 +
          {formatNumber(reward.spiritStones, 1)}，灵草 +{formatNumber(reward.spiritGrass, 1)}
        </p>
      </div>
      <button type="button" onClick={onClose}>
        收起
      </button>
    </section>
  );
}
