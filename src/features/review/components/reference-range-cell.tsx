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
    // Visual parity with the static "min – max" button: wrapper carries px-2
    // so the leading digit sits at the same 8px offset from the cell edge as
    // the static text. Inputs drop their own px-2 (`!px-0`) and use text-left
    // so the min value hugs the wrapper's left padding — no rightward jump on
    // focus.
    return (
      <div ref={wrapRef} className="flex w-full items-center gap-1 px-2">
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
          className="editable-input min-w-0 flex-1 !px-0 text-left tabular-nums"
        />
        <span className="shrink-0 text-muted-foreground">–</span>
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
          className="editable-input min-w-0 flex-1 !px-0 text-left tabular-nums"
        />
      </div>
    );
  }

  const hasMin = min !== undefined && min !== null && Number.isFinite(min);
  const hasMax = max !== undefined && max !== null && Number.isFinite(max);

  // When both bounds are present we render the same flex layout (px-2 wrapper,
  // flex-1 slots, dash separator, gap-1) used in edit mode. That guarantees
  // the digit positions don't shift on focus — otherwise the static
  // "min – max" text-run is ~50 px wide while two flex-1 inputs each take
  // half the cell, pushing "max" rightward by ~30 px.
  if (hasMin && hasMax) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        aria-label="Edit reference range"
        className="flex h-8 w-full cursor-text items-center gap-1 rounded-sm px-2 text-left"
      >
        <span className="min-w-0 flex-1 truncate tabular-nums">{min}</span>
        <span className="shrink-0 text-muted-foreground">–</span>
        <span className="min-w-0 flex-1 truncate tabular-nums">{max}</span>
      </button>
    );
  }

  let display: string;
  let title: string | undefined;
  let muted = false;
  if (hasMin) {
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
        "block h-8 w-full cursor-text truncate rounded-sm px-2 text-left",
        muted && "text-muted-foreground",
      )}
    >
      {display}
    </button>
  );
}
