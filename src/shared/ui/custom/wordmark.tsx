import { cn } from "@/shared/lib/utils";

interface WordmarkProps {
  className?: string;
  size?: number;
}

/**
 * Circulation mark — outer circle = continuity, inner wave = pulse.
 * Stroke-only, sized in nav at 28px. Inherits color from the parent.
 */
export function Wordmark({ className, size = 28 }: WordmarkProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      role="img"
      aria-label="Smart Blood"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("text-foreground", className)}
    >
      <circle cx="14" cy="14" r="11.25" />
      <path d="M5 14 C 7 9.5, 9.5 9.5, 11 14 S 15 18.5, 17 14 S 21 9.5, 23 14" />
    </svg>
  );
}
