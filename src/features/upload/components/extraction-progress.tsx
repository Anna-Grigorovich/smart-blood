"use client";

import { useEffect, useState } from "react";

const STEPS = [
  "Reading the document…",
  "Identifying biomarkers…",
  "Validating results…",
] as const;

interface ExtractionProgressProps {
  /** Step rotation cadence in ms. */
  intervalMs?: number;
}

export function ExtractionProgress({ intervalMs = 1800 }: ExtractionProgressProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % STEPS.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-md border border-border bg-surface px-5 py-4"
    >
      <span
        aria-hidden
        className="relative flex h-2.5 w-2.5"
      >
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent/60" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent" />
      </span>
      <p className="text-body text-foreground transition-opacity">
        {STEPS[index]}
      </p>
    </div>
  );
}
