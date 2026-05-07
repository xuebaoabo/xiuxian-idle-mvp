// 格式化数值，避免 UI 组件重复处理小数和大数。
export function formatNumber(value: number, fractionDigits = 0): string {
  return value.toLocaleString("zh-CN", {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: fractionDigits,
  });
}

// 格式化百分比，用于洞府加成和突破进度。
export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

// 格式化持续时间，用于离线收益提示。
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const restSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}小时${minutes}分钟`;
  }

  if (minutes > 0) {
    return `${minutes}分钟${restSeconds}秒`;
  }

  return `${restSeconds}秒`;
}
