import type { EventLogEntry } from "../../types/game";

interface EventLogPanelProps {
  logs: EventLogEntry[];
}

export function EventLogPanel({ logs }: EventLogPanelProps) {
  return (
    <section className="panel log-panel" aria-labelledby="log-title">
      <div className="panel-heading">
        <p className="eyebrow">日志</p>
        <h2 id="log-title">近况记录</h2>
      </div>

      <ol className="event-log-list">
        {logs.map((log) => (
          <li className={`event-log-item log-${log.type}`} key={log.id}>
            <time>{formatLogTime(log.createdAt)}</time>
            <span>{log.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function formatLogTime(createdAt: number): string {
  return new Date(createdAt).toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
