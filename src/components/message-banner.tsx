export function MessageBanner({ error, notice }: { error?: string; notice?: string }) {
  if (!error && !notice) return null;
  return <div className={`message-banner ${error ? "is-error" : "is-success"}`} role="status">{error || notice}</div>;
}

