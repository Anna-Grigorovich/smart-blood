"use client";

import { useMemo } from "react";
import { Search } from "lucide-react";
import { Checkbox } from "@/shared/ui/checkbox";
import { useTrendsPreferences } from "@/shared/store";
import { cn } from "@/shared/lib/utils";
import { trackedKey, type TrendableBiomarker } from "@/features/trends/lib/trends-data";
import type { BiomarkerStatus } from "@/shared/types";

interface BiomarkerSelectorProps {
  biomarkers: TrendableBiomarker[];
}

const dotStyle: Record<BiomarkerStatus, string> = {
  normal: "bg-status-normal",
  high: "bg-status-high",
  low: "bg-status-low",
  unknown: "bg-status-unknown",
};

export function BiomarkerSelector({ biomarkers }: BiomarkerSelectorProps) {
  const search = useTrendsPreferences((s) => s.search);
  const setSearch = useTrendsPreferences((s) => s.setSearch);
  const selected = useTrendsPreferences((s) => s.selected);
  const toggle = useTrendsPreferences((s) => s.toggle);
  const setSelected = useTrendsPreferences((s) => s.setSelected);
  const clear = useTrendsPreferences((s) => s.clear);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return biomarkers;
    return biomarkers.filter((b) => b.name.toLowerCase().includes(term));
  }, [biomarkers, search]);

  const visibleKeys = useMemo(() => filtered.map(trackedKey), [filtered]);
  const allVisibleSelected =
    visibleKeys.length > 0 && visibleKeys.every((k) => selected.has(k));

  const selectAllVisible = () => {
    const next = new Set(selected);
    visibleKeys.forEach((k) => next.add(k));
    setSelected(next);
  };

  return (
    <aside className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-serif text-h3 text-foreground">Biomarkers</h2>
        <p className="text-small text-muted-foreground">
          {biomarkers.length} {biomarkers.length === 1 ? "tracked" : "tracked"}
        </p>
      </div>

      <div className="relative">
        <Search
          size={14}
          strokeWidth={1.5}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search biomarkers"
          aria-label="Search biomarkers"
          className={cn(
            "h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-small",
            "outline-none transition-shadow placeholder:text-muted-foreground/60",
            "focus:border-foreground/30 focus:ring-2 focus:ring-accent/30",
          )}
        />
      </div>

      <div className="flex items-center justify-between text-caption text-[0.7rem] uppercase tracking-[0.12em]">
        <button
          type="button"
          onClick={selectAllVisible}
          disabled={visibleKeys.length === 0 || allVisibleSelected}
          className={cn(
            "text-muted-foreground transition-colors hover:text-foreground",
            "disabled:pointer-events-none disabled:opacity-40",
          )}
        >
          Select visible
        </button>
        <button
          type="button"
          onClick={clear}
          disabled={selected.size === 0}
          className={cn(
            "text-muted-foreground transition-colors hover:text-foreground",
            "disabled:pointer-events-none disabled:opacity-40",
          )}
        >
          Clear all
        </button>
      </div>

      <ul className="max-h-[28rem] space-y-px overflow-y-auto rounded-md border border-border bg-surface">
        {filtered.length === 0 ? (
          <li className="px-4 py-6 text-center text-small text-muted-foreground">
            No biomarkers match.
          </li>
        ) : (
          filtered.map((b) => {
            const key = trackedKey(b);
            const isChecked = selected.has(key);
            return (
              <li key={key}>
                <label
                  className={cn(
                    "flex cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors",
                    isChecked ? "bg-accent/[0.06]" : "hover:bg-muted/40",
                  )}
                >
                  <Checkbox
                    checked={isChecked}
                    onCheckedChange={() => toggle(key)}
                    aria-label={`Select ${b.name}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-small text-foreground">{b.name}</p>
                    <p className="truncate font-mono text-[0.7rem] text-muted-foreground">
                      {b.unit} · {b.count} points
                    </p>
                  </div>
                  <span
                    className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotStyle[b.lastStatus])}
                    aria-hidden
                  />
                </label>
              </li>
            );
          })
        )}
      </ul>
    </aside>
  );
}
