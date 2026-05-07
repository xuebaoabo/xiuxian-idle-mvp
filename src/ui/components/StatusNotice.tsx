interface StatusNoticeProps {
  message: string;
}

export function StatusNotice({ message }: StatusNoticeProps) {
  return (
    <div className="status-notice" role="status" aria-live="polite">
      {message}
    </div>
  );
}
