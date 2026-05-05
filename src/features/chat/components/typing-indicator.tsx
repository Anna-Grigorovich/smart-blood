export function TypingIndicator() {
  return (
    <div
      role="status"
      aria-label="Smart Blood is composing a response"
      className="inline-flex items-center gap-1.5 px-1 py-2 text-muted-foreground"
    >
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current [animation-delay:-0.3s]" />
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current [animation-delay:-0.15s]" />
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
    </div>
  );
}
