"use client";

import { useEffect, useRef, useState } from "react";
import { useDebouncedCommit } from "@/features/review/hooks/use-debounced-update";
import { cn } from "@/shared/lib/utils";

interface ReferenceRangeCellProps {
  min: number | undefined | null;
  max: number | undefined | null;
  onCommitMin: (next: number | undefined) => void;
  onCommitMax: (next: number | undefined) => void;
}

function parseOptionalNumber(s: string): number | undefined {
  const trimmed = s.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : undefined;
}

export function ReferenceRangeCell({
  min,
  max,
  onCommitMin,
  onCommitMax,
}: ReferenceRangeCellProps) {
  const [editing, setEditing] = useState(false);
  const [localMin, setLocalMin] = useState(min?.toString() ?? "");
  const [localMax, setLocalMax] = useState(max?.toString() ?? "");
  const wrapRef = useRef<HTMLDivElement>(null);
  const minInputRef = useRef<HTMLInputElement>(null);

  const minDebounce = useDebouncedCommit<string>((v) => {
    onCommitMin(parseOptionalNumber(v));
  });
  const maxDebounce = useDebouncedCommit<string>((v) => {
    onCommitMax(parseOptionalNumber(v));
  });

  useEffect(() => {
    if (!editing) {
      setLocalMin(min?.toString() ?? "");
      setLocalMax(max?.toString() ?? "");
    }
  }, [min, max, editing]);

  useEffect(() => {
    if (editing) {
      minInputRef.current?.focus();
      minInputRef.current?.select();
    }
  }, [editing]);

  useEffect(() => {
    if (!editing) return;
    const handleClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        minDebounce.flush();
        maxDebounce.flush();
        setEditing(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [editing, minDebounce, maxDebounce]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      minDebounce.flush();
      maxDebounce.flush();
      setEditing(false);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setLocalMin(min?.toString() ?? "");
      setLocalMax(max?.toString() ?? "");
      setEditing(false);
    }
  };

  if (editing) {
    return (
      <div ref={wrapRef} className="flex items-center gap-1">
        <input
          ref={minInputRef}
          type="number"
          inputMode="decimal"
          step="any"
          value={localMin}
          onChange={(e) => {
            setLocalMin(e.target.value);
            minDebounce.schedule(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          aria-label="Reference minimum"
          placeholder="min"
          className="h-8 w-20 rounded-sm border border-border bg-background px-2 text-right tabular-nums outline-none focus:border-foreground/40 focus:ring-1 focus:ring-foreground/10"
        />
        <span className="text-muted-foreground">–</span>
        <input
          type="number"
          inputMode="decimal"
          step="any"
          value={localMax}
          onChange={(e) => {
            setLocalMax(e.target.value);
            maxDebounce.schedule(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          aria-label="Reference maximum"
          placeholder="max"
          className="h-8 w-20 rounded-sm border border-border bg-background px-2 text-right tabular-nums outline-none focus:border-foreground/40 focus:ring-1 focus:ring-foreground/10"
        />
      </div>
    );
  }

  const hasMin = min !== undefined && min !== null && Number.isFinite(min);
  const hasMax = max !== undefined && max !== null && Number.isFinite(max);

  let display: string;
  let title: string | undefined;
  let muted = false;
  if (hasMin && hasMax) {
    display = `${min} – ${max}`;
  } else if (hasMin) {
    display = `≥ ${min}`;
  } else if (hasMax) {
    display = `≤ ${max}`;
  } else {
    display = "—";
    title = "Reference range not detected in document — click to add one.";
    muted = true;
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      aria-label="Edit reference range"
      title={title}
      className={cn(
        "block h-8 w-full rounded-sm px-2 text-left transition-colors hover:bg-muted",
        muted && "text-muted-foreground",
      )}
    >
      {display}
    </button>
  );
}
