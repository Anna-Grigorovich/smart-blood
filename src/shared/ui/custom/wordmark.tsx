import { cn } from "@/shared/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      aria-hidden="true"
      className={cn("text-foreground", className)}
    >
      <circle cx="9" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="15" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}
