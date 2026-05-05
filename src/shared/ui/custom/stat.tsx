import { cn } from "@/shared/lib/utils";
import type { BiomarkerStatus } from "@/shared/types";

interface StatProps {
  label: string;
  value: string | number;
  unit?: string;
  status?: BiomarkerStatus;
  hint?: string;
  className?: string;
}

const statusStyles: Record<BiomarkerStatus, { dot: string; label: string }> = {
  normal: { dot: "bg-status-normal", label: "text-status-normal" },
  high: { dot: "bg-status-high", label: "text-status-high" },
  low: { dot: "bg-status-low", label: "text-status-low" },
  unknown: { dot: "bg-status-unknown", label: "text-status-unknown" },
};

export function Stat({ label, value, unit, status, hint, className }: StatProps) {
  const styles = status ? statusStyles[status] : null;

  return (
    <div
      className={cn(
        "flex flex-col gap-2 border-t border-border pt-4",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        {styles ? <span className={cn("h-1.5 w-1.5 rounded-full", styles.dot)} /> : null}
        <span className="text-caption text-[0.75rem] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          {label}
        </span>
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="font-mono text-3xl tabular-nums text-foreground">{value}</span>
        {unit ? (
          <span className="font-mono text-sm tabular-nums text-muted-foreground">
            {unit}
          </span>
        ) : null}
      </div>
      {hint ? (
        <p
          className={cn(
            "text-small text-muted-foreground",
            styles && status !== "unknown" ? styles.label : null,
          )}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}
