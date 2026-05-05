"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { ArrowUpRight, Trash2 } from "lucide-react";
import { bloodTestRepository } from "@/shared/storage/blood-test-repository";
import { cn } from "@/shared/lib/utils";
import type { BiomarkerStatus, BloodTest } from "@/shared/types";

export interface BiomarkerBreakdown {
  total: number;
  normal: number;
  high: number;
  low: number;
  unknown: number;
}

interface TestCardProps {
  test: BloodTest;
  breakdown: BiomarkerBreakdown;
}

const dotStyles: Record<BiomarkerStatus, string> = {
  normal: "bg-status-normal",
  high: "bg-status-high",
  low: "bg-status-low",
  unknown: "bg-status-unknown",
};

function StatusDot({ status, count }: { status: BiomarkerStatus; count: number }) {
  if (count === 0) return null;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotStyles[status])} />
      <span className="text-muted-foreground">
        <span className="font-mono tabular-nums text-foreground">{count}</span>{" "}
        {labelFor(status)}
      </span>
    </span>
  );
}

function labelFor(status: BiomarkerStatus): string {
  switch (status) {
    case "normal":
      return "normal";
    case "high":
      return "high";
    case "low":
      return "low";
    case "unknown":
      return "unranged";
  }
}

export function TestCard({ test, breakdown }: TestCardProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const dateLabel = test.testDate
    ? format(new Date(test.testDate), "MMMM d, yyyy")
    : `Uploaded ${format(new Date(test.uploadedAt), "MMM d, yyyy")}`;

  const reviewHref = `/review/${test.id}`;

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setDeleting(true);
    try {
      await bloodTestRepository.delete(test.id);
    } catch {
      setDeleting(false);
    }
  };

  if (confirming) {
    return (
      <div
        className={cn(
          "rounded-md border border-status-high/40 bg-status-high-bg px-6 py-6 transition-colors",
        )}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <p className="font-serif text-h3 text-foreground">Delete this test?</p>
            <p className="text-small text-muted-foreground">
              This permanently removes <span className="text-foreground">{dateLabel}</span> and its{" "}
              {breakdown.total} biomarker{breakdown.total === 1 ? "" : "s"} from local storage.
            </p>
          </div>
          <div className="flex items-center gap-2 md:shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setConfirming(false);
              }}
              className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className={cn(
                "inline-flex h-9 items-center rounded-md bg-status-high px-4 text-sm font-medium text-white",
                "transition-colors hover:bg-status-high/90",
                "disabled:opacity-50",
              )}
            >
              {deleting ? "Deleting…" : "Confirm delete"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Link
      href={reviewHref}
      className={cn(
        "group block rounded-md border border-border bg-surface px-6 py-6 transition-colors",
        "hover:border-foreground/30 hover:bg-muted/40 md:px-8",
      )}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="space-y-1">
            <h3 className="font-serif text-2xl leading-tight text-foreground">
              {dateLabel}
            </h3>
            <p className="truncate font-mono text-small text-muted-foreground">
              {test.sourceFileName}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-small">
            <span className="text-muted-foreground">
              <span className="font-mono tabular-nums text-foreground">
                {breakdown.total}
              </span>{" "}
              {breakdown.total === 1 ? "biomarker" : "biomarkers"}
            </span>
            <StatusDot status="normal" count={breakdown.normal} />
            <StatusDot status="high" count={breakdown.high} />
            <StatusDot status="low" count={breakdown.low} />
            <StatusDot status="unknown" count={breakdown.unknown} />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <span
            className={cn(
              "inline-flex h-9 items-center gap-1 rounded-md px-3 text-caption text-[0.7rem] font-medium uppercase tracking-[0.12em]",
              "text-muted-foreground transition-colors group-hover:text-foreground",
            )}
          >
            View
            <ArrowUpRight
              size={14}
              strokeWidth={1.5}
              className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setConfirming(true);
            }}
            aria-label={`Delete ${dateLabel}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-status-high-bg hover:text-status-high"
          >
            <Trash2 size={14} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </Link>
  );
}
