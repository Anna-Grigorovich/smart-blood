import { cn } from "@/shared/lib/utils";
import type { BiomarkerStatus } from "@/shared/types";

const LABELS: Record<BiomarkerStatus, string> = {
  normal: "Normal",
  high: "High",
  low: "Low",
  unknown: "—",
};

const STYLES: Record<BiomarkerStatus, string> = {
  normal: "bg-status-normal-bg text-status-normal",
  high: "bg-status-high-bg text-status-high",
  low: "bg-status-low-bg text-status-low",
  unknown: "bg-status-unknown-bg text-status-unknown",
};

export function StatusPill({ status }: { status: BiomarkerStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm px-2 py-0.5 text-[0.7rem] font-medium uppercase tracking-[0.08em]",
        STYLES[status],
      )}
    >
      {LABELS[status]}
    </span>
  );
}
